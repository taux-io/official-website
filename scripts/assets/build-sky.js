// Draws the footer sky scene: a voxel cloud over a grass hill, at v9 night.
// Writes static/brand/sky-scene.svg. Deterministic: same seed, same file.
//
// The cloud is a real 3D voxel volume seen in perspective from below, so each
// cube shows its underside and one flank. A flat front-on grid of squares read
// as a brick wall; depth, undersides and uneven cube sizes are what make it puff.
const fs = require("fs");
const path = require("path");

const W = 1600, H = 640, SEED = 11;
let s = SEED;
const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);

const SKY_TOP = "#0d1f3c";

// Cumulus as a union of ellipsoids: [x, y, z, rx, ry, rz], in voxel units.
const LOBES = [
  [0, 3.4, 0, 5.6, 4.6, 4.2],
  [-5.2, 1.6, 0.6, 4.4, 3.6, 3.6],
  [5.4, 2.0, -0.4, 4.6, 3.8, 3.8],
  [-9.4, 0.2, 0.2, 3.0, 2.6, 2.8],
  [9.6, 0.4, 0.4, 3.0, 2.6, 2.8],
  [1.8, 6.4, 0.6, 3.6, 2.8, 3.0],
  [-2.8, 5.6, -0.6, 3.0, 2.4, 2.6],
];
const FLOOR = -1.6;

const inside = (x, y, z) => {
  if (y < FLOOR) return false;
  for (const [cx, cy, cz, rx, ry, rz] of LOBES) {
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1) return true;
  }
  return false;
};

const key = (x, y, z) => `${x},${y},${z}`;
const filled = new Set();
for (let x = -14; x <= 14; x++)
  for (let y = -3; y <= 11; y++)
    for (let z = -6; z <= 6; z++) {
      const n = (rand() - 0.5) * 0.9;
      if (inside(x + n, y + n * 0.6, z - n)) filled.add(key(x, y, z));
    }
const has = (x, y, z) => filled.has(key(x, y, z));

// Camera below and in front of the cloud, so undersides show.
const CAM = { y: -9, z: -30 };
const FOCAL = 760;
const UNIT = 1;
const ORIGIN = { x: W / 2, y: 300 };
const CENTRE_Y = 3;
const project = ([x, y, z]) => {
  const d = z - CAM.z;
  return [ORIGIN.x + (FOCAL * x) / d, ORIGIN.y - FOCAL * ((y - CAM.y) / d - (CENTRE_Y - CAM.y) / -CAM.z)];
};

// Low moon on the left, slightly in front: matches the glow in the sky gradient.
const LIGHT = (() => {
  const v = [-0.75, -0.15, -0.65];
  const m = Math.hypot(...v);
  return v.map((c) => c / m);
})();
const WARM = [226, 234, 248];
const COOL = [38, 62, 104];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const shade = (normal, ao, tone, depth, x = 0) => {
  const lambert = Math.max(0, -(normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]));
  const base = normal[1] < 0 ? 0.22 : normal[2] < 0 ? 0.7 : 0.42;
  const t = base + lambert * 0.6 + tone * 0.08 - ao * 0.08 - depth * 0.05 - x * 0.006;
  return mix(COOL, WARM, Math.max(0, Math.min(1, t)));
};

const neighbours = (x, y, z) => {
  let n = 0;
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dz = -1; dz <= 0; dz++) if ((dx || dy || dz) && has(x + dx, y + dy, z + dz)) n++;
  return n;
};

const voxels = [];
for (const k of filled) {
  const [x, y, z] = k.split(",").map(Number);
  const front = !has(x, y, z - 1);
  const under = !has(x, y - 1, z);
  const side = x < 0 ? !has(x + 1, y, z) : !has(x - 1, y, z);
  if (!front && !under && !side) continue;
  // Uneven sizes and small pushes out of the grid break the brick rhythm.
  const big = rand() < 0.12;
  const size = big ? 1.3 + rand() * 0.22 : 0.94 + rand() * 0.18;
  voxels.push({
    x: x + (rand() - 0.5) * 0.14,
    y: y + (rand() - 0.5) * 0.14,
    z: z - rand() * 0.35 - (big ? 0.2 : 0),
    size,
    tone: rand(),
    ao: neighbours(x, y, z) / 17,
  });
}
// The motion version lights a few front faces like a circuit carrying data:
// about one cube in five, in four timing groups so they never all fire at once.
// The static file keeps exactly the bytes it had.
// Its own generator, so the daisies drawn later keep their seeded places.
let ps = 7;
const prand = () => ((ps = (ps * 16807) % 2147483647) / 2147483647);
for (const v of voxels) v.pulse = prand() < 0.2 ? 1 + Math.floor(prand() * 4) : 0;

// Painter's order: far first; within a slice, top first so lower cubes'
// undersides land over the ones above them.
voxels.sort((a, b) => Math.round(b.z * 2) - Math.round(a.z * 2) || b.y - a.y || Math.abs(b.x) - Math.abs(a.x));

const f = (n) => n.toFixed(1);
const poly = (pts, rgb, seam = false, cls = "") =>
  `<path d="M${pts.map((p) => project(p).map(f).join(" ")).join("L")}Z" fill="rgb(${rgb.join(",")})"${
    seam ? ` stroke="rgb(${mix(rgb, COOL, 0.45).join(",")})" stroke-width=".8"` : ""
  }${cls ? ` class="${cls}"` : ""}/>`;

