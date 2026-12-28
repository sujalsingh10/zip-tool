import { useState, useMemo } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { CATEGORY_INFO, TOOLS, ToolCategory } from '../data/tools';
import { useSeoMeta } from '../lib/router';

interface DirectoryPageProps {
  mode: 'all' | 'image' | 'pdf';
  onNavigate: (path: string) => void;
}

export function DirectoryPage({ mode, onNavigate }: DirectoryPageProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ToolCategory>(
    mode === 'pdf' ? 'pdf' : mode === 'image' ? 'image' : 'all'
  );

  const meta =
    mode === 'image'
      ? {
          title: 'Image Tools – Compress, Resize, Passport & Signature | FileSizeTools',
          description:
            'Explore free browser-based image tools to compress images to exact KB, resize pixels, batch compress to ZIP, prepare signatures, and crop passport photos.',
          h1: 'Image Tools',
          intro: 'Compress, resize, crop, and prepare JPG, PNG, and WebP images for online forms, exams, and websites.',
          canonicalPath: '/image-tools',
        }
      : mode === 'pdf'
      ? {
          title: 'PDF Tools – Compress, Convert, Merge, Split & Resize | FileSizeTools',
          description:
            'Compress PDF files to 100KB, 200KB, or 500KB, convert JPG/PNG to PDF, merge, split, rotate, and resize PDF pages directly in your browser.',
          h1: 'PDF Tools',
          intro: 'Everything you need to prepare, shrink, merge, split, rotate, and standardize PDF documents privately.',
          canonicalPath: '/pdf-tools',
        }
      : {
          title: 'All File Size Tools – Image, Signature, Passport & PDF | FileSizeTools',
          description:
            'Browse all free FileSizeTools utilities for exact KB image compression, resizing, signature cleanup, passport photos, PDF compression, and batch processing.',
          h1: 'All Tools',
          intro: 'Every free browser-based utility in one place. Search or filter by category to jump straight to the right tool.',
          canonicalPath: '/tools',
        };

  useSeoMeta(meta);

  const effectiveFilter = mode === 'all' ? categoryFilter : mode === 'pdf' ? 'pdf' : categoryFilter === 'all' ? 'all' : categoryFilter;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((t) => {
      if (mode === 'pdf' && t.category !== 'pdf') return false;
      if (mode === 'image' && t.category === 'pdf') return false;
      if (mode === 'all' && effectiveFilter !== 'all' && t.category !== effectiveFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q) ||
        t.formatNote.toLowerCase().includes(q)
      );
    });
  }, [mode, effectiveFilter, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
          {meta.h1}
        </h1>
        <p className="mt-2.5 text-base text-slate-600 dark:text-slate-400">{meta.intro}</p>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools..."
            aria-label="Filter tools"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        {mode === 'all' && (
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['all', 'image', 'pdf', 'photo', 'signature'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {cat === 'all' ? 'All' : CATEGORY_INFO[cat].label}
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No tools found matching &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <a
              key={tool.path}
              href={tool.path}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(tool.path);
              }}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
            >
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {CATEGORY_INFO[tool.category].label} · {tool.formatNote}
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                  {tool.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {tool.shortDescription}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                Open tool
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
