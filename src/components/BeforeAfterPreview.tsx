import { useState } from 'react';
import { formatBytes } from '../lib/format';

interface BeforeAfterPreviewProps {
  originalUrl: string;
  compressedUrl: string;
  originalSize: number;
  compressedSize: number;
  originalDims: string;
  compressedDims: string;
}

export function BeforeAfterPreview({
  originalUrl,
  compressedUrl,
  originalSize,
  compressedSize,
  originalDims,
  compressedDims,
}: BeforeAfterPreviewProps) {
  const [mode, setMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [splitPct, setSplitPct] = useState(50);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Before &amp; After Preview
        </span>
        <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('side-by-side')}
            className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              mode === 'side-by-side'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Side by side
          </button>
          <button
            type="button"
            onClick={() => setMode('slider')}
            className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              mode === 'slider'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Compare slider
          </button>
        </div>
      </div>

      {mode === 'side-by-side' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <figure className="space-y-2">
            <div className="bg-checkerboard flex h-64 items-center justify-center overflow-hidden rounded-lg border border-slate-200 p-2 dark:border-slate-800">
              <img
                src={originalUrl}
                alt="Original uploaded image"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <figcaption className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="font-medium text-slate-800 dark:text-slate-200">Original</span>
              <span className="font-mono tabular-nums">
                {formatBytes(originalSize)} · {originalDims}
              </span>
            </figcaption>
          </figure>

          <figure className="space-y-2">
            <div className="bg-checkerboard flex h-64 items-center justify-center overflow-hidden rounded-lg border border-slate-200 p-2 dark:border-slate-800">
              <img
                src={compressedUrl}
                alt="Compressed output image"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <figcaption className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="font-medium text-slate-800 dark:text-slate-200">Compressed</span>
              <span className="font-mono tabular-nums">
                {formatBytes(compressedSize)} · {compressedDims}
              </span>
            </figcaption>
          </figure>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="bg-checkerboard relative h-80 w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
            <img
              src={compressedUrl}
              alt="Compressed image preview"
              className="absolute inset-0 h-full w-full object-contain p-2"
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            >
              <img
                src={originalUrl}
                alt="Original image preview"
                className="h-full w-full object-contain p-2"
              />
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-blue-600"
              style={{ left: `${splitPct}%` }}
            />
            <span className="pointer-events-none absolute left-3 top-3 rounded bg-slate-900/75 px-2 py-0.5 text-xs font-medium text-white">
              Original · {formatBytes(originalSize)}
            </span>
            <span className="pointer-events-none absolute right-3 top-3 rounded bg-blue-700/85 px-2 py-0.5 text-xs font-medium text-white">
              Compressed · {formatBytes(compressedSize)}
            </span>
          </div>
          <label className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span>Original</span>
            <input
              type="range"
              min={0}
              max={100}
              value={splitPct}
              onChange={(e) => setSplitPct(Number(e.target.value))}
              aria-label="Compare original and compressed image"
              className="h-1.5 flex-1 cursor-pointer accent-blue-700"
            />
            <span>Compressed</span>
          </label>
        </div>
      )}
    </div>
  );
}
