import { useState } from 'react';
import { Download, Trash2, Loader2, CheckCircle2, XCircle, FileText } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { getPdfInfo, PdfInfo, splitPdf } from '../../lib/pdfProcessor';
import { downloadBlob, formatBytes, isPdfFile, parsePageRanges, stripExtension } from '../../lib/format';

export function SplitPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [mode, setMode] = useState<'range' | 'all-zip'>('range');
  const [rangeText, setRangeText] = useState('1');
  const [processing, setProcessing] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [result, setResult] = useState<{ blob: Blob; isZip: boolean; outputCount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (selected: File) => {
    setError(null);
    setResult(null);
    try {
      const meta = await getPdfInfo(selected);
      setFile(selected);
      setInfo(meta);
      setRangeText(meta.pageCount > 1 ? `1-${Math.min(2, meta.pageCount)}` : '1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    }
  };

  const handleSplit = async () => {
    if (!file || !info) return;
    setError(null);
    setResult(null);

    let pages: number[] = [];
    if (mode === 'range') {
      const parsed = parsePageRanges(rangeText, info.pageCount);
      if (parsed.error) {
        setError(parsed.error);
        return;
      }
      pages = parsed.pages;
    }

    setProcessing(true);
    try {
      const res = await splitPdf(file, mode, pages, (_pct, label) => setProgressLabel(label));
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not split PDF.');
    } finally {
      setProcessing(false);
    }
  };

  if (!file || !info) {
    return (
      <div className="space-y-3">
        <FileDropzone
          accept="application/pdf,.pdf"
          label="Drop a PDF file here to split"
          hint="Extract specific pages or separate every page into a ZIP archive"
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
              {formatBytes(file.size)} · {info.pageCount} {info.pageCount === 1 ? 'page' : 'pages'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setInfo(null);
            setResult(null);
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove / Replace</span>
        </button>
      </div>

      <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setMode('range')}
          className={`rounded-md px-4 py-1.5 text-sm font-medium ${
            mode === 'range'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Extract specific pages
        </button>
        <button
          type="button"
          onClick={() => setMode('all-zip')}
          className={`rounded-md px-4 py-1.5 text-sm font-medium ${
            mode === 'all-zip'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Split every page (ZIP)
        </button>
      </div>

      {mode === 'range' ? (
        <div className="space-y-2">
          <label htmlFor="split-range" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Pages to Extract (1 – {info.pageCount})
          </label>
          <input
            id="split-range"
            type="text"
            value={rangeText}
            onChange={(e) => setRangeText(e.target.value)}
            placeholder="e.g. 1-3, 5"
            className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Separate individual pages with commas and consecutive ranges with a hyphen (for example: <code className="font-mono">1-3, 5</code>).
          </p>
        </div>
      ) : (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          All {info.pageCount} pages will be saved as separate PDF documents bundled inside one downloadable ZIP archive.
        </p>
      )}

      <button
        type="button"
        onClick={handleSplit}
        disabled={processing}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{progressLabel || 'Splitting...'}</span>
          </>
        ) : (
          <span>{mode === 'range' ? 'Extract Pages' : `Split into ${info.pageCount} PDFs`}</span>
        )}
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
              {result.isZip
                ? `ZIP ready with ${result.outputCount} PDFs (${formatBytes(result.blob.size)})`
                : `Extracted PDF ready (${result.outputCount} pages · ${formatBytes(result.blob.size)})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                result.blob,
                result.isZip
                  ? `${stripExtension(file.name)}-split-pages.zip`
                  : `${stripExtension(file.name)}-extracted.pdf`
              )
            }
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download {result.isZip ? 'ZIP' : 'PDF'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
