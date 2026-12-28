export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PDF_MIME_TYPE = 'application/pdf';

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes === 0) return '0 B';
  const k = 1024;
  if (bytes < k) return `${bytes} B`;
  const kb = bytes / k;
  if (kb < k) return `${kb.toFixed(decimals)} KB`;
  const mb = kb / k;
  return `${mb.toFixed(Math.max(decimals, 2))} MB`;
}

export function formatKB(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function calcReductionPercent(originalBytes: number, resultBytes: number): number {
  if (originalBytes <= 0) return 0;
  return ((originalBytes - resultBytes) / originalBytes) * 100;
}

export function getExtensionForMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'application/pdf':
      return 'pdf';
    default:
      return 'bin';
  }
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function buildOutputFilename(originalName: string, suffix: string, newExt: string): string {
  const base = stripExtension(originalName).replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'file';
  return `${base}-${suffix}.${newExt}`;
}

export function isImageFile(file: File): boolean {
  if (IMAGE_MIME_TYPES.includes(file.type)) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

export function isJpegFile(file: File): boolean {
  return file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
}

export function isPngFile(file: File): boolean {
  return file.type === 'image/png' || /\.png$/i.test(file.name);
}

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function parsePageRanges(input: string, maxPages: number): { pages: number[]; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { pages: [], error: 'Enter at least one page number or range (for example: 1-3, 5).' };
  }
  const tokens = trimmed.split(',').map((t) => t.trim()).filter(Boolean);
  const seen = new Set<number>();
  const pages: number[] = [];

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const n = parseInt(token, 10);
      if (n < 1 || n > maxPages) {
        return { pages: [], error: `Page ${n} is out of range (document has ${maxPages} pages).` };
      }
      if (!seen.has(n)) {
        seen.add(n);
        pages.push(n);
      }
    } else if (/^\d+\s*-\s*\d+$/.test(token)) {
      const [startStr, endStr] = token.split('-').map((s) => s.trim());
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
        return { pages: [], error: `Range ${token} is out of range (document has ${maxPages} pages).` };
      }
      if (start > end) {
        return { pages: [], error: `Invalid range ${token}: starting page cannot be greater than ending page.` };
      }
      for (let i = start; i <= end; i++) {
        if (!seen.has(i)) {
          seen.add(i);
          pages.push(i);
        }
      }
    } else {
      return { pages: [], error: `Could not understand "${token}". Use formats like 1-3, 5, 8.` };
    }
  }

  return { pages };
}
