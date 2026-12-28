import { useState } from 'react';
import { Download, RotateCw, RotateCcw, Trash2, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { getPdfInfo, renderPdfPageThumbnails, rotatePdf } from '../../lib/pdfProcessor';
import { buildOutputFilename, downloadBlob, formatBytes, isPdfFile } from '../../lib/format';

interface ThumbPage {
  pageNumber: number;
  dataUrl: string;
}

export function RotatePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<ThumbPage[]>([]);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (selected: File) => {
    setError(null);
    setOutputBlob(null);
    setRotations({});
    setThumbs([]);
    try {
      const info = await getPdfInfo(selected);
      setFile(selected);
      setPageCount(info.pageCount);
      setLoadingThumbs(true);
      const rendered = await renderPdfPageThumbnails(selected, 24, 180);
      setThumbs(rendered);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    } finally {
      setLoadingThumbs(false);
    }
  };

  const rotateAll = (delta: number) => {
    setOutputBlob(null);
    setRotations((prev) => {
      const next: Record<number, number> = { ...prev };
      for (let i = 1; i <= pageCount; i++) {
        next[i] = ((next[i] || 0) + delta + 360) % 360;
      }
      return next;
    });
  };

  const rotateOne = (pageNumber: number, delta: number) => {
    setOutputBlob(null);
    setRotations((prev) => ({
      ...prev,
      [pageNumber]: ((prev[pageNumber] || 0) + delta + 360) % 360,
    }));
  };

  const handleSave = async () => {
    if (!file) return;
    setError(null);
    setSaving(true);
    try {
      const blob = await rotatePdf(file, rotations);
      setOutputBlob(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rotation failed.');
    } finally {
      setSaving(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-3">
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF file here to rotate pages"
          hint="Preview pages and rotate individually or all at once"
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
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{file.name}</p>
          <p className="font-mono text-xs tabular-nums text-slate-500">
            {formatBytes(file.size)} · {pageCount} {pageCount === 1 ? 'page' : 'pages'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setThumbs([]);
            setRotations({});
            setOutputBlob(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove / Replace</span>
        </button>
      </div>

      {/* Bulk actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => rotateAll(-90)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Rotate all left (90°)</span>
        </button>
        <button
          type="button"
          onClick={() => rotateAll(90)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Rotate all right (90°)</span>
        </button>
        <button
          type="button"
          onClick={() => rotateAll(180)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <span>Rotate all 180°</span>
        </button>
      </div>

      {loadingThumbs ? (
        <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Rendering page previews...</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {thumbs.map((t) => {
            const angle = rotations[t.pageNumber] || 0;
            return (
              <div key={t.pageNumber} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex h-36 items-center justify-center overflow-hidden rounded bg-white p-1 dark:bg-slate-900">
                  <img
                    src={t.dataUrl}
                    alt={`Page ${t.pageNumber}`}
                    className="max-h-full max-w-full object-contain transition-transform duration-150"
                    style={{ transform: `rotate(${angle}deg)` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    Page {t.pageNumber}{angle ? ` · ${angle}°` : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => rotateOne(t.pageNumber, -90)}
                      aria-label={`Rotate page ${t.pageNumber} left`}
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => rotateOne(t.pageNumber, 90)}
                      aria-label={`Rotate page ${t.pageNumber} right`}
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pageCount > 24 && (
        <p className="text-xs text-slate-500">
          Showing previews for the first 24 pages. Bulk rotation applies to all {pageCount} pages.
        </p>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        <span>{saving ? 'Saving...' : 'Save Rotated PDF'}</span>
      </button>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {outputBlob && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Rotated PDF ready ({formatBytes(outputBlob.size)})</span>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob(outputBlob, buildOutputFilename(file.name, 'rotated', 'pdf'))}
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
