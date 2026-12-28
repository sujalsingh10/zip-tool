import { useState, useEffect, useRef, useCallback } from 'react';
import { Download, Trash2, CheckCircle2, AlertTriangle, RotateCcw, XCircle } from 'lucide-react';
import { FileDropzone } from '../FileDropzone';
import {
  exportPassportPhoto,
  LoadedImage,
  loadImageFile,
  OutputImageMime,
  renderPassportCanvas,
  CompressionResult,
} from '../../lib/imageProcessor';
import { buildOutputFilename, downloadBlob, formatBytes, getExtensionForMime, isImageFile } from '../../lib/format';

interface PassportPreset {
  id: string;
  label: string;
  detail: string;
  width: number;
  height: number;
}

const PRESETS: PassportPreset[] = [
  { id: 'us', label: 'US Passport (2×2 in)', detail: '600×600 px @ 300 DPI', width: 600, height: 600 },
  { id: 'uk-eu', label: 'UK / EU / Schengen (35×45 mm)', detail: '413×531 px @ 300 DPI', width: 413, height: 531 },
  { id: 'india', label: 'India Passport (35×45 mm)', detail: '413×531 px @ 300 DPI', width: 413, height: 531 },
  { id: 'canada', label: 'Canada Visa (35×45 mm)', detail: '413×531 px @ 300 DPI', width: 413, height: 531 },
  { id: 'custom', label: 'Custom Dimensions', detail: 'Enter px below', width: 400, height: 500 },
];

const BG_COLORS = [
  { label: 'White', hex: '#FFFFFF' },
  { label: 'Off-White', hex: '#F3F4F6' },
  { label: 'Light Blue', hex: '#DBEAFE' },
  { label: 'Sky Blue', hex: '#BAE6FD' },
  { label: 'Light Gray', hex: '#E5E7EB' },
];

