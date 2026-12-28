import { useState, useEffect, useCallback } from 'react';
import { Download, ArrowUp, ArrowDown, Trash2, Plus, Loader2, XCircle, CheckCircle2, FileText } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { getPdfInfo, mergePdfs } from '../../lib/pdfProcessor';
import { downloadBlob, formatBytes, isPdfFile } from '../../lib/format';

interface PdfItem {
  id: string;
  file: File;
  pageCount: number;
}

interface MergePdfToolProps {
  initialFiles?: File[] | null;
  onConsumeInitialFiles?: () => void;
}

export function MergePdfTool({ initialFiles, onConsumeInitialFiles }: MergePdfToolProps) {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [merging, setMerging] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [result, setResult] = useState<{ blob: Blob; totalPages: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback(async (files: File[]) => {
    setError(null);
    setResult(null);
    const added: PdfItem[] = [];
    for (const file of files) {
      try {
        const info = await getPdfInfo(file);
        added.push({
          id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          pageCount: info.pageCount,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : `Could not read "${file.name}".`);
      }
    }
    if (added.length > 0) setItems((prev) => [...prev, ...added]);
  }, []);

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      addFiles(initialFiles);
      onConsumeInitialFiles?.();
    }
  }, [initialFiles, addFiles, onConsumeInitialFiles]);

  const move = (idx: number, delta: -1 | 1) => {
    setResult(null);
    setItems((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setError('Add at least 2 PDF files to merge them together.');
      return;
    }
    setError(null);
    setResult(null);
    setMerging(true);
    try {
      const res = await mergePdfs(
        items.map((i) => i.file),
        (_pct, label) => setProgressLabel(label)
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Merge failed.');
    } finally {
      setMerging(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="space-y-3">
        <FileDropzone
          accept="application/pdf,.pdf"
          multiple
          label="Drop two or more PDF files to merge"
          hint="Unencrypted PDF documents combined losslessly in your browser"
          validateFile={(f) => (isPdfFile(f) ? null : `"${f.name}" is not a PDF file.`)}
          onFilesSelected={addFiles}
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
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {items.length} PDFs queued · {items.reduce((acc, i) => acc + i.pageCount, 0)} total pages
        </p>
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add PDF</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="sr-only"
              onChange={(e) => {
                if (e.target.files) addFiles(Array.from(e.target.files));
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setItems([]);
              setResult(null);
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Clear all
          </button>
        </div>
      </div>

      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {items.map((item, idx) => (
          <li key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{item.file.name}</p>
                <p className="font-mono text-xs tabular-nums text-slate-500">
                  {formatBytes(item.file.size)} · {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => move(idx, -1)}
                aria-label="Move up"
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={idx === items.length - 1}
                onClick={() => move(idx, 1)}
                aria-label="Move down"
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setItems((prev) => prev.filter((p) => p.id !== item.id));
                }}
                aria-label="Remove file"
                className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={handleMerge}
        disabled={merging || items.length < 2}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
      >
        {merging ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{progressLabel || 'Merging...'}</span>
          </>
        ) : (
          <span>Merge {items.length} PDFs</span>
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
            <span>Merged PDF ready ({result.totalPages} pages · {formatBytes(result.blob.size)})</span>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob(result.blob, `merged-${result.totalPages}-pages.pdf`)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Merged PDF</span>
          </button>
        </div>
      )}
    </div>
  );
}
