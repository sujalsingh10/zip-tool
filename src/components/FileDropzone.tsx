import { useRef, useState } from 'react';
import { Upload, AlertCircle, ShieldCheck } from 'lucide-react';

interface FileDropzoneProps {
  accept: string;
  multiple?: boolean;
  label: string;
  hint: string;
  maxSizeMB?: number;
  onFilesSelected: (files: File[]) => void;
  validateFile?: (file: File) => string | null;
  compact?: boolean;
}

export function FileDropzone({
  accept,
  multiple = false,
  label,
  hint,
  maxSizeMB = 50,
  onFilesSelected,
  validateFile,
  compact = false,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const incoming = Array.from(fileList);
    const valid: File[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (file.size === 0) {
        errors.push(`"${file.name}" appears to be empty.`);
        continue;
      }
      if (file.size > maxSizeMB * 1024 * 1024) {
        errors.push(`"${file.name}" exceeds the ${maxSizeMB} MB browser limit.`);
        continue;
      }
      if (validateFile) {
        const msg = validateFile(file);
        if (msg) {
          errors.push(msg);
          continue;
        }
      }
      valid.push(file);
    }

    if (errors.length > 0) {
      setError(errors[0]);
    }
    if (valid.length > 0) {
      onFilesSelected(multiple ? valid : [valid[0]]);
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={0}
        aria-label={label}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors ${
          compact ? 'px-6 py-8' : 'px-6 py-12 sm:py-14'
        } ${
          isDragging
            ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
            : 'border-slate-300 bg-white hover:border-blue-500 hover:bg-slate-50/80 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500 dark:hover:bg-slate-800/70'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => handleFiles(e.target.files)}
          className="sr-only"
          tabIndex={-1}
        />

        <div
          className={`mb-4 flex h-12 w-12 items-center justify-center rounded-lg border transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-600 text-white'
              : 'border-slate-200 bg-slate-50 text-blue-700 group-hover:border-blue-200 group-hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400'
          }`}
        >
          <Upload className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 sm:text-lg">
          {label}
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {hint}
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors group-hover:bg-blue-800 dark:bg-blue-600 dark:group-hover:bg-blue-500">
          <span>Choose {multiple ? 'files' : 'file'}</span>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>Processed locally in your browser · No files uploaded</span>
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