export function PassportPhotoTool() {
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [presetId, setPresetId] = useState('us');
  const [outW, setOutW] = useState(600);
  const [outH, setOutH] = useState(600);
  const [zoom, setZoom] = useState(1.0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [showGuides, setShowGuides] = useState(true);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [replaceBg, setReplaceBg] = useState(false);
  const [bgTolerance, setBgTolerance] = useState(32);
  const [targetKB, setTargetKB] = useState('50');
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectFile = async (file: File) => {
    setError(null);
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
    if (loaded) URL.revokeObjectURL(loaded.objectUrl);
    try {
      const img = await loadImageFile(file);
      setLoaded(img);
      setZoom(1.0);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleResetAll = () => {
    if (loaded) URL.revokeObjectURL(loaded.objectUrl);
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
    setLoaded(null);
    setError(null);
  };

  const applyPreset = (id: string) => {
    setPresetId(id);
    const p = PRESETS.find((item) => item.id === id);
    if (p && p.id !== 'custom') {
      setOutW(p.width);
      setOutH(p.height);
    }
  };

  // Re-render live preview canvas whenever framing or background changes
  const renderPreview = useCallback(async () => {
    if (!loaded || !previewCanvasRef.current) return;
    const w = Math.max(60, Math.min(2400, outW));
    const h = Math.max(60, Math.min(2400, outH));
    // Preview scaled smoothly while matching exact aspect ratio
    const maxPreviewSide = 440;
    const ratio = Math.min(1, maxPreviewSide / Math.max(w, h));
    const pvW = Math.round(w * ratio);
    const pvH = Math.round(h * ratio);

    const offscreen = await renderPassportCanvas(loaded, {
      outputWidth: pvW,
      outputHeight: pvH,
      zoom,
      offsetX,
      offsetY,
      backgroundColor: bgColor,
      replaceBackground: replaceBg,
      bgTolerance,
      targetKB: null,
      outputMime,
    });

    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    canvas.width = pvW;
    canvas.height = pvH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(offscreen, 0, 0);

    if (showGuides) {
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      // Center vertical line
      ctx.beginPath();
      ctx.moveTo(pvW / 2, 0);
      ctx.lineTo(pvW / 2, pvH);
      ctx.stroke();
      // Face oval guide
      ctx.beginPath();
      ctx.ellipse(pvW / 2, pvH * 0.44, pvW * 0.28, pvH * 0.31, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Eye line guide
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.72)';
      ctx.beginPath();
      ctx.moveTo(pvW * 0.14, pvH * 0.40);
      ctx.lineTo(pvW * 0.86, pvH * 0.40);
      ctx.stroke();
      ctx.restore();
    }
  }, [loaded, outW, outH, zoom, offsetX, offsetY, bgColor, replaceBg, bgTolerance, showGuides, outputMime]);

  useEffect(() => {
    renderPreview();
  }, [renderPreview]);

  useEffect(() => {
    return () => {
      if (loaded) URL.revokeObjectURL(loaded.objectUrl);
      if (result) URL.revokeObjectURL(result.objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current?.active || !previewCanvasRef.current) return;
    const rect = previewCanvasRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragStateRef.current.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - dragStateRef.current.startY) / Math.max(1, rect.height);
    setOffsetX(Math.max(-1, Math.min(1, dragStateRef.current.origX + dx)));
    setOffsetY(Math.max(-1, Math.min(1, dragStateRef.current.origY + dy)));
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const handleExport = async () => {
    if (!loaded) return;
    setError(null);
    const parsedKB = targetKB.trim() ? parseFloat(targetKB) : null;
    if (parsedKB !== null && (!Number.isFinite(parsedKB) || parsedKB < 5 || parsedKB > 10000)) {
      setError('Enter a valid optional target size between 5 and 10,000 KB, or leave blank.');
      return;
    }

    setExporting(true);
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });

    try {
      const res = await exportPassportPhoto(loaded.file, {
        outputWidth: Math.max(60, Math.min(2400, outW)),
        outputHeight: Math.max(60, Math.min(2400, outH)),
        zoom,
        offsetX,
        offsetY,
        backgroundColor: bgColor,
        replaceBackground: replaceBg,
        bgTolerance,
        targetKB: parsedKB,
        outputMime,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  if (!loaded) {
    return (
      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        label="Upload your portrait photo"
        hint="Use a well-lit front-facing photo against a plain light wall"
        validateFile={(f) => (isImageFile(f) ? null : `"${f.name}" is not a supported image format.`)}
        onFilesSelected={(files) => handleSelectFile(files[0])}
      />
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{loaded.file.name}</p>
          <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Source: {loaded.width}×{loaded.height} px · {formatBytes(loaded.file.size)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove / Replace</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Preview column */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="bg-checkerboard flex w-full items-center justify-center rounded-xl border border-slate-200 p-6 dark:border-slate-800">
            <canvas
              ref={previewCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="max-h-[380px] max-w-full cursor-move rounded border border-slate-300 shadow-xs touch-none dark:border-slate-700"
              aria-label="Passport photo interactive preview. Drag to reposition face."
            />
          </div>
          <p className="mt-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
            Drag directly on the preview to center your face inside the oval guide. Guides are not included in downloads.
          </p>

          <div className="mt-4 flex w-full max-w-sm items-center justify-between gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showGuides}
                onChange={(e) => setShowGuides(e.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              <span>Show alignment guide</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffsetX(0);
                setOffsetY(0);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset framing</span>
            </button>
          </div>
        </div>

        {/* Controls column */}
        <div className="space-y-5 lg:col-span-6">
          <div>
            <label htmlFor="pp-preset" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Photo Dimension Preset
            </label>
            <select
              id="pp-preset"
              value={presetId}
              onChange={(e) => applyPreset(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {p.detail}
                </option>
              ))}
            </select>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pp-w" className="block text-xs text-slate-600 dark:text-slate-400">
                  Width (px)
                </label>
                <input
                  id="pp-w"
                  type="number"
                  min={60}
                  max={2400}
                  value={outW}
                  onChange={(e) => {
                    setPresetId('custom');
                    setOutW(Number(e.target.value) || 60);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="pp-h" className="block text-xs text-slate-600 dark:text-slate-400">
                  Height (px)
                </label>
                <input
                  id="pp-h"
                  type="number"
                  min={60}
                  max={2400}
                  value={outH}
                  onChange={(e) => {
                    setPresetId('custom');
                    setOutH(Number(e.target.value) || 60);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
              <label htmlFor="pp-zoom">Zoom</label>
              <span className="font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
            </div>
            <input
              id="pp-zoom"
              type="range"
              min={0.7}
              max={3.0}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="mt-1 h-2 w-full cursor-pointer accent-blue-700"
            />
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={replaceBg}
                onChange={(e) => setReplaceBg(e.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              <span>Replace plain outer background color</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {BG_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setBgColor(c.hex)}
                  aria-label={`Background color ${c.label}`}
                  className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
                    bgColor.toUpperCase() === c.hex
                      ? 'border-blue-600 bg-blue-50 font-semibold text-blue-800 dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-sm border border-slate-300"
                    style={{ backgroundColor: c.hex }}
                    aria-hidden="true"
                  />
                  <span>{c.label}</span>
                </button>
              ))}
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                aria-label="Custom background color"
                className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-transparent p-0.5 dark:border-slate-700"
              />
            </div>

            {replaceBg && (
              <div>
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <label htmlFor="pp-tol">Background match tolerance</label>
                  <span className="font-mono tabular-nums">{bgTolerance}</span>
                </div>
                <input
                  id="pp-tol"
                  type="range"
                  min={8}
                  max={90}
                  value={bgTolerance}
                  onChange={(e) => setBgTolerance(Number(e.target.value))}
                  className="mt-1 h-1.5 w-full cursor-pointer accent-blue-700"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Best results require a uniform, well-lit wall behind your head.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div>
              <label htmlFor="pp-kb" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Max File Size (optional KB)
              </label>
              <input
                id="pp-kb"
                type="number"
                min={5}
                max={10000}
                placeholder="e.g. 50"
                value={targetKB}
                onChange={(e) => setTargetKB(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="pp-fmt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Output Format
              </label>
              <select
                id="pp-fmt"
                value={outputMime}
                onChange={(e) => setOutputMime(e.target.value as OutputImageMime)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="image/jpeg">JPG</option>
                <option value="image/png">PNG</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{exporting ? 'Generating Passport Photo...' : 'Generate Passport Photo'}</span>
          </button>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {result && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <img
              src={result.objectUrl}
              alt="Final passport photo"
              className="h-20 w-auto rounded border border-slate-300 bg-white object-contain dark:border-slate-700"
            />
            <div className="text-sm">
              <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                {result.meetsTarget ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                )}
                <span>{result.meetsTarget ? 'Passport photo verified & ready' : 'Size target exceeded'}</span>
              </p>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                {result.width}×{result.height} px · {formatBytes(result.compressedSize)}
              </p>
              {result.warning && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">{result.warning}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              downloadBlob(
                result.blob,
                buildOutputFilename(loaded.file.name, `passport-${result.width}x${result.height}`, getExtensionForMime(result.mimeType))
              )
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Photo</span>
          </button>
        </div>
      )}

      {/* Practical photo requirements note */}
      <div className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <strong className="text-slate-800 dark:text-slate-200">Photo checklist:</strong> Face the camera straight with even lighting and no harsh shadows, keep both ears visible, avoid hats or tinted glasses, and leave space above the crown of your head. Always verify exact rules on the official government or exam portal.
      </div>
    </div>
  );
}
