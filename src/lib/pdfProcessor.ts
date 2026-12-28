import { PDFDocument, PageSizes, degrees } from 'pdf-lib';
import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { stripExtension } from './format';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export interface PdfInfo {
  pageCount: number;
  widthPt: number;
  heightPt: number;
  sizeBytes: number;
  encrypted?: boolean;
}

export interface PdfCompressResult {
  blob: Blob;
  objectUrl: string;
  pageCount: number;
  originalSize: number;
  compressedSize: number;
  targetBytes: number;
  meetsTarget: boolean;
  scaleUsed: number;
  qualityUsed: number;
  method: 'metadata-strip' | 'rasterized';
  warning?: string;
}

export interface ImagesToPdfOptions {
  pageSize: 'fit' | 'a4' | 'letter';
  orientation: 'auto' | 'portrait' | 'landscape';
  marginPt: number;
}

export type ResizePagePreset = 'a4' | 'a3' | 'a5' | 'letter' | 'legal' | 'custom';

function checkAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Processing cancelled by user.', 'AbortError');
  }
}

function bytesToBlob(bytes: Uint8Array, type = 'application/pdf'): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type });
}

export async function getPdfInfo(file: File): Promise<PdfInfo> {
  const bytes = await file.arrayBuffer();
  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const first = doc.getPageCount() > 0 ? doc.getPage(0) : null;
    const size = first ? first.getSize() : { width: 595, height: 842 };
    return {
      pageCount: doc.getPageCount(),
      widthPt: Math.round(size.width),
      heightPt: Math.round(size.height),
      sizeBytes: file.size,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/encrypt/i.test(msg)) {
      throw new Error('This PDF is password-protected. Please remove the password before processing it here.');
    }
    throw new Error('Could not read this PDF file. Please verify it is not corrupted.');
  }
}

export async function renderPdfPageThumbnails(
  file: File,
  maxPages = 24,
  targetWidth = 220
): Promise<Array<{ pageNumber: number; dataUrl: string; width: number; height: number }>> {
  const bytes = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes) });
  const pdf = await loadingTask.promise;
  const count = Math.min(pdf.numPages, maxPages);
  const thumbs: Array<{ pageNumber: number; dataUrl: string; width: number; height: number }> = [];

  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const scale = targetWidth / vp.width;
    const scaled = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(scaled.width));
    canvas.height = Math.max(1, Math.round(scaled.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport: scaled }).promise;
      thumbs.push({
        pageNumber: i,
        dataUrl: canvas.toDataURL('image/jpeg', 0.78),
        width: Math.round(vp.width),
        height: Math.round(vp.height),
      });
    }
  }
  await loadingTask.destroy();
  return thumbs;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Could not encode PDF page image.'));
          return;
        }
        resolve(new Uint8Array(await blob.arrayBuffer()));
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Compresses a PDF in-browser to hit a target KB size using:
 * 1) Quick lossless structural re-save (already wins if file is close to target)
 * 2) Controlled PDF.js page rasterization + JPEG quality & resolution search rebuilt via pdf-lib
 */
