import { useState } from 'react';
import { ChevronDown, ArrowRight } from 'lucide-react';
import { ToolDefinition, getRelatedTools } from '../data/tools';
import { AdSlot } from './AdSlot';

interface SeoSectionProps {
  tool: ToolDefinition;
  onNavigate: (path: string) => void;
}

export function SeoSection({ tool, onNavigate }: SeoSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const related = getRelatedTools(tool.relatedPaths);

  return (
    <div className="mt-14 space-y-12 border-t border-slate-200 pt-12 dark:border-slate-800">
      <AdSlot slot="tool-below" />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            How to use {tool.name}
          </h2>
          <ol className="mt-5 space-y-3.5">
            {tool.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {tool.specRows && tool.specRows.length > 0 && (
          <section className="lg:col-span-5">
            <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Quick Reference Specs
            </h2>
            <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {tool.specRows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="px-4 py-3 font-medium text-slate-600 dark:text-slate-400">
                        {row.label}
                      </th>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 sm:text-sm">
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {tool.faqs.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Frequently Asked Questions
          </h2>
          <div className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {tool.faqs.map((faq, idx) => {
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
      )}

      {related.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Related Tools
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((rel) => (
              <a
                key={rel.path}
                href={rel.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(rel.path);
                }}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{rel.formatNote}</div>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                    {rel.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {rel.shortDescription}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                  Open tool
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
