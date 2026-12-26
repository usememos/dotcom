// Generates the social preview artwork series as transparent 1200 × 630 PNGs.
// Run `pnpm og:artwork` and commit the output. See "Social preview artwork" in DESIGN_SYSTEM.md.
//
// Each artwork is an SVG drawn from a seeded random source, so a rerun reproduces it exactly, and
// rasterized by sharp. The watercolor look comes from SVG turbulence and displacement filters.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const OUT = join(process.cwd(), "src/shared/content/social-preview-artwork");
const W = 1200;
const H = 630;
// Filters cannot sample pixels outside the canvas, so full-bleed washes would fray at the card
// edges. Render with a margin and crop it.
const PAD = 48;
// The renderer owns the paper background. Washes still mix this color in where pigment thins.
const PAPER = "#f3ecde";
const INK = "#1f2c33";
// Each artwork has exactly one accent in this color.
const ACCENT = "#c9432e";
const HUES = {
  blue: { base: "#3d7fae", dark: "#1c4a73" },
  teal: { base: "#3f8a93", dark: "#1f5560" },
  sage: { base: "#7f9f86", dark: "#4b6e58" },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Number(n.toFixed(1));

/** Catmull-Rom through points, as cubic beziers. */
function smooth(points, closed = false) {
  const p = points;
  const n = p.length;
  const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

function raggedRect(r, x, y, w, h, jitter = 7) {
  const pts = [];
  const j = () => (r() - 0.5) * 2 * jitter;
  const nx = Math.max(2, Math.round(w / 46));
  const ny = Math.max(2, Math.round(h / 46));
  const inset = Math.min(14, w / 5, h / 5);
  for (let i = 0; i < nx; i++) pts.push([x + inset + ((w - 2 * inset) * i) / (nx - 1), y + j()]);
  for (let i = 0; i < ny; i++) pts.push([x + w + j(), y + inset + ((h - 2 * inset) * i) / (ny - 1)]);
  for (let i = nx - 1; i >= 0; i--) pts.push([x + inset + ((w - 2 * inset) * i) / (nx - 1), y + h + j()]);
  for (let i = ny - 1; i >= 0; i--) pts.push([x + j(), y + inset + ((h - 2 * inset) * i) / (ny - 1)]);
  return smooth(pts, true);
}

let uid = 0;
/** A watercolor field: deckled edge, pigment pooling, mottling, dry-brush streaks, granulation, darker rim. */
function wash(d, hue, seed, { edge = 14, deckle = 9, opacity = 0.97, rim = 0.42, pool = 0.55, streak = 0.2 } = {}) {
  const id = `w${uid++}`;
  const alpha = (k, c, sel = 0) => {
    const row = [0, 0, 0];
    row[sel] = k;
    return `values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${row.join(" ")} 0 ${c}"`;
  };
  const layer = (noise, color, o, k, c, name, sel = 0) =>
    `<feColorMatrix in="${noise}" type="matrix" ${alpha(k, c, sel)} result="${name}A"/><feFlood flood-color="${color}" flood-opacity="${o}" result="${name}F"/><feComposite in="${name}F" in2="${name}A" operator="in" result="${name}0"/><feComposite in="${name}0" in2="shape" operator="in" result="${name}"/>`;
  const defs = `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="2" seed="${seed}" result="n1"/>
<feDisplacementMap in="SourceGraphic" in2="n1" scale="${edge}" xChannelSelector="R" yChannelSelector="G" result="d1"/>
<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="${seed + 1}" result="n2"/>
<feDisplacementMap in="d1" in2="n2" scale="${deckle}" xChannelSelector="G" yChannelSelector="R" result="d2"/>
<feTurbulence type="fractalNoise" baseFrequency="0.4" numOctaves="2" seed="${seed + 5}" result="n2b"/>
<feDisplacementMap in="d2" in2="n2b" scale="${deckle * 0.6}" xChannelSelector="R" yChannelSelector="G" result="shape"/>
<feTurbulence type="fractalNoise" baseFrequency="0.005 0.008" numOctaves="4" seed="${seed + 2}" result="n3"/>
${layer("n3", hue.dark, pool, 3.2, -1.35, "pool")}
${layer("n3", PAPER, 0.3, -3.2, 1.25, "thin", 1)}
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="${seed + 6}" result="n5"/>
${layer("n5", hue.dark, 0.3, 4, -1.8, "mottle")}
${layer("n5", PAPER, 0.2, -4, 1.7, "bloom", 2)}
<feTurbulence type="fractalNoise" baseFrequency="0.003 0.045" numOctaves="3" seed="${seed + 7}" result="n6"/>
${layer("n6", PAPER, streak, 5, -2.55, "streak")}
<feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="1" seed="${seed + 3}" result="n4"/>
${layer("n4", PAPER, 0.13, 4, -2.0, "grain")}
${layer("n4", hue.dark, 0.08, -4, 1.9, "fleck", 1)}
<feMorphology in="shape" operator="erode" radius="2" result="er"/>
<feGaussianBlur in="er" stdDeviation="2.2" result="erb"/>
<feComposite in="shape" in2="erb" operator="out" result="rimA"/>
<feFlood flood-color="${hue.dark}" flood-opacity="${rim}" result="rimF"/>
<feComposite in="rimF" in2="rimA" operator="in" result="rim"/>
<feMerge><feMergeNode in="shape"/><feMergeNode in="pool"/><feMergeNode in="thin"/><feMergeNode in="mottle"/><feMergeNode in="bloom"/><feMergeNode in="streak"/><feMergeNode in="grain"/><feMergeNode in="fleck"/><feMergeNode in="rim"/></feMerge>
</filter>`;
  return { defs, el: `<path d="${d}" fill="${hue.base}" opacity="${opacity}" filter="url(#${id})"/>` };
}

const INK_FILTER = `<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>`;

const stroke = (d, w = 1.6, color = INK, o = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;

function wobblyLine(r, x0, y0, x1, y1, amp = 2, n = 10) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([x0 + (x1 - x0) * t + (r() - 0.5) * amp, y0 + (y1 - y0) * t + (r() - 0.5) * amp]);
  }
  return smooth(pts);
}

function ground(r, x0, x1, y, hatch = 14) {
  let out = stroke(wobblyLine(r, x0, y, x1, y + (r() - 0.5) * 6, 3, 14), 1.5);
  for (let i = 0; i < hatch; i++) {
    const a = x0 + r() * (x1 - x0 - 80);
    const len = 40 + r() * 120;
    const yy = y + 4 + r() * 16;
    out += stroke(wobblyLine(r, a, yy, a + len, yy + (r() - 0.5) * 5, 2, 5), 0.8, INK, 0.55);
  }
  return out;
}

// Reeds bending in wind, with small birds: the Memos mark is a bird.
function reeds(r, x0, x1, y, count, maxH) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * (x1 - x0);
    const h = maxH * (0.35 + r() * 0.65);
    const lean = h * (0.28 + r() * 0.3);
    const tip = [x + lean, y - h];
    const ctl = [x + lean * 0.12, y - h * 0.62];
    out += stroke(`M${f(x)} ${f(y + 3)}Q${f(ctl[0])} ${f(ctl[1])} ${f(tip[0])} ${f(tip[1])}`, 0.9 + r() * 1.1, INK, 0.85 + r() * 0.15);
    const ticks = 4 + Math.floor(r() * 6);
    for (let k = 0; k < ticks; k++) {
      const t = 0.62 + (k / ticks) * 0.38;
      const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * ctl[0] + t * t * tip[0];
      const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * ctl[1] + t * t * tip[1];
      const side = k % 2 ? 1 : -0.4;
      out += stroke(`M${f(px)} ${f(py)}l${f(7 * side + 5)} ${f(-5 - r() * 4)}`, 0.8, INK, 0.75);
    }
  }
  return out;
}