export async function compressPdfToTargetKB(
  file: File,
  targetKB: number,
  options: { allowRasterize?: boolean } = {},
  signal?: AbortSignal,
  onProgress?: (pct: number, label: string) => void
): Promise<PdfCompressResult> {
  const allowRasterize = options.allowRasterize !== false;
  const targetBytes = Math.max(10 * 1024, Math.round(targetKB * 1024));
  const originalBytes = new Uint8Array(await file.arrayBuffer());
  const originalSize = file.size;

  onProgress?.(8, 'Inspecting PDF structure...');
  checkAborted(signal);

  // Try structural re-save first (preserves vector text if already under target!)
  let srcPdfLib: PDFDocument;
  try {
    srcPdfLib = await PDFDocument.load(originalBytes, { ignoreEncryption: false });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/encrypt/i.test(msg)) {
      throw new Error('This PDF is password-protected and cannot be compressed locally.');
    }
    throw new Error('Could not parse this PDF file. Please verify it is a valid PDF document.');
  }

  const pageCount = srcPdfLib.getPageCount();
  if (pageCount === 0) throw new Error('This PDF contains no pages.');

  const pageSizes = srcPdfLib.getPages().map((p) => p.getSize());

  // Fast metadata strip re-save
  const cleanedDoc = await PDFDocument.create();
  const copied = await cleanedDoc.copyPages(srcPdfLib, srcPdfLib.getPageIndices());
  copied.forEach((p) => cleanedDoc.addPage(p));
  cleanedDoc.setTitle('');
  cleanedDoc.setAuthor('');
  cleanedDoc.setSubject('');
  cleanedDoc.setKeywords([]);
  const cleanBytes = await cleanedDoc.save({ useObjectStreams: true });

  if (cleanBytes.byteLength <= targetBytes || !allowRasterize) {
    const chosen = cleanBytes.byteLength < originalSize ? cleanBytes : originalBytes;
    const blob = bytesToBlob(chosen);
    const meetsTarget = blob.size <= targetBytes;
    onProgress?.(100, 'Complete');
    return {
      blob,
      objectUrl: URL.createObjectURL(blob),
      pageCount,
      originalSize,
      compressedSize: blob.size,
      targetBytes,
      meetsTarget,
      scaleUsed: 1,
      qualityUsed: 1,
      method: 'metadata-strip',
      warning: !meetsTarget
        ? `Lossless optimization reduced the file to ${(blob.size / 1024).toFixed(1)} KB, which is still above ${targetKB} KB. Enable page rasterization to compress further.`
        : undefined,
    };
  }

  onProgress?.(18, 'Rendering pages for size optimization...');
  checkAborted(signal);

  const loadingTask = pdfjsLib.getDocument({ data: originalBytes.slice() });
  const pdfJsDoc = await loadingTask.promise;

  // Helper to build a rasterized PDF at specific render scale and JPEG quality
  const renderAllPages = async (scale: number, progBase: number): Promise<HTMLCanvasElement[]> => {
    const canvases: HTMLCanvasElement[] = [];
    for (let i = 1; i <= pageCount; i++) {
      checkAborted(signal);
      const page = await pdfJsDoc.getPage(i);
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(120, Math.round(vp.width));
      canvas.height = Math.max(120, Math.round(vp.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context is unavailable.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
      canvases.push(canvas);
      onProgress?.(Math.min(85, progBase + Math.round((i / pageCount) * 14)), `Rendering page ${i} of ${pageCount}...`);
    }
    return canvases;
  };

  const buildPdfFromCanvases = async (canvases: HTMLCanvasElement[], quality: number): Promise<Uint8Array> => {
    const outDoc = await PDFDocument.create();
    for (let i = 0; i < canvases.length; i++) {
      checkAborted(signal);
      const jpgBytes = await canvasToJpegBytes(canvases[i], quality);
      const img = await outDoc.embedJpg(jpgBytes);
      const targetSize = pageSizes[i] || { width: 595.28, height: 841.89 };
      const page = outDoc.addPage([targetSize.width, targetSize.height]);
      page.drawImage(img, {
        x: 0,
        y: 0,
        width: targetSize.width,
        height: targetSize.height,
      });
    }
    return outDoc.save({ useObjectStreams: true });
  };

  // Scale ladder from crisp (~126 DPI) down to compact (~54 DPI) for tough targets
  const scales = [1.75, 1.4, 1.15, 0.92, 0.72, 0.56];
  let bestCandidate: { bytes: Uint8Array; scale: number; quality: number } | null = null;
  let smallestCandidate: { bytes: Uint8Array; scale: number; quality: number } | null = null;

  try {
    for (let sIdx = 0; sIdx < scales.length; sIdx++) {
      checkAborted(signal);
      const scale = scales[sIdx];
      const progBase = 20 + sIdx * 11;
      const canvases = await renderAllPages(scale, progBase);

      // Quick check at lowest readable quality first to see if this scale can meet target
      const minQ = sIdx < 2 ? 0.34 : 0.16;
      const lowBytes = await buildPdfFromCanvases(canvases, minQ);
      if (!smallestCandidate || lowBytes.byteLength < smallestCandidate.bytes.byteLength) {
        smallestCandidate = { bytes: lowBytes, scale, quality: minQ };
      }

      if (lowBytes.byteLength > targetBytes) {
        // Need a lower scale; continue ladder
        continue;
      }

      // Binary search quality between minQ and 0.88 to preserve maximum legibility
      let low = minQ;
      let high = 0.88;
      let bestAtScale = { bytes: lowBytes, scale, quality: minQ };

      for (let qIter = 0; qIter < 5; qIter++) {
        checkAborted(signal);
        const mid = (low + high) / 2;
        const candidateBytes = await buildPdfFromCanvases(canvases, mid);
        if (candidateBytes.byteLength <= targetBytes) {
          bestAtScale = { bytes: candidateBytes, scale, quality: mid };
          low = mid + 0.02;
        } else {
          high = mid - 0.02;
        }
        onProgress?.(Math.min(96, progBase + 10 + qIter * 2), `Tuning quality (${Math.round(mid * 100)}%)...`);
        if (high - low < 0.04) break;
      }

      bestCandidate = bestAtScale;
      break;
    }
  } finally {
    await loadingTask.destroy();
  }

  onProgress?.(100, 'Verifying final PDF byte size...');

  const winner = bestCandidate || smallestCandidate!;
  const finalBlob = bytesToBlob(winner.bytes);
  const meetsTarget = finalBlob.size <= targetBytes;

  let warning: string | undefined;
  if (!meetsTarget) {
    warning = `This ${pageCount}-page PDF could not be reduced below ${targetKB} KB without making text unreadable. The smallest verified result is ${(finalBlob.size / 1024).toFixed(1)} KB. Try splitting the PDF into fewer pages or choosing a higher target size.`;
  } else if (finalBlob.size > originalSize) {
    warning = `Your original PDF (${(originalSize / 1024).toFixed(1)} KB) was already smaller than the rasterized output, so keeping the original file is recommended.`;
  } else if (winner.scale < 0.9 || winner.quality < 0.32) {
    warning = 'Text inside this compressed PDF has been flattened to images to reach your exact target KB. Please inspect the downloaded document before submitting.';
  }

  return {
    blob: finalBlob,
    objectUrl: URL.createObjectURL(finalBlob),
    pageCount,
    originalSize,
    compressedSize: finalBlob.size,
    targetBytes,
    meetsTarget,
    scaleUsed: winner.scale,
    qualityUsed: winner.quality,
    method: 'rasterized',
    warning,
  };
}

/** Convert JPG/PNG/WebP images to a single multi-page PDF */
export async function imagesToPdf(
  files: File[],
  options: ImagesToPdfOptions,
  onProgress?: (pct: number, label: string) => void
): Promise<Blob> {
  if (files.length === 0) throw new Error('Please add at least one image.');
  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(Math.round(((i) / files.length) * 90), `Adding image ${i + 1} of ${files.length}...`);

    // Normalize through canvas to safely handle EXIF orientation, WebP, and PNG transparency
    const objUrl = URL.createObjectURL(file);
    let imgEl: HTMLImageElement;
    try {
      imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Could not load "${file.name}".`));
        img.src = objUrl;
      });
    } finally {
      URL.revokeObjectURL(objUrl);
    }

    const w = imgEl.naturalWidth || imgEl.width;
    const h = imgEl.naturalHeight || imgEl.height;

    let embeddedImg;
    if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
      const bytes = await file.arrayBuffer();
      try {
        embeddedImg = await pdfDoc.embedJpg(bytes);
      } catch {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(imgEl, 0, 0, w, h);
        embeddedImg = await pdfDoc.embedJpg(await canvasToJpegBytes(c, 0.92));
      }
    } else if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
      const bytes = await file.arrayBuffer();
      try {
        embeddedImg = await pdfDoc.embedPng(bytes);
      } catch {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(imgEl, 0, 0, w, h);
        embeddedImg = await pdfDoc.embedJpg(await canvasToJpegBytes(c, 0.92));
      }
    } else {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(imgEl, 0, 0, w, h);
      embeddedImg = await pdfDoc.embedJpg(await canvasToJpegBytes(c, 0.92));
    }

    const margin = Math.max(0, options.marginPt);
    let pageW: number;
    let pageH: number;

    if (options.pageSize === 'fit') {
      pageW = embeddedImg.width + margin * 2;
      pageH = embeddedImg.height + margin * 2;
    } else {
      const base = options.pageSize === 'letter' ? PageSizes.Letter : PageSizes.A4;
      const isLandscape =
        options.orientation === 'landscape' ||
        (options.orientation === 'auto' && embeddedImg.width > embeddedImg.height);
      pageW = isLandscape ? Math.max(base[0], base[1]) : Math.min(base[0], base[1]);
      pageH = isLandscape ? Math.min(base[0], base[1]) : Math.max(base[0], base[1]);
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    const availW = Math.max(10, pageW - margin * 2);
    const availH = Math.max(10, pageH - margin * 2);
    const scale = Math.min(availW / embeddedImg.width, availH / embeddedImg.height);
    const drawW = embeddedImg.width * scale;
    const drawH = embeddedImg.height * scale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    page.drawImage(embeddedImg, { x: drawX, y: drawY, width: drawW, height: drawH });
  }

  onProgress?.(96, 'Saving PDF document...');
  const pdfBytes = await pdfDoc.save();
  onProgress?.(100, 'Complete');
  return bytesToBlob(pdfBytes);
}

/** Merge multiple PDF files in order */
export async function mergePdfs(
  files: File[],
  onProgress?: (pct: number, label: string) => void
): Promise<{ blob: Blob; totalPages: number }> {
  if (files.length < 2) throw new Error('Please upload at least two PDF files to merge.');
  const merged = await PDFDocument.create();
  let totalPages = 0;

  for (let i = 0; i < files.length; i++) {
    onProgress?.(Math.round((i / files.length) * 90), `Merging ${files[i].name}...`);
    const bytes = await files[i].arrayBuffer();
    let doc: PDFDocument;
    try {
      doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    } catch {
      throw new Error(`Could not merge "${files[i].name}". Ensure it is a valid, unencrypted PDF.`);
    }
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
    totalPages += pages.length;
  }

  onProgress?.(95, 'Finalizing merged PDF...');
  const out = await merged.save();
  onProgress?.(100, 'Complete');
  return { blob: bytesToBlob(out), totalPages };
}

/** Split a PDF either by extracting a page range into 1 PDF or all pages into a ZIP */
export async function splitPdf(
  file: File,
  mode: 'range' | 'all-zip',
  pageNumbers: number[],
  onProgress?: (pct: number, label: string) => void
): Promise<{ blob: Blob; isZip: boolean; outputCount: number }> {
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const total = src.getPageCount();
  const baseName = stripExtension(file.name).replace(/[^a-zA-Z0-9_-]+/g, '-') || 'document';

  if (mode === 'range') {
    if (pageNumbers.length === 0) throw new Error('No pages selected.');
    const out = await PDFDocument.create();
    const indices = pageNumbers.map((n) => n - 1).filter((idx) => idx >= 0 && idx < total);
    const copied = await out.copyPages(src, indices);
    copied.forEach((p) => out.addPage(p));
    onProgress?.(90, 'Building extracted PDF...');
    const outBytes = await out.save();
    onProgress?.(100, 'Complete');
    return {
      blob: bytesToBlob(outBytes),
      isZip: false,
      outputCount: copied.length,
    };
  }

  const zip = new JSZip();
  for (let i = 0; i < total; i++) {
    onProgress?.(Math.round((i / total) * 85), `Extracting page ${i + 1} of ${total}...`);
    const single = await PDFDocument.create();
    const [copiedPage] = await single.copyPages(src, [i]);
    single.addPage(copiedPage);
    const outBytes = await single.save();
    const padded = String(i + 1).padStart(String(total).length, '0');
    zip.file(`${baseName}-page-${padded}.pdf`, outBytes);
  }
  onProgress?.(94, 'Packaging ZIP archive...');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  onProgress?.(100, 'Complete');
  return { blob: zipBlob, isZip: true, outputCount: total };
}

/** Rotate PDF pages by given delta degrees (0, 90, 180, 270) */
export async function rotatePdf(
  file: File,
  pageRotations: Record<number, number>,
  onProgress?: (pct: number, label: string) => void
): Promise<Blob> {
  onProgress?.(25, 'Loading PDF pages...');
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const pages = doc.getPages();

  pages.forEach((page, idx) => {
    const pageNum = idx + 1;
    const delta = pageRotations[pageNum] || 0;
    if (delta !== 0) {
      const current = page.getRotation().angle;
      const next = ((current + delta) % 360 + 360) % 360;
      page.setRotation(degrees(next));
    }
  });

  onProgress?.(85, 'Saving rotated PDF...');
  const out = await doc.save();
  onProgress?.(100, 'Complete');
  return bytesToBlob(out);
}

/** Resize all PDF pages to a standard or custom page size while preserving aspect ratio */
export async function resizePdfPages(
  file: File,
  preset: ResizePagePreset,
  customMm: { width: number; height: number },
  orientation: 'auto' | 'portrait' | 'landscape',
  onProgress?: (pct: number, label: string) => void
): Promise<{ blob: Blob; targetWidthPt: number; targetHeightPt: number }> {
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const out = await PDFDocument.create();
  const count = src.getPageCount();

  const presetMap: Record<Exclude<ResizePagePreset, 'custom'>, [number, number]> = {
    a4: PageSizes.A4,
    a3: PageSizes.A3,
    a5: PageSizes.A5,
    letter: PageSizes.Letter,
    legal: PageSizes.Legal,
  };

  const mmToPt = (mm: number) => (mm * 72) / 25.4;
  let lastW = 595;
  let lastH = 842;

  for (let i = 0; i < count; i++) {
    onProgress?.(Math.round((i / count) * 88), `Resizing page ${i + 1} of ${count}...`);
    const srcPage = src.getPage(i);
    const { width: srcW, height: srcH } = srcPage.getSize();

    let base: [number, number];
    if (preset === 'custom') {
      base = [Math.max(72, mmToPt(customMm.width)), Math.max(72, mmToPt(customMm.height))];
    } else {
      base = presetMap[preset];
    }

    const isLandscape =
      orientation === 'landscape' ||
      (orientation === 'auto' && srcW > srcH);

    const targetW = preset === 'custom'
      ? base[0]
      : isLandscape
      ? Math.max(base[0], base[1])
      : Math.min(base[0], base[1]);
    const targetH = preset === 'custom'
      ? base[1]
      : isLandscape
      ? Math.min(base[0], base[1])
      : Math.max(base[0], base[1]);

    lastW = targetW;
    lastH = targetH;

    const embedded = await out.embedPage(srcPage);
    const newPage = out.addPage([targetW, targetH]);
    const scale = Math.min(targetW / srcW, targetH / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    newPage.drawPage(embedded, {
      x: (targetW - drawW) / 2,
      y: (targetH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  onProgress?.(95, 'Saving resized PDF...');
  const outBytes = await out.save();
  onProgress?.(100, 'Complete');
  return {
    blob: bytesToBlob(outBytes),
    targetWidthPt: Math.round(lastW),
    targetHeightPt: Math.round(lastH),
  };
}
