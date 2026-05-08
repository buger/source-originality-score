"use client";

import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

interface Point {
  x: number; // weighted_originality (0..1)
  y: number; // median_lag_hours
  handle: string;
  name: string;
}

interface Props {
  points: Point[];
  highlightHandle: string;
}

export function SourceScatter({ points, highlightHandle }: Props) {
  const others = points.filter((p) => p.handle !== highlightHandle);
  const me = points.filter((p) => p.handle === highlightHandle);

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 16, right: 24, bottom: 36, left: 36 }}>
          <CartesianGrid stroke="#262b36" strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="x"
            domain={[0, 1]}
            tickFormatter={(v) => `${Math.round(v * 100)}%`}
            stroke="#6a7180"
            tick={{ fill: "#9aa0ac", fontSize: 11 }}
            label={{
              value: "Weighted originality",
              position: "insideBottom",
              offset: -16,
              fill: "#9aa0ac",
              fontSize: 12,
            }}
          />
          <YAxis
            type="number"
            dataKey="y"
            stroke="#6a7180"
            tick={{ fill: "#9aa0ac", fontSize: 11 }}
            label={{
              value: "Median echo lag (h)",
              angle: -90,
              position: "insideLeft",
              offset: 4,
              fill: "#9aa0ac",
              fontSize: 12,
            }}
          />
          <ZAxis range={[40, 40]} />
          <Tooltip
            cursor={{ stroke: "#3a4150", strokeDasharray: "3 3" }}
            contentStyle={{
              background: "#13161d",
              border: "1px solid #262b36",
              borderRadius: 8,
              color: "#e6e8ec",
              fontSize: 12,
            }}
            formatter={(value: number, name: string) => {
              if (name === "x") return [`${Math.round(value * 100)}%`, "Originality"];
              if (name === "y") return [`${value.toFixed(1)}h`, "Median lag"];
              return [value, name];
            }}
            labelFormatter={() => ""}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const p = payload[0].payload as Point;
              return (
                <div
                  style={{
                    background: "#13161d",
                    border: "1px solid #262b36",
                    borderRadius: 8,
                    color: "#e6e8ec",
                    fontSize: 12,
                    padding: "6px 8px",
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{p.name}</div>
                  <div style={{ color: "#9aa0ac", fontFamily: "ui-monospace, monospace" }}>
                    @{p.handle}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    Originality: {Math.round(p.x * 100)}% · Median lag: {p.y.toFixed(1)}h
                  </div>
                </div>
              );
            }}
          />
          <Scatter data={others} fill="#3a4150" />
          <Scatter data={me} fill="#ff2e6a" shape="circle" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
