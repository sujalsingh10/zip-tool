import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Download,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
} from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { BeforeAfterPreview } from '../BeforeAfterPreview';
import {
  compressImageToTargetKB,
  CompressionResult,
  loadImageFile,
  OutputImageMime,
} from '../../lib/imageProcessor';
import {
  buildOutputFilename,
  calcReductionPercent,
  downloadBlob,
  formatBytes,
  getExtensionForMime,
  isImageFile,
} from '../../lib/format';

const PRESET_KBS = [20, 50, 100, 200, 500];

interface ImageCompressorToolProps {
  defaultTargetKB?: number;
  strictExact?: boolean;
  initialFile?: File | null;
  onConsumeInitialFile?: () => void;
}

export function ImageCompressorTool({
  defaultTargetKB = 100,
  strictExact = false,
  initialFile,
  onConsumeInitialFile,
}: ImageCompressorToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [origDims, setOrigDims] = useState<{ w: number; h: number } | null>(null);
  const [targetKB, setTargetKB] = useState<string>(String(defaultTargetKB));
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');
  const [allowDownscale, setAllowDownscale] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setTargetKB(String(defaultTargetKB));
  }, [defaultTargetKB]);

  const clearResult = useCallback(() => {
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
  }, []);

  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    clearResult();
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    setOriginalUrl(null);
    setOrigDims(null);
    setFile(null);
    setError(null);
    setProgressPct(0);
    setProgressLabel('');
  }, [clearResult, originalUrl]);

  const handleSelectFile = useCallback(
    async (selected: File) => {
      abortRef.current?.abort();
      clearResult();
      setError(null);
      if (originalUrl) URL.revokeObjectURL(originalUrl);

      try {
        const loaded = await loadImageFile(selected);
        setFile(selected);
        setOriginalUrl(loaded.objectUrl);
        setOrigDims({ w: loaded.width, h: loaded.height });
        // Default to WebP if source is WebP; otherwise JPG so target KB works reliably
        setOutputMime(selected.type === 'image/webp' ? 'image/webp' : 'image/jpeg');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to read this image file.');
      }
    },
    [clearResult, originalUrl]
  );

  useEffect(() => {
    if (initialFile) {
      handleSelectFile(initialFile);
      onConsumeInitialFile?.();
    }
  }, [initialFile, handleSelectFile, onConsumeInitialFile]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (result) URL.revokeObjectURL(result.objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runCompression = async () => {
    if (!file) return;
    const kbVal = parseFloat(targetKB);
    if (!Number.isFinite(kbVal) || kbVal < 5 || kbVal > 50000) {
      setError('Enter a valid target size between 5 KB and 50,000 KB.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    clearResult();
    setIsProcessing(true);
    setProgressPct(5);
    setProgressLabel('Starting compression...');

    try {
      const res = await compressImageToTargetKB(
        file,
        {
          targetKB: kbVal,
          outputMime,
          allowDownscale,
          strictExact,
        },
        controller.signal,
        (pct, label) => {
          setProgressPct(pct);
          setProgressLabel(label);
        }
      );
      setResult(res);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Compression cancelled.');
      } else {
        setError(err instanceof Error ? err.message : 'Compression failed.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!result || !file) return;
    const kbTag = `${Math.round(parseFloat(targetKB) || result.compressedSize / 1024)}kb`;
    const filename = buildOutputFilename(file.name, kbTag, getExtensionForMime(result.mimeType));
    downloadBlob(result.blob, filename);
  };

  if (!file || !originalUrl) {
    return (
      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        label="Drop your image here to compress"
        hint="Supports JPG, JPEG, PNG, and WebP up to 50 MB"
        validateFile={(f) =>
          isImageFile(f) ? null : `"${f.name}" is not a supported image format. Use JPG, PNG, or WebP.`
        }
        onFilesSelected={(files) => handleSelectFile(files[0])}
      />
    );
  }

  const reductionPct = result ? calcReductionPercent(result.originalSize, result.compressedSize) : 0;

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      {/* File summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={originalUrl}
            alt="Uploaded thumbnail"
            className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{file.name}</p>
            <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {formatBytes(file.size)} · {origDims ? `${origDims.w}×${origDims.h} px` : 'Reading...'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove / Replace</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <div className="space-y-2 md:col-span-6">
          <label htmlFor="target-kb-input" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Target Maximum Size (KB)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_KBS.map((kb) => {
              const active = parseFloat(targetKB) === kb;
              return (
                <button
                  key={kb}
                  type="button"
                  onClick={() => setTargetKB(String(kb))}
                  className={`whitespace-nowrap rounded-md border px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {kb} KB
                </button>
              );
            })}
          </div>
          <div className="relative mt-2 max-w-[200px]">
            <input
              id="target-kb-input"
              type="number"
              min={5}
              max={50000}
              step={1}
              value={targetKB}
              onChange={(e) => setTargetKB(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-10 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500">
              KB
            </span>
          </div>
        </div>

        <div className="space-y-3 md:col-span-6">
          <div>
            <label htmlFor="output-format" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Output Format
            </label>
            <select
              id="output-format"
              value={outputMime}
              onChange={(e) => setOutputMime(e.target.value as OutputImageMime)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:max-w-[220px]"
            >
              <option value="image/jpeg">JPG (Best for forms &amp; photos)</option>
              <option value="image/webp">WebP (Smallest modern size)</option>
              <option value="image/png">PNG (Lossless, harder to shrink)</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={allowDownscale}
              onChange={(e) => setAllowDownscale(e.target.checked)}
              className="mt-1 h-4 w-4 accent-blue-700"
            />
            <span>Automatically adjust dimensions if needed to reach the exact KB limit</span>
          </label>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={runCompression}
          disabled={isProcessing}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Compressing...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Compress to ≤ {targetKB || '?'} KB</span>
            </>
          )}
        </button>

        {isProcessing && (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      {/* Progress */}
      {isProcessing && (
        <div className="space-y-1.5" role="status" aria-live="polite">
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>{progressLabel}</span>
            <span className="font-mono tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-blue-700 transition-all duration-150 dark:bg-blue-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="space-y-5 border-t border-slate-200 pt-6 dark:border-slate-800">
          {/* Status notice */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border px-4 py-3.5 ${
              result.meetsTarget
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200'
            }`}
          >
            <div className="flex items-start gap-2.5 text-sm">
              {result.meetsTarget ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="font-semibold">
                  {result.meetsTarget
                    ? `Target verified: ${formatBytes(result.compressedSize)} fits under ${(result.targetBytes / 1024).toFixed(0)} KB`
                    : `Target not met: smallest verified output is ${formatBytes(result.compressedSize)}`}
                </p>
                {result.warning && <p className="mt-1 text-xs opacity-90">{result.warning}</p>}
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download {getExtensionForMime(result.mimeType).toUpperCase()}</span>
            </button>
          </div>

          {/* Numeric stats */}
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Original Size</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatBytes(result.originalSize)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Compressed Size</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                {formatBytes(result.compressedSize)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Size Change</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {reductionPct >= 0 ? `-${reductionPct.toFixed(1)}%` : `+${Math.abs(reductionPct).toFixed(1)}%`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Output Dimensions</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {result.width}×{result.height}
              </dd>
            </div>
          </dl>

          <BeforeAfterPreview
            originalUrl={originalUrl}
            compressedUrl={result.objectUrl}
            originalSize={result.originalSize}
            compressedSize={result.compressedSize}
            originalDims={`${result.originalWidth}×${result.originalHeight} px`}
            compressedDims={`${result.width}×${result.height} px`}
          />
        </div>
      )}
    </div>
  );
}
