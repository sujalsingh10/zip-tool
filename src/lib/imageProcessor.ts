export type OutputImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface LoadedImage {
  image: HTMLImageElement;
  objectUrl: string;
  width: number;
  height: number;
  file: File;
}

export interface CompressionOptions {
  targetKB: number;
  outputMime?: OutputImageMime;
  allowDownscale?: boolean;
  strictExact?: boolean;
  minQuality?: number;
  maxDimension?: number;
}

export interface CompressionResult {
  blob: Blob;
  objectUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  originalSize: number;
  compressedSize: number;
  targetBytes: number;
  qualityUsed: number;
  mimeType: OutputImageMime;
  meetsTarget: boolean;
  downscaled: boolean;
  warning?: string;
}

export interface ResizeOptions {
  width: number;
  height: number;
  outputMime: OutputImageMime;
  quality: number; // 0.1 to 1.0
  backgroundColor?: string;
}

export interface SignatureOptions {
  autoTrim: boolean;
  trimPadding: number; // px around signature
  cropTopPct: number;
  cropBottomPct: number;
  cropLeftPct: number;
  cropRightPct: number;
  cleanWhiteBackground: boolean;
  threshold: number; // 120 - 245
  inkMode: 'original' | 'dark' | 'blue' | 'black';
  width: number;
  height: number;
  keepAspect: boolean;
  targetKB: number | null;
  outputMime: OutputImageMime;
}

export interface PassportOptions {
  outputWidth: number;
  outputHeight: number;
  zoom: number; // 0.5 - 4
  offsetX: number; // normalized -1 to 1 relative to canvas width
  offsetY: number; // normalized -1 to 1 relative to canvas height
  backgroundColor: string;
  replaceBackground: boolean;
  bgTolerance: number; // 5 - 100
  targetKB: number | null;
  outputMime: OutputImageMime;
  showGuides?: boolean;
}

