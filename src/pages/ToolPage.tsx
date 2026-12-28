import { ChevronRight } from 'lucide-react';
import { CATEGORY_INFO, ToolDefinition } from '../data/tools';
import { SeoSection } from '../components/SeoSection';
import { useSeoMeta } from '../lib/router';
import { ImageCompressorTool } from '../components/tools/ImageCompressorTool';
import { ImageResizerTool } from '../components/tools/ImageResizerTool';
import { PassportPhotoTool } from '../components/tools/PassportPhotoTool';
import { SignatureResizerTool } from '../components/tools/SignatureResizerTool';
import { PdfCompressorTool } from '../components/tools/PdfCompressorTool';
import { ImageToPdfTool } from '../components/tools/ImageToPdfTool';
import { MergePdfTool } from '../components/tools/MergePdfTool';
import { SplitPdfTool } from '../components/tools/SplitPdfTool';
import { RotatePdfTool } from '../components/tools/RotatePdfTool';
import { ResizePdfTool } from '../components/tools/ResizePdfTool';
import { BatchImageTool } from '../components/tools/BatchImageTool';

interface ToolPageProps {
  tool: ToolDefinition;
  onNavigate: (path: string) => void;
  pendingFile?: File | null;
  pendingFiles?: File[] | null;
  onConsumePending: () => void;
}

export function ToolPage({ tool, onNavigate, pendingFile, pendingFiles, onConsumePending }: ToolPageProps) {
  const catInfo = CATEGORY_INFO[tool.category];

  useSeoMeta({
    title: tool.seoTitle,
    description: tool.metaDescription,
    canonicalPath: tool.path,
    isTool: true,
    toolName: tool.name,
    faqs: tool.faqs,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: catInfo.label, path: catInfo.hubPath },
      { name: tool.name, path: tool.path },
    ],
  });

  const renderTool = () => {
    switch (tool.component) {
      case 'image-compressor':
        return (
          <ImageCompressorTool
            defaultTargetKB={tool.defaultTargetKB}
            strictExact={tool.strictExact}
            initialFile={pendingFile}
            onConsumeInitialFile={onConsumePending}
          />
        );
      case 'image-resizer':
        return <ImageResizerTool />;
      case 'passport-photo':
        return <PassportPhotoTool />;
      case 'signature-resizer':
        return <SignatureResizerTool defaultTargetKB={tool.defaultTargetKB} />;
      case 'pdf-compressor':
        return (
          <PdfCompressorTool
            defaultTargetKB={tool.defaultTargetKB}
            initialFile={pendingFile}
            onConsumeInitialFile={onConsumePending}
          />
        );
      case 'jpg-to-pdf':
        return <ImageToPdfTool mode="jpg" />;
      case 'png-to-pdf':
        return <ImageToPdfTool mode="png" />;
      case 'merge-pdf':
        return (
          <MergePdfTool
            initialFiles={pendingFiles}
            onConsumeInitialFiles={onConsumePending}
          />
        );
      case 'split-pdf':
        return <SplitPdfTool />;
      case 'rotate-pdf':
        return <RotatePdfTool />;
      case 'resize-pdf':
        return <ResizePdfTool />;
      case 'batch-compress':
        return (
          <BatchImageTool
            initialFiles={pendingFiles}
            onConsumeInitialFiles={onConsumePending}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="hover:text-blue-700 dark:hover:text-blue-400"
        >
          Home
        </a>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <a
          href={catInfo.hubPath}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(catInfo.hubPath);
          }}
          className="hover:text-blue-700 dark:hover:text-blue-400"
        >
          {catInfo.label}
        </a>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="text-slate-700 dark:text-slate-300">{tool.name}</span>
      </nav>

      {/* One clear H1 + concise intro */}
      <div className="mb-7 max-w-3xl">
        <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
          {tool.h1}
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {tool.intro}
        </p>
        <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
          {tool.formatNote} · Browser-local processing · Free to use
        </p>
      </div>

      {/* Actual working tool near top of page */}
      {renderTool()}

      {/* Unique SEO instructions, specs, FAQs, internal links & reserved ad space */}
      <SeoSection tool={tool} onNavigate={onNavigate} />
    </div>
  );
}