/** A small flock. The lead bird, last and highest, carries the accent unless another element has it. */
function birds(r, x, y, count, spread = 150, accent = true) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const lead = i === count - 1;
    const bx = x + i * (spread / count) + r() * 22;
    const by = y - i * 13 + (r() - 0.5) * 30;
    const s = lead ? 2.6 : 1.3 + r() * 0.9;
    out += stroke(
      `M${f(bx - 8 * s)} ${f(by - 2 * s)}Q${f(bx - 4 * s)} ${f(by - 8 * s)} ${f(bx)} ${f(by)}Q${f(bx + 4 * s)} ${f(by - 9 * s)} ${f(bx + 10 * s)} ${f(by - 4 * s)}`,
      lead ? 2.4 : 1.6,
      lead && accent ? ACCENT : INK,
    );
  }
  return out;
}

/** Thins a pigment toward the paper color. */
const mix = (hex, t) => {
  const a = hex.match(/\w\w/g).map((v) => Number.parseInt(v, 16));
  const b = PAPER.match(/\w\w/g).map((v) => Number.parseInt(v, 16));
  return `#${a
    .map((v, i) =>
      Math.round(v + (b[i] - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};
const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("");

// Birds perched on wires between two poles.
function pole(r, x, top, foot, s = 1) {
  let ink = stroke(wobblyLine(r, x, top, x + (r() - 0.5) * 4, foot, 2, 8), 2.8 * s);
  const ends = [];
  for (const [i, y] of [top + 18 * s, top + 46 * s].entries()) {
    const w = (i ? 24 : 34) * s;
    ink += stroke(`M${f(x - w)} ${f(y + 2)}L${f(x + w)} ${f(y - 2)}`, 2.2 * s);
    ends.push([x - w, y + 2], [x + w, y - 2]);
  }
  return { ink, ends };
}
function wire(a, b, sag) {
  const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2];
  return {
    ink: stroke(`M${f(a[0])} ${f(a[1])}Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`, 1.1),
    at: (t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]],
  };
}
function perched([x, y], s, dir, color = INK) {
  return (
    `<ellipse cx="${f(x)}" cy="${f(y - 7 * s)}" rx="${f(9.5 * s)}" ry="${f(6.5 * s)}" transform="rotate(${-20 * dir} ${f(x)} ${f(y - 7 * s)})" fill="${color}"/>` +
    `<circle cx="${f(x + 7 * s * dir)}" cy="${f(y - 14.5 * s)}" r="${f(4.4 * s)}" fill="${color}"/>` +
    stroke(`M${f(x + 10.5 * s * dir)} ${f(y - 14.5 * s)}l${f(5.5 * s * dir)} ${f(1.4 * s)}`, 1.8 * s, color) +
    stroke(`M${f(x - 7 * s * dir)} ${f(y - 5 * s)}l${f(-10 * s * dir)} ${f(8 * s)}`, 2.6 * s, color)
  );
}
function wires(r, [ax, atop, as], [bx, btop], foot) {
  const a = pole(r, ax, atop, foot, as);
  const b = pole(r, bx, btop, foot);
  let ink = a.ink + b.ink;
  const spans = a.ends.map((end, i) => wire(end, b.ends[i], 16 + r() * 10));
  for (const span of spans) ink += span.ink;
  for (const [i, end] of b.ends.entries()) ink += wire(end, [1300, end[1] + 30 + i * 6], 14).ink;
  const seats = [
    [0, 0.2],
    [0, 0.31],
    [1, 0.52],
    [3, 0.72],
    [2, 0.4],
    [1, 0.82],
  ];
  for (const [i, [span, t]] of seats.entries()) {
    ink += perched(spans[span].at(t + (r() - 0.5) * 0.04), 0.95 + r() * 0.35, r() < 0.5 ? 1 : -1, i === 3 ? ACCENT : INK);
  }
  return ink;
}

// Paper boats: folded paper, like a note.
function boat(x, y, s, sail = PAPER) {
  const p = (dx, dy) => `${f(x + dx * s)} ${f(y + dy * s)}`;
  return (
    `<path d="M${p(-11, -3)}L${p(0, -27)}L${p(11, -3)}Z" fill="${sail}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M${p(-27, -3)}L${p(27, -3)}L${p(15, 10)}L${p(-15, 10)}Z" fill="${PAPER}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
    stroke(`M${p(0, -27)}L${p(0, -3)}`, 0.9) +
    stroke(`M${p(-11, -3)}L${p(0, 10)}L${p(11, -3)}`, 0.8, INK, 0.7)
  );
}
function ripples(r, x, y, w, rows, color, width = 1.3) {
  let out = "";
  for (let i = 0; i < rows; i++) {
    const len = w * (1 - i * 0.22) * (0.8 + r() * 0.3);
    const x0 = x - len / 2 + (r() - 0.5) * 14;
    const n = Math.max(2, Math.round(len / 18));
    let d = `M${f(x0)} ${f(y + i * 11)}q4.5 -4 9 0`;
    for (let k = 1; k < n; k++) d += "t9 0";
    out += stroke(d, width, color, 0.9 - i * 0.18);
  }
  return out;
}

