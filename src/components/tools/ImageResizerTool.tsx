import { useState, useEffect, useCallback } from 'react';
import { Download, Trash2, Lock, Unlock, RefreshCw, XCircle } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { loadImageFile, OutputImageMime, resizeImage } from '../../lib/imageProcessor';
import { buildOutputFilename, downloadBlob, formatBytes, getExtensionForMime, isImageFile } from '../../lib/format';

export function ImageResizerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);

  const [mode, setMode] = useState<'px' | 'percent'>('px');
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [percent, setPercent] = useState('50');
  const [lockAspect, setLockAspect] = useState(true);
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');
  const [quality, setQuality] = useState(90);

  const [result, setResult] = useState<{
    blob: Blob;
    objectUrl: string;
    width: number;
    height: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const clearResult = useCallback(() => {
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
  }, []);

  const handleReset = useCallback(() => {
    clearResult();
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    setFile(null);
    setOriginalUrl(null);
    setOrigW(0);
    setOrigH(0);
    setError(null);
  }, [clearResult, originalUrl]);

  const handleSelectFile = async (selected: File) => {
    clearResult();
    setError(null);
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    try {
      const loaded = await loadImageFile(selected);
      setFile(selected);
      setOriginalUrl(loaded.objectUrl);
      setOrigW(loaded.width);
      setOrigH(loaded.height);
      setWidth(String(loaded.width));
      setHeight(String(loaded.height));
      if (selected.type === 'image/png') setOutputMime('image/png');
      else if (selected.type === 'image/webp') setOutputMime('image/webp');
      else setOutputMime('image/jpeg');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read image.');
    }
  };

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (result) URL.revokeObjectURL(result.objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleWidthChange = (val: string) => {
    setWidth(val);
    const num = parseFloat(val);
    if (lockAspect && origW > 0 && Number.isFinite(num) && num > 0) {
      setHeight(String(Math.max(1, Math.round((num * origH) / origW))));
    }
  };

  const handleHeightChange = (val: string) => {
    setHeight(val);
    const num = parseFloat(val);
    if (lockAspect && origH > 0 && Number.isFinite(num) && num > 0) {
      setWidth(String(Math.max(1, Math.round((num * origW) / origH))));
    }
  };

  const handleResize = async () => {
    if (!file || origW <= 0) return;
    setError(null);
    let targetW = parseInt(width, 10);
    let targetH = parseInt(height, 10);

    if (mode === 'percent') {
      const pct = parseFloat(percent);
      if (!Number.isFinite(pct) || pct < 1 || pct > 400) {
        setError('Enter a resize percentage between 1% and 400%.');
        return;
      }
      targetW = Math.max(1, Math.round((origW * pct) / 100));
      targetH = Math.max(1, Math.round((origH * pct) / 100));
    }

    if (!Number.isFinite(targetW) || !Number.isFinite(targetH) || targetW < 1 || targetH < 1 || targetW > 12000 || targetH > 12000) {
      setError('Enter valid pixel dimensions between 1 and 12,000.');
      return;
    }

    setProcessing(true);
    clearResult();
    try {
      const res = await resizeImage(file, {
        width: targetW,
        height: targetH,
        outputMime,
        quality: quality / 100,
      });
      setResult({
        blob: res.blob,
        objectUrl: res.objectUrl,
        width: res.width,
        height: res.height,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resize failed.');
    } finally {
      setProcessing(false);
    }
  };

  if (!file || !originalUrl) {
    return (
      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        label="Drop an image here to resize"
        hint="Supports JPG, JPEG, PNG, and WebP up to 50 MB"
        validateFile={(f) => (isImageFile(f) ? null : `"${f.name}" is not a supported image format.`)}
        onFilesSelected={(files) => handleSelectFile(files[0])}
      />
    );
  }

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={originalUrl}
            alt="Original thumbnail"
            className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{file.name}</p>
            <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {formatBytes(file.size)} · {origW}×{origH} px
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove / Replace</span>
        </button>
      </div>

      {/* Mode switch */}
      <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setMode('px')}
          className={`whitespace-nowrap rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
            mode === 'px'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          By pixels (W × H)
        </button>
        <button
          type="button"
          onClick={() => setMode('percent')}
          className={`whitespace-nowrap rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
            mode === 'percent'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          By percentage
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {mode === 'px' ? (
          <div className="flex flex-wrap items-end gap-3 md:col-span-7">
            <div className="min-w-[120px] flex-1">
              <label htmlFor="resize-w" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Width (px)
              </label>
              <input
                id="resize-w"
                type="number"
                min={1}
                max={12000}
                value={width}
                onChange={(e) => handleWidthChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="button"
              onClick={() => setLockAspect((v) => !v)}
              aria-pressed={lockAspect}
              title={lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                lockAspect
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-400'
                  : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {lockAspect ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <Unlock className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{lockAspect ? 'Locked' : 'Free'}</span>
            </button>

            <div className="min-w-[120px] flex-1">
              <label htmlFor="resize-h" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Height (px)
              </label>
              <input
                id="resize-h"
                type="number"
                min={1}
                max={12000}
                value={height}
                onChange={(e) => handleHeightChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 md:col-span-7">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="resize-pct" className="font-medium text-slate-700 dark:text-slate-300">
                Scale Percentage
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {percent}% ({Math.max(1, Math.round((origW * (parseFloat(percent) || 100)) / 100))}×
                {Math.max(1, Math.round((origH * (parseFloat(percent) || 100)) / 100))} px)
              </span>
            </div>
            <input
              id="resize-pct"
              type="range"
              min={10}
              max={200}
              step={5}
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              className="h-2 w-full cursor-pointer accent-blue-700"
            />
            <div className="flex flex-wrap gap-1.5">
              {[25, 50, 75, 100, 150].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPercent(String(p))}
                  className={`rounded-md border px-3 py-1 font-mono text-xs tabular-nums ${
                    parseFloat(percent) === p
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3 md:col-span-5">
          <div>
            <label htmlFor="resizer-format" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Output Format
            </label>
            <select
              id="resizer-format"
              value={outputMime}
              onChange={(e) => setOutputMime(e.target.value as OutputImageMime)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>
          </div>
          {outputMime !== 'image/png' && (
            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <label htmlFor="resizer-quality">Encoding quality</label>
                <span className="font-mono tabular-nums">{quality}%</span>
              </div>
              <input
                id="resizer-quality"
                type="range"
                min={30}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-1 h-1.5 w-full cursor-pointer accent-blue-700"
              />
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleResize}
        disabled={processing}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        <span>{processing ? 'Resizing...' : 'Resize Image'}</span>
      </button>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Resized image ready
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                {result.width}×{result.height} px · {formatBytes(result.blob.size)} · {getExtensionForMime(outputMime).toUpperCase()}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  result.blob,
                  buildOutputFilename(file.name, `${result.width}x${result.height}`, getExtensionForMime(outputMime))
                )
              }
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Image</span>
            </button>
          </div>
          <div className="bg-checkerboard flex max-h-80 items-center justify-center overflow-hidden rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <img
              src={result.objectUrl}
              alt="Resized preview"
              className="max-h-72 max-w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