export function loadImageFile(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        image: img,
        objectUrl,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        file,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not read "${file.name}". Please ensure it is a valid JPG, PNG, or WebP image.`));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: OutputImageMime, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode image in this browser.'));
          return;
        }
        resolve(blob);
      },
      mime,
      mime === 'image/png' ? undefined : quality
    );
  });
}

function drawToCanvas(
  source: HTMLImageElement,
  width: number,
  height: number,
  fillWhite: boolean,
  backgroundColor = '#ffffff'
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (fillWhite) {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function checkAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Processing cancelled by user.', 'AbortError');
  }
}

export async function compressImageToTargetKB(
  file: File,
  options: CompressionOptions,
  signal?: AbortSignal,
  onProgress?: (pct: number, label: string) => void
): Promise<CompressionResult> {
  const loaded = await loadImageFile(file);
  try {
    checkAborted(signal);
    const targetBytes = Math.max(1024, Math.round(options.targetKB * 1024));
    const originalSize = file.size;
    const origW = loaded.width;
    const origH = loaded.height;

    let outputMime: OutputImageMime = options.outputMime || 'image/jpeg';
    if (!options.outputMime) {
      if (file.type === 'image/webp') outputMime = 'image/webp';
      else outputMime = 'image/jpeg';
    }

    const fillWhite = outputMime === 'image/jpeg';
    const allowDownscale = options.allowDownscale !== false;
    const minQuality = options.minQuality ?? (options.strictExact ? 0.08 : 0.18);

    // Optional initial max dimension cap
    let curW = origW;
    let curH = origH;
    if (options.maxDimension && Math.max(curW, curH) > options.maxDimension) {
      const ratio = options.maxDimension / Math.max(curW, curH);
      curW = Math.max(1, Math.round(curW * ratio));
      curH = Math.max(1, Math.round(curH * ratio));
    }

    onProgress?.(15, 'Analyzing image dimensions and target size...');

    // Special case: if PNG is explicitly requested, canvas.toBlob ignores quality, so only resizing shrinks it.
    if (outputMime === 'image/png') {
      let bestBlob: Blob | null = null;
      let bestW = curW;
      let bestH = curH;
      let scale = 1.0;

      for (let step = 0; step < 12; step++) {
        checkAborted(signal);
        const w = Math.max(32, Math.round(curW * scale));
        const h = Math.max(32, Math.round(curH * scale));
        const canvas = drawToCanvas(loaded.image, w, h, false);
        const blob = await canvasToBlob(canvas, 'image/png');
        onProgress?.(20 + step * 6, `Testing PNG scale ${Math.round(scale * 100)}%...`);

        bestBlob = blob;
        bestW = w;
        bestH = h;
        if (blob.size <= targetBytes) break;
        if (!allowDownscale) break;

        const ratio = Math.sqrt(targetBytes / blob.size) * 0.92;
        scale = Math.max(0.05, scale * Math.min(0.85, Math.max(0.4, ratio)));
        if (w <= 48 || h <= 48) break;
      }

      if (!bestBlob) throw new Error('Could not generate compressed PNG.');
      const meetsTarget = bestBlob.size <= targetBytes;
      return {
        blob: bestBlob,
        objectUrl: URL.createObjectURL(bestBlob),
        width: bestW,
        height: bestH,
        originalWidth: origW,
        originalHeight: origH,
        originalSize,
        compressedSize: bestBlob.size,
        targetBytes,
        qualityUsed: 1,
        mimeType: 'image/png',
        meetsTarget,
        downscaled: bestW < origW || bestH < origH,
        warning: !meetsTarget
          ? 'PNG is lossless and cannot use quality compression. Switch output format to JPG or WebP to hit smaller KB targets cleanly.'
          : undefined,
      };
    }

    // Binary search helper at a given resolution
    const searchQuality = async (w: number, h: number, baseProgress: number): Promise<{ blob: Blob; quality: number }> => {
      const canvas = drawToCanvas(loaded.image, w, h, fillWhite);
      // Fast check at quality 0.95
      const highBlob = await canvasToBlob(canvas, outputMime, 0.95);
      if (highBlob.size <= targetBytes) {
        return { blob: highBlob, quality: 0.95 };
      }

      let low = minQuality;
      let high = 0.94;
      let bestUnder: { blob: Blob; quality: number } | null = null;
      let lowestTested: { blob: Blob; quality: number } | null = null;

      for (let i = 0; i < 8; i++) {
        checkAborted(signal);
        const mid = (low + high) / 2;
        const blob = await canvasToBlob(canvas, outputMime, mid);
        lowestTested = !lowestTested || blob.size < lowestTested.blob.size ? { blob, quality: mid } : lowestTested;

        if (blob.size <= targetBytes) {
          bestUnder = { blob, quality: mid };
          low = mid + 0.005;
        } else {
          high = mid - 0.005;
        }
        onProgress?.(Math.min(92, baseProgress + i * 3), `Optimizing quality (${Math.round(mid * 100)}%)...`);
        if (high - low < 0.015) break;
      }

      return bestUnder || lowestTested!;
    };

    // Pass 1: original (or maxDimension) size
    let attemptW = curW;
    let attemptH = curH;
    let result = await searchQuality(attemptW, attemptH, 20);
    let finalW = attemptW;
    let finalH = attemptH;

    // Pass 2: progressive downscaling if still above target and allowed
    if (result.blob.size > targetBytes && allowDownscale) {
      let scale = Math.min(0.88, Math.sqrt(targetBytes / result.blob.size) * 0.94);
      const minSide = options.strictExact ? 48 : 120;

      for (let iter = 0; iter < 9; iter++) {
        checkAborted(signal);
        const nextW = Math.max(minSide, Math.round(curW * scale));
        const nextH = Math.max(minSide, Math.round(curH * scale));
        if (nextW === attemptW && nextH === attemptH) break;

        attemptW = nextW;
        attemptH = nextH;
        const nextRes = await searchQuality(attemptW, attemptH, 48 + iter * 5);
        result = nextRes;
        finalW = attemptW;
        finalH = attemptH;

        if (result.blob.size <= targetBytes) break;
        if (attemptW <= minSide && attemptH <= minSide) break;

        const nextFactor = Math.min(0.84, Math.max(0.45, Math.sqrt(targetBytes / result.blob.size) * 0.92));
        scale = Math.max(0.05, scale * nextFactor);
      }
    }

    onProgress?.(100, 'Verifying output file size...');

    const meetsTarget = result.blob.size <= targetBytes;
    const downscaled = finalW < origW || finalH < origH;
    let warning: string | undefined;

    if (!meetsTarget) {
      warning = `Could not compress below ${(targetBytes / 1024).toFixed(0)} KB without unacceptable distortion. Lowest verified size is ${(result.blob.size / 1024).toFixed(1)} KB. Try enabling dimension downscaling, switching to WebP, or choosing a larger target.`;
    } else if (result.quality < 0.25) {
      warning = `Target reached using heavy compression (${Math.round(result.quality * 100)}% quality). Inspect the preview carefully to make sure details remain legible.`;
    }

    return {
      blob: result.blob,
      objectUrl: URL.createObjectURL(result.blob),
      width: finalW,
      height: finalH,
      originalWidth: origW,
      originalHeight: origH,
      originalSize,
      compressedSize: result.blob.size,
      targetBytes,
      qualityUsed: result.quality,
      mimeType: outputMime,
      meetsTarget,
      downscaled,
      warning,
    };
  } finally {
    URL.revokeObjectURL(loaded.objectUrl);
  }
}

export async function resizeImage(
  file: File,
  options: ResizeOptions
): Promise<{ blob: Blob; objectUrl: string; width: number; height: number; originalWidth: number; originalHeight: number }> {
  const loaded = await loadImageFile(file);
  try {
    const w = Math.max(1, Math.round(options.width));
    const h = Math.max(1, Math.round(options.height));
    const fill = options.outputMime === 'image/jpeg' || Boolean(options.backgroundColor);
    const canvas = drawToCanvas(loaded.image, w, h, fill, options.backgroundColor || '#ffffff');
    const blob = await canvasToBlob(canvas, options.outputMime, options.quality);
    return {
      blob,
      objectUrl: URL.createObjectURL(blob),
      width: w,
      height: h,
      originalWidth: loaded.width,
      originalHeight: loaded.height,
    };
  } finally {
    URL.revokeObjectURL(loaded.objectUrl);
  }
}

export async function processSignature(
  file: File,
  options: SignatureOptions,
  signal?: AbortSignal
): Promise<CompressionResult> {
  const loaded = await loadImageFile(file);
  try {
    checkAborted(signal);
    const srcW = loaded.width;
    const srcH = loaded.height;

    // 1. Apply manual crop margins first
    const leftPx = Math.round((Math.min(45, Math.max(0, options.cropLeftPct)) / 100) * srcW);
    const rightPx = Math.round((Math.min(45, Math.max(0, options.cropRightPct)) / 100) * srcW);
    const topPx = Math.round((Math.min(45, Math.max(0, options.cropTopPct)) / 100) * srcH);
    const bottomPx = Math.round((Math.min(45, Math.max(0, options.cropBottomPct)) / 100) * srcH);

    const workW = Math.max(10, srcW - leftPx - rightPx);
    const workH = Math.max(10, srcH - topPx - bottomPx);

    const workCanvas = document.createElement('canvas');
    workCanvas.width = workW;
    workCanvas.height = workH;
    const workCtx = workCanvas.getContext('2d');
    if (!workCtx) throw new Error('Canvas 2D context is unavailable.');
    workCtx.fillStyle = '#ffffff';
    workCtx.fillRect(0, 0, workW, workH);
    workCtx.drawImage(loaded.image, leftPx, topPx, workW, workH, 0, 0, workW, workH);

    const imgData = workCtx.getImageData(0, 0, workW, workH);
    const d = imgData.data;

    // 2. White background cleanup + ink normalization
    if (options.cleanWhiteBackground) {
      const thresh = options.threshold;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum >= thresh) {
          d[i] = 255;
          d[i + 1] = 255;
          d[i + 2] = 255;
          d[i + 3] = 255;
        } else {
          // Darken strokes slightly for crisp readability
          const factor = Math.max(0, Math.min(1, lum / thresh));
          if (options.inkMode === 'black') {
            const v = Math.round(factor * factor * 110);
            d[i] = v;
            d[i + 1] = v;
            d[i + 2] = v;
          } else if (options.inkMode === 'blue') {
            d[i] = Math.round(factor * 40);
            d[i + 1] = Math.round(factor * 75);
            d[i + 2] = Math.round(110 + factor * 90);
          } else if (options.inkMode === 'dark') {
            const boost = 0.65;
            d[i] = Math.round(r * boost);
            d[i + 1] = Math.round(g * boost);
            d[i + 2] = Math.round(b * boost);
          }
          d[i + 3] = 255;
        }
      }
      workCtx.putImageData(imgData, 0, 0);
    }

    // 3. Auto-trim whitespace / near-white border
    let trimX = 0;
    let trimY = 0;
    let trimW = workW;
    let trimH = workH;

    if (options.autoTrim) {
      let minX = workW;
      let minY = workH;
      let maxX = -1;
      let maxY = -1;
      const whiteCut = options.cleanWhiteBackground ? 245 : 225;

      for (let y = 0; y < workH; y++) {
        const rowOffset = y * workW * 4;
        for (let x = 0; x < workW; x++) {
          const i = rowOffset + x * 4;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (d[i + 3] > 20 && lum < whiteCut) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX >= minX && maxY >= minY) {
        const pad = Math.max(0, Math.round(options.trimPadding));
        trimX = Math.max(0, minX - pad);
        trimY = Math.max(0, minY - pad);
        trimW = Math.min(workW - trimX, maxX - minX + 1 + pad * 2);
        trimH = Math.min(workH - trimY, maxY - minY + 1 + pad * 2);
      }
    }

    // 4. Fit trimmed signature into requested output dimensions on crisp white background
    const outW = Math.max(16, Math.round(options.width));
    const outH = Math.max(16, Math.round(options.height));
    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('Canvas 2D context is unavailable.');
    outCtx.fillStyle = '#ffffff';
    outCtx.fillRect(0, 0, outW, outH);
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';

    if (options.keepAspect) {
      const innerPad = Math.min(8, Math.round(Math.min(outW, outH) * 0.04));
      const availW = Math.max(1, outW - innerPad * 2);
      const availH = Math.max(1, outH - innerPad * 2);
      const scale = Math.min(availW / trimW, availH / trimH);
      const drawW = trimW * scale;
      const drawH = trimH * scale;
      const drawX = (outW - drawW) / 2;
      const drawY = (outH - drawH) / 2;
      outCtx.drawImage(workCanvas, trimX, trimY, trimW, trimH, drawX, drawY, drawW, drawH);
    } else {
      outCtx.drawImage(workCanvas, trimX, trimY, trimW, trimH, 0, 0, outW, outH);
    }

    // 5. Compress to optional target KB
    const targetBytes = options.targetKB ? Math.max(1024, Math.round(options.targetKB * 1024)) : 0;
    let finalBlob: Blob;
    let qualityUsed = 0.92;

    if (options.outputMime === 'image/png' || !targetBytes) {
      finalBlob = await canvasToBlob(outCanvas, options.outputMime, 0.92);
    } else {
      const highBlob = await canvasToBlob(outCanvas, options.outputMime, 0.95);
      if (highBlob.size <= targetBytes) {
        finalBlob = highBlob;
        qualityUsed = 0.95;
      } else {
        let low = 0.08;
        let high = 0.94;
        let bestUnder: { blob: Blob; quality: number } | null = null;
        let lowest: { blob: Blob; quality: number } | null = null;
        for (let i = 0; i < 9; i++) {
          checkAborted(signal);
          const mid = (low + high) / 2;
          const b = await canvasToBlob(outCanvas, options.outputMime, mid);
          lowest = !lowest || b.size < lowest.blob.size ? { blob: b, quality: mid } : lowest;
          if (b.size <= targetBytes) {
            bestUnder = { blob: b, quality: mid };
            low = mid + 0.005;
          } else {
            high = mid - 0.005;
          }
          if (high - low < 0.015) break;
        }
        finalBlob = (bestUnder || lowest!).blob;
        qualityUsed = (bestUnder || lowest!).quality;
      }
    }

    const meetsTarget = !targetBytes || finalBlob.size <= targetBytes;
    return {
      blob: finalBlob,
      objectUrl: URL.createObjectURL(finalBlob),
      width: outW,
      height: outH,
      originalWidth: srcW,
      originalHeight: srcH,
      originalSize: file.size,
      compressedSize: finalBlob.size,
      targetBytes,
      qualityUsed,
      mimeType: options.outputMime,
      meetsTarget,
      downscaled: outW < srcW || outH < srcH,
      warning: !meetsTarget
        ? options.outputMime === 'image/png'
          ? 'PNG output exceeded the target KB. Switch format to JPG to hit small KB limits easily.'
          : `Could not shrink below ${options.targetKB} KB at ${outW}×${outH}px. Try slightly smaller dimensions.`
        : undefined,
    };
  } finally {
    URL.revokeObjectURL(loaded.objectUrl);
  }
}

/**
 * Edge-connected flood fill background replacement for passport photos.
 * Samples border pixels and smoothly replaces similar connected outer pixels.
 */
function replaceConnectedBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  targetHex: string,
  tolerance: number
) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Parse target hex
  const hex = targetHex.replace('#', '');
  const tR = parseInt(hex.substring(0, 2), 16) || 255;
  const tG = parseInt(hex.substring(2, 4), 16) || 255;
  const tB = parseInt(hex.substring(4, 6), 16) || 255;

  // Compute average background color from top corners & upper side edges
  const samples: Array<[number, number]> = [
    [2, 2],
    [width - 3, 2],
    [Math.floor(width * 0.15), 2],
    [Math.floor(width * 0.85), 2],
    [2, Math.floor(height * 0.2)],
    [width - 3, Math.floor(height * 0.2)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (const [sx, sy] of samples) {
    const cx = Math.max(0, Math.min(width - 1, sx));
    const cy = Math.max(0, Math.min(height - 1, sy));
    const idx = (cy * width + cx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
    count++;
  }
  const bgR = sumR / count;
  const bgG = sumG / count;
  const bgB = sumB / count;

  const colorDist = (r: number, g: number, b: number, r2: number, g2: number, b2: number) =>
    Math.sqrt((r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2);

  const visited = new Uint8Array(width * height);
  const stack: number[] = [];
  const tolDist = tolerance * 2.1;

  // Seed flood fill along top, left, and right borders
  for (let x = 0; x < width; x++) {
    stack.push(x);
  }
  for (let y = 1; y < Math.floor(height * 0.92); y++) {
    stack.push(y * width);
    stack.push(y * width + (width - 1));
  }

  while (stack.length > 0) {
    const pos = stack.pop()!;
    if (visited[pos]) continue;
    visited[pos] = 1;

    const i = pos * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const dist = colorDist(r, g, b, bgR, bgG, bgB);

    if (dist <= tolDist) {
      // Soft feather near the tolerance edge
      const feather = dist > tolDist * 0.72 ? (tolDist - dist) / (tolDist * 0.28) : 1;
      const alpha = Math.max(0, Math.min(1, feather));
      data[i] = Math.round(r * (1 - alpha) + tR * alpha);
      data[i + 1] = Math.round(g * (1 - alpha) + tG * alpha);
      data[i + 2] = Math.round(b * (1 - alpha) + tB * alpha);

      const x = pos % width;
      const y = (pos - x) / width;
      if (x > 0 && !visited[pos - 1]) stack.push(pos - 1);
      if (x < width - 1 && !visited[pos + 1]) stack.push(pos + 1);
      if (y > 0 && !visited[pos - width]) stack.push(pos - width);
      if (y < height - 1 && !visited[pos + width]) stack.push(pos + width);
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export async function renderPassportCanvas(
  loaded: LoadedImage,
  options: PassportOptions
): Promise<HTMLCanvasElement> {
  const outW = Math.max(60, Math.round(options.outputWidth));
  const outH = Math.max(60, Math.round(options.outputHeight));
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.fillStyle = options.backgroundColor || '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Cover scale multiplied by zoom
  const coverScale = Math.max(outW / loaded.width, outH / loaded.height) * Math.max(0.5, options.zoom);
  const drawW = loaded.width * coverScale;
  const drawH = loaded.height * coverScale;
  const drawX = (outW - drawW) / 2 + options.offsetX * outW;
  const drawY = (outH - drawH) / 2 + options.offsetY * outH;

  ctx.drawImage(loaded.image, drawX, drawY, drawW, drawH);

  if (options.replaceBackground) {
    replaceConnectedBackground(ctx, outW, outH, options.backgroundColor, options.bgTolerance);
  }

  return canvas;
}

export async function exportPassportPhoto(
  file: File,
  options: PassportOptions,
  signal?: AbortSignal
): Promise<CompressionResult> {
  const loaded = await loadImageFile(file);
  try {
    checkAborted(signal);
    const canvas = await renderPassportCanvas(loaded, options);
    const outW = canvas.width;
    const outH = canvas.height;
    const targetBytes = options.targetKB ? Math.max(1024, Math.round(options.targetKB * 1024)) : 0;

    let finalBlob: Blob;
    let qualityUsed = 0.94;

    if (options.outputMime === 'image/png' || !targetBytes) {
      finalBlob = await canvasToBlob(canvas, options.outputMime, 0.94);
    } else {
      const highBlob = await canvasToBlob(canvas, options.outputMime, 0.96);
      if (highBlob.size <= targetBytes) {
        finalBlob = highBlob;
        qualityUsed = 0.96;
      } else {
        let low = 0.1;
        let high = 0.95;
        let bestUnder: { blob: Blob; quality: number } | null = null;
        let lowest: { blob: Blob; quality: number } | null = null;
        for (let i = 0; i < 9; i++) {
          checkAborted(signal);
          const mid = (low + high) / 2;
          const b = await canvasToBlob(canvas, options.outputMime, mid);
          lowest = !lowest || b.size < lowest.blob.size ? { blob: b, quality: mid } : lowest;
          if (b.size <= targetBytes) {
            bestUnder = { blob: b, quality: mid };
            low = mid + 0.005;
          } else {
            high = mid - 0.005;
          }
          if (high - low < 0.015) break;
        }
        finalBlob = (bestUnder || lowest!).blob;
        qualityUsed = (bestUnder || lowest!).quality;
      }
    }

    const meetsTarget = !targetBytes || finalBlob.size <= targetBytes;
    return {
      blob: finalBlob,
      objectUrl: URL.createObjectURL(finalBlob),
      width: outW,
      height: outH,
      originalWidth: loaded.width,
      originalHeight: loaded.height,
      originalSize: file.size,
      compressedSize: finalBlob.size,
      targetBytes,
      qualityUsed,
      mimeType: options.outputMime,
      meetsTarget,
      downscaled: outW < loaded.width || outH < loaded.height,
      warning: !meetsTarget
        ? `Could not compress below ${options.targetKB} KB at ${outW}×${outH}px. Lowest achieved size is ${(finalBlob.size / 1024).toFixed(1)} KB.`
        : undefined,
    };
  } finally {
    URL.revokeObjectURL(loaded.objectUrl);
  }
}
