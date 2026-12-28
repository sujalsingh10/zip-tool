import { useState, useRef, useEffect, useCallback } from 'react';
import JSZip from 'jszip';
import {
  Download,
  Trash2,
  Plus,
  Loader2,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Archive,
} from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { compressImageToTargetKB, CompressionResult, OutputImageMime } from '../../lib/imageProcessor';
import {
  buildOutputFilename,
  calcReductionPercent,
  downloadBlob,
  formatBytes,
  getExtensionForMime,
  isImageFile,
} from '../../lib/format';

interface BatchItem {
  id: string;
  file: File;
  status: 'pending' | 'processing' | 'done' | 'error';
  result?: CompressionResult;
  error?: string;
}

interface BatchImageToolProps {
  initialFiles?: File[] | null;
  onConsumeInitialFiles?: () => void;
}

export function BatchImageTool({ initialFiles, onConsumeInitialFiles }: BatchImageToolProps) {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [targetKB, setTargetKB] = useState('100');
  const [maxDimension, setMaxDimension] = useState('');
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');
  const [running, setRunning] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const addFiles = useCallback((files: File[]) => {
    setError(null);
    const added: BatchItem[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      status: 'pending',
    }));
    setItems((prev) => [...prev, ...added]);
  }, []);

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      addFiles(initialFiles);
      onConsumeInitialFiles?.();
    }
  }, [initialFiles, addFiles, onConsumeInitialFiles]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      items.forEach((i) => {
        if (i.result) URL.revokeObjectURL(i.result.objectUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearAll = () => {
    abortRef.current?.abort();
    items.forEach((i) => {
      if (i.result) URL.revokeObjectURL(i.result.objectUrl);
    });
    setItems([]);
    setCompletedCount(0);
    setError(null);
  };

  const runBatch = async () => {
    if (items.length === 0) return;
    const kbVal = parseFloat(targetKB);
    if (!Number.isFinite(kbVal) || kbVal < 5 || kbVal > 50000) {
      setError('Enter a valid target size between 5 and 50,000 KB.');
      return;
    }
    const maxDim = maxDimension.trim() ? parseInt(maxDimension, 10) : undefined;
    if (maxDim !== undefined && (!Number.isFinite(maxDim) || maxDim < 64 || maxDim > 10000)) {
      setError('Max dimension must be between 64 and 10,000 px, or leave blank.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setRunning(true);
    setCompletedCount(0);

    // Reset statuses
    setItems((prev) =>
      prev.map((item) => {
        if (item.result) URL.revokeObjectURL(item.result.objectUrl);
        return { ...item, status: 'pending', result: undefined, error: undefined };
      })
    );

    const snapshot = [...items];
    for (let i = 0; i < snapshot.length; i++) {
      if (controller.signal.aborted) break;
      const current = snapshot[i];

      setItems((prev) =>
        prev.map((item) => (item.id === current.id ? { ...item, status: 'processing' } : item))
      );

      try {
        const res = await compressImageToTargetKB(
          current.file,
          {
            targetKB: kbVal,
            outputMime,
            allowDownscale: true,
            strictExact: true,
            maxDimension: maxDim,
          },
          controller.signal
        );
        setItems((prev) =>
          prev.map((item) => (item.id === current.id ? { ...item, status: 'done', result: res } : item))
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') break;
        setItems((prev) =>
          prev.map((item) =>
            item.id === current.id
              ? { ...item, status: 'error', error: err instanceof Error ? err.message : 'Failed' }
              : item
          )
        );
      }
      setCompletedCount(i + 1);
    }

    setRunning(false);
  };

  const downloadAllZip = async () => {
    const doneItems = items.filter((i) => i.status === 'done' && i.result);
    if (doneItems.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();
      const kbTag = `${Math.round(parseFloat(targetKB) || 100)}kb`;
      for (const item of doneItems) {
        const res = item.result!;
        let name = buildOutputFilename(item.file.name, kbTag, getExtensionForMime(res.mimeType));
        let counter = 2;
        while (usedNames.has(name)) {
          name = buildOutputFilename(item.file.name, `${kbTag}-${counter}`, getExtensionForMime(res.mimeType));
          counter++;
        }
        usedNames.add(name);
        zip.file(name, res.blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `compressed-${doneItems.length}-images.zip`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build ZIP archive.');
    } finally {
      setZipping(false);
    }
  };

  const doneCount = items.filter((i) => i.status === 'done').length;

  if (items.length === 0) {
    return (
      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        label="Drop multiple images for batch compression"
        hint="Apply the same KB target and optional max dimension across all files, then download as ZIP"
        validateFile={(f) => (isImageFile(f) ? null : `"${f.name}" is not a supported image format.`)}
        onFilesSelected={addFiles}
      />
    );
  }

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {items.length} {items.length === 1 ? 'image' : 'images'} in batch queue
        </p>
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add images</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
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
            onClick={clearAll}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Clear queue
          </button>
        </div>
      </div>

      {/* Shared settings */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="batch-kb" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Target Max Size (KB)
          </label>
          <input
            id="batch-kb"
            type="number"
            min={5}
            max={50000}
            value={targetKB}
            onChange={(e) => setTargetKB(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label htmlFor="batch-dim" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Max Width / Height (optional px)
          </label>
          <input
            id="batch-dim"
            type="number"
            min={64}
            max={10000}
            placeholder="Keep original unless needed"
            value={maxDimension}
            onChange={(e) => setMaxDimension(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label htmlFor="batch-fmt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Output Format
          </label>
          <select
            id="batch-fmt"
            value={outputMime}
            onChange={(e) => setOutputMime(e.target.value as OutputImageMime)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WebP</option>
            <option value="image/png">PNG</option>
          </select>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={runBatch}
          disabled={running}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Processing {completedCount} / {items.length}...</span>
            </>
          ) : (
            <span>Compress All ({items.length})</span>
          )}
        </button>

        {running && (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        )}

        {doneCount > 0 && !running && (
          <button
            type="button"
            onClick={downloadAllZip}
            disabled={zipping}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
            <span>{zipping ? 'Building ZIP...' : `Download All as ZIP (${doneCount})`}</span>
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Results table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2.5">File</th>
              <th className="px-4 py-2.5 text-right">Original</th>
              <th className="px-4 py-2.5 text-right">Output</th>
              <th className="px-4 py-2.5 text-right">Change</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((item) => {
              const res = item.result;
              const pct = res ? calcReductionPercent(res.originalSize, res.compressedSize) : null;
              return (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="max-w-[200px] truncate px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {item.file.name}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {formatBytes(item.file.size)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                    {res ? `${formatBytes(res.compressedSize)}` : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {pct !== null ? (pct >= 0 ? `-${pct.toFixed(0)}%` : `+${Math.abs(pct).toFixed(0)}%`) : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {item.status === 'pending' && <span className="text-slate-500">Queued</span>}
                    {item.status === 'processing' && (
                      <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        Working
                      </span>
                    )}
                    {item.status === 'error' && (
                      <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.error || 'Error'}
                      </span>
                    )}
                    {item.status === 'done' && res && (
                      res.meetsTarget ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400" title={res.warning}>
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          Above target
                        </span>
                      )
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {res && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadBlob(
                              res.blob,
                              buildOutputFilename(item.file.name, `${Math.round(parseFloat(targetKB) || 100)}kb`, getExtensionForMime(res.mimeType))
                            )
                          }
                          aria-label={`Download ${item.file.name}`}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={running}
                        onClick={() => {
                          if (item.result) URL.revokeObjectURL(item.result.objectUrl);
                          setItems((prev) => prev.filter((p) => p.id !== item.id));
                        }}
                        aria-label={`Remove ${item.file.name}`}
                        className="rounded p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