// Mountains: a far ridge in wash behind a near ridge in ink.
function ridge(r, x0, x1, base, height, rough = 0.5, e0 = 0.12 + r() * 0.2, e1 = 0.1 + r() * 0.25) {
  let pts = [
    [x0, base - height * e0],
    [x0 + (x1 - x0) * (0.3 + r() * 0.4), base - height],
    [x1, base - height * e1],
  ];
  let amp = height * rough;
  for (let k = 0; k < 5; k++) {
    const next = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      next.push(a, [(a[0] + b[0]) / 2, Math.min(base, (a[1] + b[1]) / 2 + (r() - 0.5) * amp)]);
    }
    next.push(pts.at(-1));
    pts = next;
    amp *= 0.55;
  }
  return pts;
}
const ridgeShape = (pts, base) => `${poly(pts)}L${f(pts.at(-1)[0])} ${base}L${f(pts[0][0])} ${base}Z`;
function ridgeInk(r, pts, base) {
  let out = stroke(poly(pts), 1.7);
  for (let i = 2; i < pts.length - 2; i += 2) {
    const [x, y] = pts[i];
    if (pts[i + 1][1] < y || r() < 0.35) continue;
    const len = Math.min((base - y) * 0.75, 26 + r() * 60);
    out += stroke(`M${f(x)} ${f(y + 3)}l${f(len * 0.42)} ${f(len)}`, 0.8, INK, 0.6);
  }
  return out;
}

