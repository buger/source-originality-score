#!/usr/bin/env node
/**
 * Generate a 1200x630 OG image for Source Originality Score.
 *
 * Renders an SVG (dark theme, magenta accent, simulated leaderboard rows),
 * then shells out to rsvg-convert to write public/og.png.
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, "..");
const PUBLIC_DIR = join(PROJECT_ROOT, "public");
const SVG_PATH = join(PUBLIC_DIR, "og.svg");
const PNG_PATH = join(PUBLIC_DIR, "og.png");

if (!existsSync(PUBLIC_DIR)) mkdirSync(PUBLIC_DIR, { recursive: true });

// Simulated leaderboard rows (decorative; not real data).
const ROWS = [
  { rank: 1, name: "TechCrunch", score: 0.92 },
  { rank: 2, name: "The Verge", score: 0.81 },
  { rank: 3, name: "Hacker News", score: 0.74 },
  { rank: 4, name: "Ars Technica", score: 0.68 },
  { rank: 5, name: "InfoQ", score: 0.51 },
];

const ROW_X = 640;
const ROW_W = 500;
const ROW_H = 50;
const ROW_GAP = 12;
const ROW_Y0 = 240;

const rowsSvg = ROWS.map((r, i) => {
  const y = ROW_Y0 + i * (ROW_H + ROW_GAP);
  const fillW = (ROW_W - 200) * r.score;
  const isTop = i === 0;
  return `
    <g>
      <rect x="${ROW_X}" y="${y}" width="${ROW_W}" height="${ROW_H}" rx="8" fill="#13161d" stroke="#262b36" stroke-width="1"/>
      <text x="${ROW_X + 16}" y="${y + 32}" fill="#6a7180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" font-weight="500">#${r.rank}</text>
      <text x="${ROW_X + 56}" y="${y + 32}" fill="${isTop ? "#f5c451" : "#e6e8ec"}" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="18" font-weight="${isTop ? 600 : 500}">${isTop ? "★ " : ""}${r.name}</text>
      <rect x="${ROW_X + 220}" y="${y + 21}" width="${ROW_W - 240}" height="6" rx="3" fill="#0b0d12"/>
      <rect x="${ROW_X + 220}" y="${y + 21}" width="${fillW}" height="6" rx="3" fill="${isTop ? "#f5c451" : i < 3 ? "#ff2e6a" : "#a8174a"}"/>
      <text x="${ROW_X + ROW_W - 16}" y="${y + 32}" text-anchor="end" fill="#9aa0ac" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14">${(r.score * 100).toFixed(0)}%</text>
    </g>
  `;
}).join("\n");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="bgglow" cx="50%" cy="50%" r="60%">
      <stop offset="0%" stop-color="#1a1e27" stop-opacity="1"/>
      <stop offset="100%" stop-color="#0b0d12" stop-opacity="1"/>
    </radialGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ff2e6a"/>
      <stop offset="100%" stop-color="#ff7aa8"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bgglow)"/>

  <!-- subtle grid -->
  <g stroke="#262b36" stroke-width="1" stroke-opacity="0.5">
    ${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${i * 60}" x2="1200" y2="${i * 60}"/>`).join("")}
    ${Array.from({ length: 21 }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60}" y2="630"/>`).join("")}
  </g>

  <!-- left text block -->
  <g>
    <g transform="translate(70 80)">
      <circle cx="8" cy="8" r="7" fill="#ff2e6a"/>
      <text x="24" y="13" fill="#9aa0ac" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="16" font-weight="500" letter-spacing="0.04em">SOURCE ORIGINALITY SCORE</text>
    </g>

    <text x="70" y="220" fill="#e6e8ec" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="78" font-weight="700" letter-spacing="-0.02em">Who breaks</text>
    <text x="70" y="305" fill="url(#accent)" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="78" font-weight="700" letter-spacing="-0.02em">the story?</text>

    <text x="70" y="380" fill="#9aa0ac" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="24" font-weight="400">When N daily.dev sources cover</text>
    <text x="70" y="412" fill="#9aa0ac" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="24" font-weight="400">the same story — who got there first,</text>
    <text x="70" y="444" fill="#9aa0ac" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="24" font-weight="400">and who just echoed?</text>

    <line x1="70" y1="510" x2="220" y2="510" stroke="#ff2e6a" stroke-width="3"/>
    <text x="70" y="540" fill="#6a7180" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="16" font-weight="500" letter-spacing="0.04em">DAILY.DEV PUBLIC API HACKATHON · 2026</text>
  </g>

  <!-- mock leaderboard -->
  <g>
    <text x="${ROW_X}" y="${ROW_Y0 - 18}" fill="#9aa0ac" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="14" font-weight="600" letter-spacing="0.08em">TOP SCOOPERS</text>
    ${rowsSvg}
  </g>
</svg>
`;

writeFileSync(SVG_PATH, svg, "utf8");
console.log(`Wrote ${SVG_PATH}`);

const tryRsvg = spawnSync("rsvg-convert", [
  "-w",
  "1200",
  "-h",
  "630",
  "-o",
  PNG_PATH,
  SVG_PATH,
]);

if (tryRsvg.status === 0) {
  console.log(`Wrote ${PNG_PATH} (via rsvg-convert)`);
  process.exit(0);
}

console.error("rsvg-convert failed:", tryRsvg.stderr?.toString() ?? tryRsvg.error);
console.error("Falling back: keeping og.svg only (no PNG generated).");
process.exit(0);
