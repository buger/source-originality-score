import type { TopicPost } from "@/lib/originality-types";
import { formatLagHours } from "@/lib/formatting";

interface TopicTimelineProps {
  posts: TopicPost[]; // assumed sorted by lag_hours / position asc
  spreadHours: number;
}

// Custom horizontal SVG timeline.
// X axis = time since the scoop. The scooper sits at x=0 (gold star + name).
// Each echo is a circle whose color shades from light to dark by recency.
export function TopicTimeline({ posts, spreadHours }: TopicTimelineProps) {
  const PAD_LEFT = 70;
  const PAD_RIGHT = 30;
  const PAD_TOP = 20;
  const PAD_BOTTOM = 60;
  const VIEW_W = 900;
  const HEIGHT = 200;

  // Domain. Pad max with a hair so the last point isn't on the right edge.
  const maxLag = Math.max(spreadHours, 0.5) * 1.05;

  const xFor = (lag: number) => {
    const innerW = VIEW_W - PAD_LEFT - PAD_RIGHT;
    return PAD_LEFT + (lag / maxLag) * innerW;
  };

  // Build tick marks at sensible intervals.
  const ticks: { lag: number; label: string }[] = [];
  if (maxLag <= 6) {
    for (let h = 0; h <= maxLag; h += 1) ticks.push({ lag: h, label: `${h}h` });
  } else if (maxLag <= 24) {
    for (let h = 0; h <= maxLag; h += 4) ticks.push({ lag: h, label: `${h}h` });
  } else if (maxLag <= 72) {
    for (let h = 0; h <= maxLag; h += 12) ticks.push({ lag: h, label: `${h}h` });
  } else {
    const step = Math.max(24, Math.round(maxLag / 6 / 24) * 24);
    for (let h = 0; h <= maxLag; h += step) ticks.push({ lag: h, label: `${Math.round(h / 24)}d` });
  }

  // Stagger labels above/below to avoid overlap.
  const labelAbove = (i: number) => i % 2 === 0;

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${VIEW_W} ${HEIGHT}`}
        role="img"
        aria-label="Topic timeline"
        className="w-full min-w-[640px]"
      >
        {/* Axis line */}
        <line
          x1={PAD_LEFT - 8}
          x2={VIEW_W - PAD_RIGHT}
          y1={HEIGHT - PAD_BOTTOM}
          y2={HEIGHT - PAD_BOTTOM}
          stroke="#262b36"
          strokeWidth={1}
        />
        {/* Ticks */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={xFor(t.lag)}
              x2={xFor(t.lag)}
              y1={HEIGHT - PAD_BOTTOM}
              y2={HEIGHT - PAD_BOTTOM + 4}
              stroke="#3a4150"
            />
            <text
              x={xFor(t.lag)}
              y={HEIGHT - PAD_BOTTOM + 16}
              textAnchor="middle"
              className="fill-ink-subtle"
              fontSize={10}
              fontFamily="ui-monospace, monospace"
            >
              {t.label}
            </text>
          </g>
        ))}

        {/* Scoop label */}
        <text
          x={PAD_LEFT - 14}
          y={HEIGHT - PAD_BOTTOM + 4}
          textAnchor="end"
          className="fill-ink-subtle"
          fontSize={10}
          fontFamily="ui-monospace, monospace"
        >
          scoop
        </text>

        {/* Posts */}
        {posts.map((p, i) => {
          const isScoop = p.position === 0;
          const cx = xFor(p.lag_hours);
          const cy = HEIGHT - PAD_BOTTOM;
          // Echo color: shade from light to dark based on position rank.
          const echoShades = ["#ff7aa8", "#ff5a8d", "#ff3d77", "#e92962", "#c61b4e", "#a8174a"];
          const fill = isScoop ? "#f5c451" : echoShades[Math.min(p.position - 1, echoShades.length - 1)];
          const r = isScoop ? 9 : 6;

          // Label position
          const above = labelAbove(i);
          const labelY = above ? cy - 16 : cy + 24;
          const labelHandleY = above ? cy - 28 : cy + 36;

          return (
            <g key={p.post_id}>
              {/* Stem */}
              <line
                x1={cx}
                x2={cx}
                y1={cy}
                y2={above ? cy - 12 : cy + 12}
                stroke={isScoop ? "#f5c451" : "#3a4150"}
                strokeWidth={isScoop ? 2 : 1}
              />
              {/* Marker */}
              {isScoop ? (
                // Star
                <polygon
                  points={starPoints(cx, cy, r + 2, (r + 2) / 2.3)}
                  fill={fill}
                  stroke="#0b0d12"
                  strokeWidth={1.5}
                />
              ) : (
                <circle cx={cx} cy={cy} r={r} fill={fill} stroke="#0b0d12" strokeWidth={1.5} />
              )}
              {/* Handle label */}
              <text
                x={cx}
                y={labelY}
                textAnchor="middle"
                className={isScoop ? "fill-accent-gold" : "fill-ink"}
                fontSize={isScoop ? 12 : 10}
                fontFamily="ui-monospace, monospace"
                fontWeight={isScoop ? 700 : 500}
              >
                {isScoop ? `★ ${p.source_handle}` : `@${p.source_handle}`}
              </text>
              {/* Lag label below the handle */}
              <text
                x={cx}
                y={labelHandleY}
                textAnchor="middle"
                className="fill-ink-subtle"
                fontSize={9}
                fontFamily="ui-monospace, monospace"
              >
                {isScoop ? "first" : `+${formatLagHours(p.lag_hours)}`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(" ");
}
