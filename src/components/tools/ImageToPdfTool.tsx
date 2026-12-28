import { useState, useEffect } from 'react';
import { Download, ArrowUp, ArrowDown, Trash2, Plus, Loader2, XCircle, CheckCircle2 } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { imagesToPdf } from '../../lib/pdfProcessor';
import { downloadBlob, formatBytes, isImageFile, isJpegFile, isPngFile, stripExtension } from '../../lib/format';

interface QueuedImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface ImageToPdfToolProps {
  mode: 'jpg' | 'png';
}

export function ImageToPdfTool({ mode }: ImageToPdfToolProps) {
  const [items, setItems] = useState<QueuedImage[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginPt, setMarginPt] = useState(18);
  const [converting, setConverting] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = (files: File[]) => {
    setOutputBlob(null);
    setError(null);
    const added: QueuedImage[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setItems((prev) => [...prev, ...added]);
  };

  const removeItem = (id: string) => {
    setOutputBlob(null);
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    setOutputBlob(null);
    setItems((prev) => {
      const next = [...prev];
      const targetIdx = index + delta;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    });
  };

  const handleConvert = async () => {
    if (items.length === 0) return;
    setError(null);
    setOutputBlob(null);
    setConverting(true);
    setProgressLabel('Converting images...');
    try {
      const blob = await imagesToPdf(
        items.map((i) => i.file),
        { pageSize, orientation, marginPt },
        (_pct, label) => setProgressLabel(label)
      );
      setOutputBlob(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF conversion failed.');
    } finally {
      setConverting(false);
    }
  };

  const accept = mode === 'jpg' ? 'image/jpeg,.jpg,.jpeg' : 'image/png,.png';
  const validate = (f: File) => {
    if (mode === 'jpg' && !isJpegFile(f) && !isImageFile(f)) {
      return `"${f.name}" is not a valid JPG image.`;
    }
    if (mode === 'png' && !isPngFile(f) && !isImageFile(f)) {
      return `"${f.name}" is not a valid PNG image.`;
    }
    return null;
  };

  if (items.length === 0) {
    return (
      <FileDropzone
        accept={accept}
        multiple
        label={mode === 'jpg' ? 'Drop JPG images here to convert to PDF' : 'Drop PNG images here to convert to PDF'}
        hint={mode === 'jpg' ? 'Select one or multiple JPG/JPEG files' : 'Select one or multiple PNG files'}
        validateFile={validate}
        onFilesSelected={addFiles}
      />
    );
  }

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {items.length} {items.length === 1 ? 'image' : 'images'} ready (drag order using arrows)
        </p>
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add more</span>
            <input
              type="file"
              accept={accept}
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
              items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
              setItems([]);
              setOutputBlob(null);
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Clear all
          </button>
        </div>
      </div>

      {/* Queue list */}
      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {items.map((item, idx) => (
          <li key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-5 font-mono text-xs tabular-nums text-slate-400">{idx + 1}.</span>
              <img src={item.previewUrl} alt={item.file.name} className="h-10 w-10 shrink-0 rounded border border-slate-200 object-cover dark:border-slate-700" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{item.file.name}</p>
                <p className="font-mono text-xs tabular-nums text-slate-500">{formatBytes(item.file.size)}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveItem(idx, -1)}
                aria-label={`Move ${item.file.name} up`}
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={idx === items.length - 1}
                onClick={() => moveItem(idx, 1)}
                aria-label={`Move ${item.file.name} down`}
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Settings */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="imgpdf-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Page Size
          </label>
          <select
            id="imgpdf-size"
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter' | 'fit')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="a4">A4 (210 × 297 mm)</option>
            <option value="letter">US Letter (8.5 × 11 in)</option>
            <option value="fit">Fit to Image Size</option>
          </select>
        </div>

        <div>
          <label htmlFor="imgpdf-orient" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Orientation
          </label>
          <select
            id="imgpdf-orient"
            disabled={pageSize === 'fit'}
            value={orientation}
            onChange={(e) => setOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="auto">Auto (Match Image)</option>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>

        <div>
          <label htmlFor="imgpdf-margin" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Page Margin (pt)
          </label>
          <select
            id="imgpdf-margin"
            value={marginPt}
            onChange={(e) => setMarginPt(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value={0}>No Margin (0 pt)</option>
            <option value={18}>Small (18 pt)</option>
            <option value={36}>Normal (36 pt)</option>
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={handleConvert}
        disabled={converting}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
      >
        {converting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{progressLabel || 'Converting...'}</span>
          </>
        ) : (
          <span>Convert {items.length} {items.length === 1 ? 'Image' : 'Images'} to PDF</span>
        )}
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
            <span>PDF ready ({formatBytes(outputBlob.size)} · {items.length} {items.length === 1 ? 'page' : 'pages'})</span>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                outputBlob,
                items.length === 1 ? `${stripExtension(items[0].file.name)}.pdf` : `images-combined-${items.length}-pages.pdf`
              )
            }
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
        </div>
      )}
    </div>
  );
}