/**
 * Draws one artwork. Every artwork has exactly one vermilion accent.
 *
 * `panel`: a wash field with ink detail on the right; the text column stays clear on the left.
 * `band`: a low wash horizon that bleeds off the left, right, and bottom edges; the text sits above it.
 */
function scene(layout, subject, seed, hue) {
  const r = mulberry32(seed);
  // The pen has its own source, so changing a wash never redraws the ink.
  const pen = mulberry32(seed * 7 + 1);
  const defs = [INK_FILTER];
  const panel = layout === "panel";
  const field = panel
    ? wash(raggedRect(r, 800, 50, 344, 400, 6), hue, seed)
    : wash(raggedRect(r, -90, 522, 1380, 220, 5), hue, seed, { edge: 10 });
  defs.push(field.defs);
  const floor = panel ? 548 : 528;
  let washes = "";
  let solid = "";
  let ink = "";
  if (subject === "reeds") {
    ink += panel
      ? ground(pen, 780, 1160, floor) + reeds(pen, 800, 1060, floor, 15, 250) + birds(pen, 880, 170, 5)
      : ground(pen, -30, 1230, floor, 12) +
        reeds(pen, 780, 1080, floor, 17, 290) +
        reeds(pen, 20, 700, floor, 18, 34) +
        reeds(pen, 1100, 1190, floor, 4, 40) +
        birds(pen, 830, 200, 6, 170);
  } else if (subject === "wires") {
    ink += panel ? ground(pen, 780, 1160, floor, 8) : "";
    ink += wires(pen, panel ? [850, 245, 0.85] : [845, 300, 0.85], panel ? [1085, 165] : [1080, 215], floor);
  } else if (subject === "boats") {
    // The wash is the water. The largest boat, nearest the viewer, carries the accent.
    const fleet = panel
      ? [
          [890, 245, 1.05],
          [1060, 190, 0.75],
          [1000, 350, 1.6],
        ]
      : [
          [790, 531, 1.1],
          [940, 527, 0.8],
          [1085, 535, 1.65],
        ];
    for (const [i, [x, y, s]] of fleet.entries()) {
      solid += ripples(pen, x, y + 17 * s, 80 * s, 3, PAPER, 1.4) + boat(x, y, s, i === 2 ? ACCENT : PAPER);
    }
    ink += panel ? ripples(pen, 972, 482, 250, 5, INK, 1.2) : birds(pen, 850, 300, 5, 150, false);
  } else {
    const far = panel ? ridge(r, 814, 1130, 444, 170, 0.45) : ridge(r, 690, 1300, 534, 230, 0.45, 0, 0.35);
    const pigment = panel ? { base: hue.dark, dark: hue.dark } : { base: mix(hue.base, 0.45), dark: hue.base };
    const farWash = wash(ridgeShape(far, panel ? 444 : 560), pigment, seed + 3, { edge: 4, deckle: 3, opacity: panel ? 0.6 : 0.9 });
    defs.push(farWash.defs);
    washes += farWash.el;
    const base = floor + (panel ? 2 : 6);
    const near = panel ? ridge(pen, 770, 1175, base, 200, 0.5, 0.05, 0.05) : ridge(pen, 860, 1300, base, 160, 0.5, 0, 0.5);
    // Paper-colored, so the near ridge hides the far one behind it.
    solid += `<path d="${ridgeShape(near, base)}" fill="${PAPER}"/>`;
    ink +=
      ridgeInk(pen, near, floor) + (panel ? ground(pen, 760, 1180, floor, 6) : "") + birds(pen, panel ? 880 : 790, panel ? 150 : 250, 5);
  }
  const detail = `${washes}${solid}<g filter="url(#ink)">${ink}</g>`;
  // Band mountains stand behind the horizon, which covers their bases.
  const body = !panel && subject === "mountains" ? `${detail}${field.el}` : `${field.el}${detail}`;
  const size = `width="${W + PAD * 2}" height="${H + PAD * 2}" viewBox="${-PAD} ${-PAD} ${W + PAD * 2} ${H + PAD * 2}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size}><defs>${defs.join("")}</defs>${body}</svg>`;
}