const drawVoxel = ({ x, y, z, size, tone, ao, pulse }, motion) => {
  const h = (size * UNIT) / 2;
  const x0 = x - h, x1 = x + h, y0 = y - h, y1 = y + h, z0 = z - h, z1 = z + h;
  const depth = (z + 6) / 12;
  let out = "";
  if (y0 > CAM.y) out += poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], shade([0, -1, 0], ao, tone, depth));
  if (x1 < 0) out += poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], shade([1, 0, 0], ao, tone, depth));
  else if (x0 > 0) out += poly([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], shade([-1, 0, 0], ao, tone, depth));
  out += poly([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], shade([0, 0, -1], ao, tone, depth, x), true, motion && pulse ? `p${pulse}` : "");
  return out;
};

const cloudStill = voxels.map((v) => drawVoxel(v, false)).join("");
const cloudMoving = voxels.map((v) => drawVoxel(v, true)).join("");
const [shadowLeft] = project([-13, FLOOR, 0]);
const [shadowRight] = project([13, FLOOR, 0]);
const shadowRx = (shadowRight - shadowLeft) * 0.36;

const daisies = [];
for (let i = 0; i < 90; i++) {
  const x = rand() * W;
  const depth = rand();
  const y = 560 + depth * 80;
  const r = 2 + depth * 4;
  daisies.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#c9d6ef"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(r * 0.38).toFixed(1)}" fill="#d6f36a"/>`);
}

// Cyberpunk motion, all inside the file so the page needs no script for it.
// Only transform and opacity animate, plus fill on the few pulse faces; the
// sky, sun, hill and daisies stay still. The page shows this file only when
// the reader has not asked for reduced motion (a <picture> source in
// templates/footer.html), so there is no media query in here to trust.
const NEON = ["#00f0ff", "#ff3ea5", "#00f0ff", "#b6ff3c"];
const MOTION_CSS = `
#cloud{animation:drift 18s cubic-bezier(.2,0,0,1) infinite alternate}
@keyframes drift{from{transform:translate(-14px,3px)}to{transform:translate(14px,-3px)}}
${NEON.map((c, i) => `.p${i + 1}{animation:pulse${i + 1} ${2.6 + i * 0.7}s steps(1,end) ${i * 0.55}s infinite}
@keyframes pulse${i + 1}{0%,70%{fill-opacity:1}71%{fill:${c};stroke:${c}}76%{fill:${c};stroke:${c};fill-opacity:.6}80%{fill:${c};stroke:${c}}86%,100%{fill-opacity:1}}`).join("\n")}
.ghost{opacity:0;animation:glitch 7s steps(1,end) infinite}
#ghost-c{animation-delay:.04s}
@keyframes glitch{0%,91%{opacity:0;transform:none}92%{opacity:.55;transform:translate(-9px,0)}93%{opacity:.4;transform:translate(7px,2px)}94%{opacity:.5;transform:translate(-4px,-1px)}95%,100%{opacity:0;transform:none}}
#scan,#scan-trail{animation:scan 4.5s linear infinite}
@keyframes scan{from{transform:translateY(150px)}to{transform:translateY(470px)}}
`;

const scene = (motion) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${SKY_TOP}"/><stop offset=".55" stop-color="#142a52"/><stop offset=".8" stop-color="#1d3966"/><stop offset="1" stop-color="#2b4a78"/>
</linearGradient>
<radialGradient id="sun" cx="90" cy="560" r="420" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#e8efff" stop-opacity=".55"/><stop offset=".12" stop-color="#b9cdf5" stop-opacity=".25"/><stop offset="1" stop-color="#b9cdf5" stop-opacity="0"/>
</radialGradient>
<linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#1f3b3a"/><stop offset=".35" stop-color="#17302f"/><stop offset="1" stop-color="#0f2224"/>
</linearGradient>
<radialGradient id="shadow" cx="0" cy="0" r="1">
<stop offset="0" stop-color="#050c18" stop-opacity=".55"/><stop offset="1" stop-color="#050c18" stop-opacity="0"/>
</radialGradient>${motion ? `
<filter id="tint-m" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 1  0 0 0 0 .24  0 0 0 0 .65  0 0 0 1 0"/></filter>
<filter id="tint-c" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0  0 0 0 0 .94  0 0 0 0 1  0 0 0 1 0"/></filter>
<filter id="white" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
<mask id="cloud-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><use href="#cloud-body" filter="url(#white)"/></mask>` : ""}
</defs>${motion ? `
<style>${MOTION_CSS}</style>` : ""}
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" fill="url(#sun)"/>
${
  motion
    ? `<g id="cloud"><use id="ghost-m" class="ghost" href="#cloud-body" filter="url(#tint-m)"/><use id="ghost-c" class="ghost" href="#cloud-body" filter="url(#tint-c)"/><g id="cloud-body" stroke-linejoin="round">${cloudMoving}</g><g mask="url(#cloud-mask)"><rect id="scan" x="0" y="0" width="${W}" height="4" fill="#00f0ff" opacity=".85"/><rect id="scan-trail" x="0" y="-26" width="${W}" height="26" fill="#00f0ff" opacity=".18"/></g></g>`
    : `<g stroke-linejoin="round">${cloudStill}</g>`
}
<path d="M-40 ${H} L-40 560 Q ${W / 2} 440 ${W + 40} 560 L ${W + 40} ${H} Z" fill="url(#hill)"/>
<ellipse cx="${W / 2 + 40}" cy="530" rx="${f(shadowRx)}" ry="26" fill="url(#shadow)"/>
<g>${daisies.join("")}</g>
</svg>
`;
for (const [name, motion] of [["sky-scene.svg", false], ["sky-scene-motion.svg", true]]) {
  const svg = scene(motion);
  const out = path.join(__dirname, "../../static/brand", name);
  fs.writeFileSync(out, svg);
  console.log(`wrote ${out} (${svg.length} bytes, ${voxels.length} cubes)`);
}
