interface AdSlotProps {
  slot: 'tool-below' | 'home-mid' | 'sidebar';
  className?: string;
}

/**
 * Reserved advertisement placement container.
 * Renders a quiet, non-intrusive placeholder slot with no fake advertisements.
 */
export function AdSlot({ slot, className = '' }: AdSlotProps) {
  const dimensions =
    slot === 'sidebar'
      ? 'min-h-[180px]'
      : 'min-h-[72px]';

  return (
    <aside
      aria-label="Reserved advertisement space"
      data-ad-slot={slot}
      className={`flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500 ${dimensions} ${className}`}
    >
      <span>Advertisement space reserved</span>
    </aside>
  );
}
