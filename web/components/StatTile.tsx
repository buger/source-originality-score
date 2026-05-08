interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
}

export function StatTile({ label, value, hint }: StatTileProps) {
  return (
    <div className="group rounded-lg border border-line bg-bg-elevated px-5 py-4 transition-colors duration-150 hover:border-accent/40">
      <div className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
        {label}
      </div>
      <div className="mt-1.5 font-mono text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
        {value}
      </div>
      {hint ? (
        <div className="mt-1 text-xs text-ink-muted leading-snug">{hint}</div>
      ) : null}
    </div>
  );
}
