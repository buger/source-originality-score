// Formatting helpers — keep these pure, no side effects.

export function formatLagHours(hours: number): string {
  if (!Number.isFinite(hours)) return "—";
  if (hours < 0) return `-${formatLagHours(-hours)}`;
  if (hours < 1 / 60) {
    return `${Math.round(hours * 3600)}s`;
  }
  if (hours < 1) {
    return `${Math.round(hours * 60)}m`;
  }
  if (hours < 24) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }
  const days = Math.floor(hours / 24);
  const remH = Math.round(hours - days * 24);
  if (remH === 0) return `${days}d`;
  return `${days}d ${remH}h`;
}

export function formatLagSigned(hours: number): string {
  if (!Number.isFinite(hours)) return "—";
  if (hours <= 0) return "first";
  return `+${formatLagHours(hours)}`;
}

export function formatPercent(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US");
}

export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function formatRelative(iso: string, now = new Date()): string {
  try {
    const d = new Date(iso);
    const diffMs = now.getTime() - d.getTime();
    const diffH = diffMs / 3_600_000;
    if (diffH < 1) return `${Math.round(diffH * 60)}m ago`;
    if (diffH < 24) return `${Math.round(diffH)}h ago`;
    const diffD = diffH / 24;
    if (diffD < 30) return `${Math.round(diffD)}d ago`;
    const diffMo = diffD / 30;
    if (diffMo < 12) return `${Math.round(diffMo)}mo ago`;
    return `${Math.round(diffMo / 12)}y ago`;
  } catch {
    return iso;
  }
}

export function verdictForSource(s: {
  scoops: number;
  echoes: number;
  posts_in_topics: number;
  median_lag_hours: number;
  weighted_originality: number;
}): { headline: string; tone: "good" | "mixed" | "bad" | "neutral" } {
  if (s.posts_in_topics < 5) {
    return { headline: "Not enough data — fewer than 5 multi-source topics covered.", tone: "neutral" };
  }
  const scoopRate = s.scoops / Math.max(1, s.scoops + s.echoes);
  if (scoopRate >= 0.4) {
    return {
      headline: `Original voice — scoops ${Math.round(scoopRate * 100)}% of the time.`,
      tone: "good",
    };
  }
  if (s.median_lag_hours <= 1.5 && scoopRate < 0.2) {
    return {
      headline: `Fast follower — quick to echo (median ${s.median_lag_hours.toFixed(1)}h).`,
      tone: "mixed",
    };
  }
  if (scoopRate < 0.15) {
    return {
      headline: `Mostly echoes — typical ${s.median_lag_hours.toFixed(1)}h delay behind the scooper.`,
      tone: "bad",
    };
  }
  return {
    headline: `Mixed bag — ${Math.round(scoopRate * 100)}% scoops, median ${s.median_lag_hours.toFixed(1)}h echo lag.`,
    tone: "mixed",
  };
}
