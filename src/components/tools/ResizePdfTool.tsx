import { useState } from 'react';
import { Download, Trash2, Loader2, CheckCircle2, XCircle, FileText } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { getPdfInfo, PdfInfo, ResizePagePreset, resizePdfPages } from '../../lib/pdfProcessor';
import { buildOutputFilename, downloadBlob, formatBytes, isPdfFile } from '../../lib/format';

export function ResizePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [preset, setPreset] = useState<ResizePagePreset>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [customW, setCustomW] = useState(210);
  const [customH, setCustomH] = useState(297);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; targetWidthPt: number; targetHeightPt: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (selected: File) => {
    setError(null);
    setResult(null);
    try {
      const meta = await getPdfInfo(selected);
      setFile(selected);
      setInfo(meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    }
  };

  const handleResize = async () => {
    if (!file) return;
    setError(null);
    setResult(null);
    setProcessing(true);
    try {
      const res = await resizePdfPages(file, preset, { width: customW, height: customH }, orientation);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resize failed.');
    } finally {
      setProcessing(false);
    }
  };

  if (!file || !info) {
    return (
      <div className="space-y-3">
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF file here to resize pages"
          hint="Standardize pages to A4, Letter, Legal, A3, A5, or custom dimensions"
          validateFile={(f) => (isPdfFile(f) ? null : `"${f.name}" is not a PDF file.`)}
          onFilesSelected={(files) => handleSelect(files[0])}
        />
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{file.name}</p>
            <p className="font-mono text-xs tabular-nums text-slate-500">
              {formatBytes(file.size)} · {info.pageCount} pages · {info.widthPt}×{info.heightPt} pt
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setInfo(null);
            setResult(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove / Replace</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pdf-rs-preset" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            New Page Size
          </label>
          <select
            id="pdf-rs-preset"
            value={preset}
            onChange={(e) => setPreset(e.target.value as ResizePagePreset)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="a4">A4 (210 × 297 mm)</option>
            <option value="letter">US Letter (215.9 × 279.4 mm)</option>
            <option value="legal">US Legal (215.9 × 355.6 mm)</option>
            <option value="a3">A3 (297 × 420 mm)</option>
            <option value="a5">A5 (148 × 210 mm)</option>
            <option value="custom">Custom Dimensions (mm)</option>
          </select>
        </div>

        <div>
          <label htmlFor="pdf-rs-orient" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Orientation
          </label>
          <select
            id="pdf-rs-orient"
            disabled={preset === 'custom'}
            value={orientation}
            onChange={(e) => setOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="auto">Auto (Preserve Page Orientation)</option>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>
      </div>

      {preset === 'custom' && (
        <div className="grid max-w-sm grid-cols-2 gap-3">
          <div>
            <label htmlFor="pdf-cw" className="block text-xs text-slate-600 dark:text-slate-400">
              Width (mm)
            </label>
            <input
              id="pdf-cw"
              type="number"
              min={30}
              max={1500}
              value={customW}
              onChange={(e) => setCustomW(Number(e.target.value) || 210)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label htmlFor="pdf-ch" className="block text-xs text-slate-600 dark:text-slate-400">
              Height (mm)
            </label>
            <input
              id="pdf-ch"
              type="number"
              min={30}
              max={1500}
              value={customH}
              onChange={(e) => setCustomH(Number(e.target.value) || 297)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleResize}
        disabled={processing}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
      >
        {processing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        <span>{processing ? 'Resizing PDF...' : 'Resize PDF Pages'}</span>
      </button>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Resized PDF ready ({result.targetWidthPt}×{result.targetHeightPt} pt · {formatBytes(result.blob.size)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob(result.blob, buildOutputFilename(file.name, preset, 'pdf'))}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
        </div>
      )}
    </div>
  );
}
