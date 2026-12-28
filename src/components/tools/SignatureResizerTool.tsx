import { useState, useEffect, useCallback } from 'react';
import { Download, Trash2, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import { CompressionResult, loadImageFile, OutputImageMime, processSignature } from '../../lib/imageProcessor';
import { buildOutputFilename, downloadBlob, formatBytes, getExtensionForMime, isImageFile } from '../../lib/format';

const SIG_KB_PRESETS = [10, 20, 50, 100];

interface SignatureResizerToolProps {
  defaultTargetKB?: number;
}

export function SignatureResizerTool({ defaultTargetKB = 20 }: SignatureResizerToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [origDims, setOrigDims] = useState<{ w: number; h: number } | null>(null);

  const [autoTrim, setAutoTrim] = useState(true);
  const [cleanWhiteBg, setCleanWhiteBg] = useState(true);
  const [threshold, setThreshold] = useState(195);
  const [inkMode, setInkMode] = useState<'original' | 'dark' | 'blue' | 'black'>('black');
  const [cropTopPct, setCropTopPct] = useState(0);
  const [cropBottomPct, setCropBottomPct] = useState(0);
  const [cropLeftPct, setCropLeftPct] = useState(0);
  const [cropRightPct, setCropRightPct] = useState(0);

  const [width, setWidth] = useState(300);
  const [height, setHeight] = useState(100);
  const [keepAspect, setKeepAspect] = useState(true);
  const [targetKB, setTargetKB] = useState(String(defaultTargetKB));
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');

  const [result, setResult] = useState<CompressionResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTargetKB(String(defaultTargetKB));
  }, [defaultTargetKB]);

  const handleSelectFile = async (selected: File) => {
    setError(null);
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    try {
      const loaded = await loadImageFile(selected);
      setFile(selected);
      setOriginalUrl(loaded.objectUrl);
      setOrigDims({ w: loaded.width, h: loaded.height });
      setCropTopPct(0);
      setCropBottomPct(0);
      setCropLeftPct(0);
      setCropRightPct(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read signature image.');
    }
  };

  const handleReset = () => {
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
    setFile(null);
    setOriginalUrl(null);
    setOrigDims(null);
    setError(null);
  };

  const runPreview = useCallback(async () => {
    if (!file) return;
    const parsedKB = targetKB.trim() ? parseFloat(targetKB) : null;
    if (parsedKB !== null && (!Number.isFinite(parsedKB) || parsedKB < 5 || parsedKB > 5000)) return;

    setProcessing(true);
    setError(null);
    try {
      const res = await processSignature(file, {
        autoTrim,
        trimPadding: 10,
        cropTopPct,
        cropBottomPct,
        cropLeftPct,
        cropRightPct,
        cleanWhiteBackground: cleanWhiteBg,
        threshold,
        inkMode,
        width: Math.max(40, Math.min(2000, width)),
        height: Math.max(20, Math.min(1200, height)),
        keepAspect,
        targetKB: parsedKB,
        outputMime,
      });
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.objectUrl);
        return res;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process signature.');
    } finally {
      setProcessing(false);
    }
  }, [
    file,
    autoTrim,
    cleanWhiteBg,
    threshold,
    inkMode,
    cropTopPct,
    cropBottomPct,
    cropLeftPct,
    cropRightPct,
    width,
    height,
    keepAspect,
    targetKB,
    outputMime,
  ]);

  // Live debounced re-processing whenever settings change
  useEffect(() => {
    if (!file) return;
    const timer = setTimeout(() => {
      runPreview();
    }, 180);
    return () => clearTimeout(timer);
  }, [file, runPreview]);

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (result) URL.revokeObjectURL(result.objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!file || !originalUrl) {
    return (
      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        label="Upload your signature image"
        hint="Works with phone photos or scans of ink signatures on white paper"
        validateFile={(f) => (isImageFile(f) ? null : `"${f.name}" is not a supported image format.`)}
        onFilesSelected={(files) => handleSelectFile(files[0])}
      />
    );
  }

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{file.name}</p>
          <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Original: {formatBytes(file.size)} · {origDims ? `${origDims.w}×${origDims.h} px` : ''}
          </p>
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

      {/* Live Preview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Original upload</span>
          <div className="bg-checkerboard flex h-44 items-center justify-center overflow-hidden rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <img src={originalUrl} alt="Original signature" className="max-h-full max-w-full object-contain" />
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Cleaned output preview</span>
            {result && (
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                {result.width}×{result.height} px · {formatBytes(result.compressedSize)}
              </span>
            )}
          </div>
          <div className="flex h-44 items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-white p-3 dark:border-slate-700">
            {result ? (
              <img src={result.objectUrl} alt="Processed signature" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-xs text-slate-400">{processing ? 'Processing...' : 'Waiting for preview'}</span>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 dark:border-slate-800 lg:grid-cols-12">
        {/* Background & Crop */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap gap-5">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={cleanWhiteBg}
                onChange={(e) => setCleanWhiteBg(e.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              <span>Pure white background</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={autoTrim}
                onChange={(e) => setAutoTrim(e.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              <span>Auto-trim empty margins</span>
            </label>
          </div>

          {cleanWhiteBg && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <label htmlFor="sig-thresh">Background threshold</label>
                  <span className="font-mono tabular-nums">{threshold}</span>
                </div>
                <input
                  id="sig-thresh"
                  type="range"
                  min={120}
                  max={245}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-blue-700"
                />
              </div>
              <div>
                <label htmlFor="sig-ink" className="block text-xs text-slate-600 dark:text-slate-400">
                  Ink tone
                </label>
                <select
                  id="sig-ink"
                  value={inkMode}
                  onChange={(e) => setInkMode(e.target.value as 'original' | 'dark' | 'blue' | 'black')}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="black">Crisp Black Ink</option>
                  <option value="blue">Classic Blue Ink</option>
                  <option value="dark">Enhanced Original</option>
                  <option value="original">Keep Original Color</option>
                </select>
              </div>
            </div>
          )}

          {/* Manual edge crop */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Manual edge crop (optional, removes desk edges or shadows)
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400">
              <label>
                Top ({cropTopPct}%)
                <input type="range" min={0} max={40} value={cropTopPct} onChange={(e) => setCropTopPct(Number(e.target.value))} className="mt-1 h-1.5 w-full accent-blue-700" />
              </label>
              <label>
                Bottom ({cropBottomPct}%)
                <input type="range" min={0} max={40} value={cropBottomPct} onChange={(e) => setCropBottomPct(Number(e.target.value))} className="mt-1 h-1.5 w-full accent-blue-700" />
              </label>
              <label>
                Left ({cropLeftPct}%)
                <input type="range" min={0} max={40} value={cropLeftPct} onChange={(e) => setCropLeftPct(Number(e.target.value))} className="mt-1 h-1.5 w-full accent-blue-700" />
              </label>
              <label>
                Right ({cropRightPct}%)
                <input type="range" min={0} max={40} value={cropRightPct} onChange={(e) => setCropRightPct(Number(e.target.value))} className="mt-1 h-1.5 w-full accent-blue-700" />
              </label>
            </div>
          </div>
        </div>

        {/* Dimensions & Target KB */}
        <div className="space-y-4 lg:col-span-6">
          <div>
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">Target Size Limit</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SIG_KB_PRESETS.map((kb) => (
                <button
                  key={kb}
                  type="button"
                  onClick={() => setTargetKB(String(kb))}
                  className={`rounded-md border px-3 py-1.5 font-mono text-xs font-medium tabular-nums ${
                    parseFloat(targetKB) === kb
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {kb} KB
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={5000}
                value={targetKB}
                onChange={(e) => setTargetKB(e.target.value)}
                aria-label="Custom target KB"
                placeholder="Custom"
                className="w-24 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sig-w" className="block text-xs text-slate-600 dark:text-slate-400">
                Width (px)
              </label>
              <input
                id="sig-w"
                type="number"
                min={40}
                max={2000}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value) || 140)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="sig-h" className="block text-xs text-slate-600 dark:text-slate-400">
                Height (px)
              </label>
              <input
                id="sig-h"
                type="number"
                min={20}
                max={1200}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value) || 60)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { label: '140×60', w: 140, h: 60 },
              { label: '200×80', w: 200, h: 80 },
              { label: '300×100', w: 300, h: 100 },
              { label: '400×150', w: 400, h: 150 },
            ].map((sz) => (
              <button
                key={sz.label}
                type="button"
                onClick={() => {
                  setWidth(sz.w);
                  setHeight(sz.h);
                }}
                className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono tabular-nums text-slate-700 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {sz.label} px
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={keepAspect}
                onChange={(e) => setKeepAspect(e.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              <span>Preserve proportion (pad with white)</span>
            </label>
            <select
              value={outputMime}
              onChange={(e) => setOutputMime(e.target.value as OutputImageMime)}
              aria-label="Output format"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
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
                  ? `Verified: ${formatBytes(result.compressedSize)} · ${result.width}×${result.height} px`
                  : `Target exceeded: ${formatBytes(result.compressedSize)}`}
              </p>
              {result.warning && <p className="mt-0.5 text-xs opacity-90">{result.warning}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              downloadBlob(
                result.blob,
                buildOutputFilename(file.name, `signature-${result.width}x${result.height}`, getExtensionForMime(result.mimeType))
              )
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Signature</span>
          </button>
        </div>
      )}
    </div>
  );
}
