import { useState, useMemo } from 'react';
import {
  Search,
  ArrowRight,
  ChevronDown,
  Image as ImageIcon,
  FileText,
  UserSquare2,
  PenTool,
} from 'lucide-react';
import {
  CATEGORY_INFO,
  HOMEPAGE_FAQS,
  TOOLS,
  ToolCategory,
  getToolsByCategory,
} from '../data/tools';
import { FileDropzone } from '../components/FileDropzone';
import { AdSlot } from '../components/AdSlot';
import { isImageFile, isPdfFile } from '../lib/format';
import { useSeoMeta } from '../lib/router';

interface HomePageProps {
  onNavigate: (path: string) => void;
  onQuickDropFiles: (files: File[]) => void;
}

const CATEGORY_ICON: Record<ToolCategory, typeof ImageIcon> = {
  image: ImageIcon,
  pdf: FileText,
  photo: UserSquare2,
  signature: PenTool,
};

export function HomePage({ onNavigate, onQuickDropFiles }: HomePageProps) {
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useSeoMeta({
    title: 'FileSizeTools – Resize & Compress Images, Signatures & PDFs',
    description:
      'Resize and compress images, passport photos, signatures, and PDF documents to exact KB limits directly in your browser. Free, fast, and private.',
    canonicalPath: '/',
    faqs: HOMEPAGE_FAQS,
  });

  const popularTools = useMemo(() => TOOLS.filter((t) => t.popular), []);

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q) ||
        t.formatNote.toLowerCase().includes(q) ||
        t.slug.includes(q)
    );
  }, [query]);

  const categoriesOrder: ToolCategory[] = ['image', 'pdf', 'photo', 'signature'];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6 pt-12 sm:px-6 sm:pt-16 lg:px-8">
      {/* Hero section */}
      <section className="mx-auto max-w-3xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 dark:text-slate-100 sm:text-5xl">
          Resize &amp; Compress Files to the Exact Size You Need.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
          Compress images to exact KB targets, clean up scanned signatures, frame passport photos, and reduce PDF file sizes directly in your browser.
        </p>

        {/* Live Tool Search */}
        <div className="relative mx-auto mt-8 max-w-xl text-left">
          <label htmlFor="home-tool-search" className="sr-only">
            Search file size tools
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="home-tool-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools (e.g. 20kb, signature, passport, merge pdf)..."
            className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />

          {query.trim() && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900">
              {searchMatches.length === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-slate-500">
                  No tools matched &ldquo;{query}&rdquo;. Try searching &ldquo;20kb&rdquo;, &ldquo;signature&rdquo;, or &ldquo;pdf&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {searchMatches.map((tool) => (
                    <li key={tool.path}>
                      <a
                        href={tool.path}
                        onClick={(e) => {
                          e.preventDefault();
                          setQuery('');
                          onNavigate(tool.path);
                        }}
                        className="flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {tool.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {tool.shortDescription}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Quick-jump direct preset links */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="text-slate-400">Quick links:</span>
          {[
            { label: '20KB Image', path: '/compress-image-to-20kb' },
            { label: '50KB Image', path: '/compress-image-to-50kb' },
            { label: 'Signature to 20KB', path: '/resize-signature-to-20kb' },
            { label: 'PDF to 100KB', path: '/compress-pdf-to-100kb' },
            { label: 'Passport Photo', path: '/passport-photo-resizer' },
          ].map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(link.path);
              }}
              className="font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              {link.label}
            </a>
          ))}
        </div>
      </section>

      {/* Universal Drag & Drop Upload Area */}
      <section className="mx-auto mt-10 max-w-3xl">
        <FileDropzone
          accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
          multiple
          label="Drop an image or PDF to start immediately"
          hint="Single image opens Compressor · Multiple images open Batch Compress · PDF opens PDF Compressor"
          validateFile={(f) =>
            isImageFile(f) || isPdfFile(f)
              ? null
              : `"${f.name}" is not supported. Drop JPG, PNG, WebP, or PDF files.`
          }
          onFilesSelected={onQuickDropFiles}
        />
      </section>

      {/* Popular Tools */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              Popular Tools
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Most-used exact file-size utilities for exams, applications, and daily uploads.
            </p>
          </div>
          <a
            href="/tools"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/tools');
            }}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline dark:text-blue-400"
          >
            <span>View all {TOOLS.length} tools</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularTools.map((tool) => {
            const Icon = CATEGORY_ICON[tool.category];
            return (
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
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{CATEGORY_INFO[tool.category].label}</span>
                    <Icon className="h-4 w-4 text-slate-400 transition-colors group-hover:text-blue-700 dark:group-hover:text-blue-400" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {tool.shortDescription}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400">{tool.formatNote}</span>
                  <ArrowRight className="h-4 w-4 text-blue-700 transition-transform group-hover:translate-x-0.5 dark:text-blue-400" aria-hidden="true" />
                </div>
              </a>
            );
          })}
        </div>
      </section>

      <div className="mt-14">
        <AdSlot slot="home-mid" />
      </div>

      {/* Separate Category Sections */}
      <div className="mt-16 space-y-14">
        {categoriesOrder.map((catId) => {
          const info = CATEGORY_INFO[catId];
          const list = getToolsByCategory(catId);
          return (
            <section key={catId} className="border-t border-slate-200 pt-10 dark:border-slate-800">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    {info.label}
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                    {info.description}
                  </p>
                </div>
                <a
                  href={info.hubPath}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(info.hubPath);
                  }}
                  className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline dark:text-blue-400"
                >
                  <span>Explore {info.label}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((tool) => (
                  <a
                    key={tool.path}
                    href={tool.path}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(tool.path);
                    }}
                    className="group flex items-start justify-between gap-3 border-b border-slate-200 pb-4 transition-colors hover:border-blue-500 dark:border-slate-800 dark:hover:border-blue-500"
                  >
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                        {tool.name}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {tool.shortDescription}
                      </p>
                      <p className="mt-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {tool.formatNote}
                      </p>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700 dark:group-hover:text-blue-400" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* How It Works */}
      <section className="mt-20 border-t border-slate-200 pt-14 dark:border-slate-800">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          How FileSizeTools Works
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <p className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">01.</p>
            <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Select your file locally
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Drop any JPG, PNG, WebP, or PDF file. Your file stays inside your browser tab memory and is never sent to external storage servers.
            </p>
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">02.</p>
            <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Set exact KB or dimension rules
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Choose a preset like 20KB, 50KB, or 100KB—or enter custom pixel sizes and paper dimensions. Binary search tunes encoding quality automatically.
            </p>
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">03.</p>
            <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Verify byte size &amp; download
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Every output file is measured in real bytes before you download. If a limit cannot be met cleanly, we tell you honestly with the smallest verified size.
            </p>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="mt-20 border-t border-slate-200 pt-14 dark:border-slate-800">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {HOMEPAGE_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/60 sm:text-base"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
