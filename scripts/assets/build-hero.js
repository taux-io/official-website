// Writes static/brand/hero-tau.svg and hero-tau-motion.svg (DESIGN.md
// decision 189). Deterministic: same seed, same files.
//
// The home hero's art: the time-constant curve y = 1 - e^(-t/τ) drawn as a
// field of ASCII glyphs over a blurred glow. Glyphs crowd the curve and thin
// out away from it; the glow runs warm at the steep start and cool where the
// curve settles. The motion file flickers the glyphs in four staggered groups
// and lets the glow breathe; the still file is the same field at rest, for
// prefers-reduced-motion and for browsers that ignore the <source>.
//
// The art sits in its own grid cell and no text is ever laid over it, so the
// colours here never stand behind a word (the contrast audit cannot see them).

const fs = require("fs");
const path = require("path");

const S = 560;
const STEP = 16;
const GLYPHS = ["*", "+", "=", "2", "t", "~", "/", ".", "x", "τ"];
const INK = "#eef2f8";

let seed = 189;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const TAU = 0.22;
const curveY = (t) => 1 - Math.exp(-t / TAU);
const PAD = 64;
const toX = (t) => PAD + t * (S - 2 * PAD);
const toY = (v) => S - PAD - v * (S - 2 * PAD);

const samples = [];
for (let i = 0; i <= 400; i++) {
  const t = i / 400;
  samples.push([toX(t), toY(curveY(t))]);
}
const distance = (x, y) => {
  let best = Infinity;
  for (const [sx, sy] of samples) best = Math.min(best, Math.hypot(x - sx, y - sy));
  return best;
};

const cells = [];
for (let y = STEP / 2; y < S; y += STEP) {
  for (let x = STEP / 2; x < S; x += STEP) {
    const d = distance(x, y);
    const density = Math.exp(-((d / 56) ** 2)) + 0.18 * Math.exp(-((d / 120) ** 2));
    const r = rand();
    if (density + 0.35 * (r - 0.5) < 0.32) continue;
    const glyph = GLYPHS[Math.floor(rand() * GLYPHS.length)];
    const opacity = Math.min(1, 0.25 + density * 0.85);
    cells.push({ x, y, glyph, opacity, group: Math.floor(rand() * 4) });
  }
}

const f = (n) => Number(n.toFixed(2));
const glyphs = (motion) =>
  cells
    .map(
      (c) =>
        `<text x="${c.x}" y="${c.y}" fill-opacity="${f(c.opacity)}"${motion ? ` class="g${c.group}"` : ""}>${c.glyph}</text>`,
    )
    .join("");

const GLOWS = [
  { t: 0.08, r: 115, color: "#f2a65a", o: 0.55 },
  { t: 0.22, r: 170, color: "#d6f36a", o: 0.7 },
  { t: 0.45, r: 160, color: "#9be7c4", o: 0.45 },
  { t: 0.8, r: 150, color: "#6fb8e8", o: 0.4 },
];
const glows = GLOWS.map((g, i) => {
  const cx = f(toX(g.t));
  const cy = f(toY(curveY(g.t)));
  return `<circle class="b${i}" cx="${cx}" cy="${cy}" r="${g.r}" fill="${g.color}" fill-opacity="${g.o}"/>`;
}).join("");

const MOTION_CSS = `
${[0, 1, 2, 3]
  .map(
    (i) => `.g${i}{animation:flicker${i} ${3.2 + i * 0.9}s steps(1,end) ${i * 0.45}s infinite}
@keyframes flicker${i}{0%,62%{opacity:1}63%{opacity:.25}68%{opacity:1}81%{opacity:.5}84%,100%{opacity:1}}`,
  )
  .join("\n")}
#glow{animation:breathe 9s cubic-bezier(.4,0,.6,1) infinite alternate;transform-origin:45% 40%}
@keyframes breathe{from{transform:scale(.94) translate(-8px,6px)}to{transform:scale(1.06) translate(8px,-6px)}}
`;

const scene = (motion) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
<defs>
<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="46"/></filter>
<radialGradient id="fade"><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
<mask id="edge" maskUnits="userSpaceOnUse" x="0" y="0" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="url(#fade)"/></mask>
</defs>${motion ? `
<style>${MOTION_CSS}</style>` : ""}
<g mask="url(#edge)">
<g id="glow" filter="url(#blur)">${glows}</g>
<g font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" text-anchor="middle" dominant-baseline="central" font-weight="700" fill="${INK}">${glyphs(motion)}</g>
</g>
</svg>
`;

for (const [name, motion] of [["hero-tau.svg", false], ["hero-tau-motion.svg", true]]) {
  const svg = scene(motion);
  const out = path.join(__dirname, "../../static/brand", name);
  fs.writeFileSync(out, svg);
  console.log(`wrote ${out} (${svg.length} bytes, ${cells.length} glyphs)`);
}
