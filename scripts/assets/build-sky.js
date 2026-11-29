// Draws the footer sky scene: a voxel cloud over a grass hill at sunrise.
// Writes static/brand/sky-scene.svg. Deterministic: same seed, same file.
const fs = require("fs");
const path = require("path");

const W = 1600, H = 640, SEED = 7;
let s = SEED;
const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);

const SKY_TOP = "#24508e";
const CUBE = 34;
const cx = W / 2, baseY = 360;

const puffs = [
  [0, 3.2, 5.2], [-4.6, 1.4, 4.2], [4.4, 1.8, 4.4], [-8.4, -0.2, 3], [8.6, 0, 3.1], [1.6, 5.6, 3.4],
];
const inside = (x, y) => puffs.some(([px, py, r]) => (x - px) ** 2 + ((y - py) * 1.15) ** 2 < r * r);
const cubes = [];
for (let depth = 2; depth >= 0; depth--) {
  for (let col = -12; col <= 12; col++) {
    for (let row = -3; row <= 10; row++) {
      const n = (rand() - 0.5) * 1.4;
      if (!inside(col + n, row + n * 0.5 + depth * 0.6)) continue;
      if (row < -1 && rand() < 0.35) continue;
      cubes.push({ col, row, depth, jitter: (rand() - 0.5) * 5, tone: rand() });
    }
  }
}
cubes.sort((a, b) => b.depth - a.depth || a.row - b.row || Math.abs(b.col) - Math.abs(a.col));

const cube = ({ col, row, depth, jitter, tone }) => {
  const scale = 1 - depth * 0.07;
  const size = CUBE * scale * (0.94 + tone * 0.12);
  const x = cx + col * CUBE * 0.9 * scale - size / 2 + depth * 9;
  const y = baseY - row * CUBE * 0.86 * scale - size + jitter - depth * 12;
  const lip = size * 0.2, side = size * 0.16;
  const lit = Math.max(0, Math.min(1, 0.55 - col / 24 + row / 40 - depth * 0.08 + tone * 0.12));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (c) => `rgb(${c.join(",")})`;
  const front = mix([226, 230, 238], [255, 250, 238], lit);
  const right = mix([196, 202, 216], [232, 228, 222], lit);
  const under = mix([178, 186, 204], [214, 206, 196], lit);
  const f = (n) => n.toFixed(1);
  return (
    `<path d="M${f(x + size)} ${f(y)}l${f(side)} ${f(lip * 0.5)}v${f(size)}l-${f(side)} -${f(lip * 0.5)}z" fill="${rgb(right)}"/>` +
    `<path d="M${f(x)} ${f(y + size)}h${f(size)}l${f(side)} ${f(lip * 0.5)}h-${f(size)}z" fill="${rgb(under)}"/>` +
    `<rect x="${f(x)}" y="${f(y)}" width="${f(size)}" height="${f(size)}" rx="2.5" fill="${rgb(front)}"/>`
  );
};

const daisies = [];
for (let i = 0; i < 90; i++) {
  const x = rand() * W;
  const depth = rand();
  const y = 560 + depth * 80 - Math.abs(x - W / 2) * -0.0;
  const r = 2 + depth * 4;
  daisies.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fbfaf2"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(r * 0.38).toFixed(1)}" fill="#f2b632"/>`);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${SKY_TOP}"/><stop offset=".55" stop-color="#6f9fd2"/><stop offset=".8" stop-color="#b9d1e6"/><stop offset="1" stop-color="#f3dcaa"/>
</linearGradient>
<radialGradient id="sun" cx="90" cy="560" r="420" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#fff6d8"/><stop offset=".12" stop-color="#ffe7a6" stop-opacity=".9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/>
</radialGradient>
<linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#7f9a3e"/><stop offset=".35" stop-color="#5a7a2c"/><stop offset="1" stop-color="#3a5a1e"/>
</linearGradient>
<radialGradient id="shadow" cx="${cx}" cy="500" r="330" gradientUnits="userSpaceOnUse" gradientTransform="matrix(1 0 0 .09 0 482)">
<stop offset="0" stop-color="#2c3f14" stop-opacity=".55"/><stop offset="1" stop-color="#2c3f14" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" fill="url(#sun)"/>
<g>${cubes.map(cube).join("")}</g>
<path d="M-40 ${H} L-40 560 Q ${W / 2} 440 ${W + 40} 560 L ${W + 40} ${H} Z" fill="url(#hill)"/>
<ellipse cx="${cx + 40}" cy="530" rx="300" ry="26" fill="url(#shadow)"/>
<g>${daisies.join("")}</g>
</svg>
`;
const out = path.join(__dirname, "../../static/brand/sky-scene.svg");
fs.writeFileSync(out, svg);
console.log(`wrote ${out} (${svg.length} bytes, ${cubes.length} cubes)`);
