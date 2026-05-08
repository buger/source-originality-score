interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
}

export function StatTile({ label, value, hint }: StatTileProps) {
  return (
    <div className="rounded-lg border border-line bg-bg-elevated px-5 py-4">
      <div className="text-xs uppercase tracking-wider text-ink-subtle">{label}</div>
      <div className="mt-1 font-mono text-3xl font-semibold text-ink">{value}</div>
      {hint ? <div className="mt-1 text-xs text-ink-muted">{hint}</div> : null}
    </div>
  );
}