// Keep in step with `socialPreviewArtworks` in src/shared/content/social-preview-artwork.ts.
// Changing a seed or a hue redraws that artwork.
const artworks = [
  ["panel-reeds-blue", scene("panel", "reeds", 37, HUES.blue)],
  ["panel-reeds-sage", scene("panel", "reeds", 71, HUES.sage)],
  ["panel-wires-teal", scene("panel", "wires", 23, HUES.teal)],
  ["panel-boats-teal", scene("panel", "boats", 29, HUES.teal)],
  ["panel-mountains-blue", scene("panel", "mountains", 31, HUES.blue)],
  ["band-reeds-teal", scene("band", "reeds", 67, HUES.teal)],
  ["band-wires-sage", scene("band", "wires", 53, HUES.sage)],
  ["band-boats-blue", scene("band", "boats", 83, HUES.blue)],
  ["band-mountains-sage", scene("band", "mountains", 59, HUES.sage)],
];

await mkdir(OUT, { recursive: true });
for (const [name, markup] of artworks) {
  const png = await sharp(Buffer.from(markup))
    .extract({ left: PAD, top: PAD, width: W, height: H })
    // An indexed palette roughly halves the final card: the renderer re-encodes as truecolor, and
    // fewer distinct colors compress far better. Grain is the other cost; keep it coarse and light.
    .png({ compressionLevel: 9, effort: 10, palette: true, colours: 256, dither: 0 })
    .toBuffer();
  await writeFile(join(OUT, `${name}.png`), png);
  console.log(`${name}.png ${Math.round(png.length / 1024)} KB`);
}
