/**
 * Authors the site's image plates as vector compositions and rasterises them.
 *
 * These are deliberate architectural compositions in the MPE palette, not stock
 * photography — dark ground, structured geometry, champagne-gold light. They are
 * committed as real files so `next/image` optimisation, blur placeholders and
 * layout all behave exactly as they will with final photography.
 *
 * To swap in real renders: replace the files in public/media with the same
 * filenames. No code changes anywhere.
 *
 *   node scripts/generate-plates.mjs
 */

import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'media');

const INK = '#04060A';
const INK_2 = '#070B12';
const NAVY = '#0C1522';
const NAVY_2 = '#122033';
const GOLD = '#C9A96A';
const GOLD_HI = '#EFDCB4';
const GLASS = '#16283D';
const SCREEN = '#2C5A85';

/** Deterministic pseudo-random so rebuilds produce identical files. */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const round = (n) => Math.round(n * 100) / 100;

/* ── shared fragments ─────────────────────────────────────────────────────── */

function defs(extra = '') {
  return `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${INK}"/>
      <stop offset="55%" stop-color="${INK_2}"/>
      <stop offset="100%" stop-color="${NAVY}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="0.30"/>
      <stop offset="45%" stop-color="${GOLD}" stop-opacity="0.09"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coolGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${SCREEN}" stop-opacity="0.55"/>
      <stop offset="55%" stop-color="${SCREEN}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${SCREEN}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldEdge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="0"/>
      <stop offset="45%" stop-color="${GOLD_HI}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="vignette" cx="50%" cy="48%" r="72%">
      <stop offset="0%" stop-color="#000" stop-opacity="0"/>
      <stop offset="62%" stop-color="#000" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0.82"/>
    </radialGradient>
    ${extra}
  </defs>`;
}

/* ── hero: city backplate ─────────────────────────────────────────────────── */

function heroCity(w, h) {
  const rng = makeRng(20260801);
  const base = h * 0.78;
  let towers = '';
  let windows = '';

  for (let i = 0; i < 46; i += 1) {
    const tw = 26 + rng() * 96;
    const x = -60 + (i / 46) * (w + 120) + rng() * 30;
    const th = h * (0.1 + rng() * 0.34);
    const y = base - th;
    const tone = 0.1 + rng() * 0.16;
    towers += `<rect x="${round(x)}" y="${round(y)}" width="${round(tw)}" height="${round(th + 60)}" fill="${NAVY}" fill-opacity="${round(tone)}"/>`;

    // A restrained scatter of lit windows keeps the plate reading as a city
    // without turning into visual noise behind the headline.
    const cols = Math.max(1, Math.floor(tw / 22));
    const rows = Math.floor(th / 26);
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        if (rng() > 0.14) continue;
        windows += `<rect x="${round(x + 7 + c * 22)}" y="${round(y + 10 + r * 26)}" width="6" height="9" fill="${GOLD}" fill-opacity="${round(0.16 + rng() * 0.4)}"/>`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${defs()}
    <rect width="${w}" height="${h}" fill="url(#sky)"/>
    <ellipse cx="${w * 0.66}" cy="${base}" rx="${w * 0.5}" ry="${h * 0.34}" fill="url(#glow)" opacity="0.5"/>
    <g>${towers}</g>
    <g>${windows}</g>
    <rect y="${base - 40}" width="${w}" height="${h - base + 40}" fill="${INK}" opacity="0.55"/>
    <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  </svg>`;
}

/* ── hero: building plate ─────────────────────────────────────────────────── */

function heroBuilding(w, h) {
  const rng = makeRng(90210);

  // Three-quarter view: a bright front face on the left of the mass and a
  // darker receding side face on the right, sitting on a wet plaza.
  const groundY = h * 0.8;
  const frontL = w * 0.5;
  const frontR = w * 0.79;
  const frontTop = h * 0.2;
  const sideR = w * 0.97;
  const sideTop = h * 0.28;

  let grid = '';
  const floors = 11;
  const bays = 7;
  for (let f = 0; f < floors; f += 1) {
    for (let b = 0; b < bays; b += 1) {
      const cw = (frontR - frontL) / bays;
      const ch = (groundY - frontTop) / floors;
      const x = frontL + b * cw;
      const y = frontTop + f * ch;
      const lit = rng();
      const op = lit > 0.62 ? 0.34 + rng() * 0.34 : 0.05 + rng() * 0.07;
      grid += `<rect x="${round(x + 3)}" y="${round(y + 3)}" width="${round(cw - 6)}" height="${round(ch - 6)}" fill="${GOLD}" fill-opacity="${round(op)}"/>`;
    }
  }

  let sideGrid = '';
  for (let f = 0; f < floors; f += 1) {
    const t = f / floors;
    const yL = frontTop + (groundY - frontTop) * t;
    const yR = sideTop + (groundY - sideTop) * t;
    sideGrid += `<line x1="${round(frontR)}" y1="${round(yL)}" x2="${round(sideR)}" y2="${round(yR)}" stroke="${GOLD}" stroke-opacity="0.1" stroke-width="1.5"/>`;
  }

  // Distant massing behind the subject — without it the block floats and the
  // plate loses the depth the hero parallax is supposed to reveal.
  let backdrop = '';
  for (let i = 0; i < 24; i += 1) {
    const bw = 40 + rng() * 130;
    const x = -80 + (i / 24) * (w + 160) + rng() * 40;
    const bh = h * (0.12 + rng() * 0.3);
    backdrop += `<rect x="${round(x)}" y="${round(groundY - bh)}" width="${round(bw)}" height="${round(bh)}" fill="${NAVY}" fill-opacity="${round(0.14 + rng() * 0.14)}"/>`;
    const rows = Math.floor(bh / 30);
    for (let r = 0; r < rows; r += 1) {
      if (rng() > 0.2) continue;
      backdrop += `<rect x="${round(x + 8 + rng() * (bw - 20))}" y="${round(groundY - bh + 12 + r * 30)}" width="4" height="6" fill="${GOLD}" fill-opacity="${round(0.1 + rng() * 0.3)}"/>`;
    }
  }

  // Horizontal haze bands: cheap, and they do most of the atmospheric work.
  let haze = '';
  for (let i = 0; i < 5; i += 1) {
    const y = groundY - h * (0.06 + i * 0.13);
    haze += `<rect y="${round(y)}" width="${w}" height="${round(h * 0.09)}" fill="${NAVY_2}" fill-opacity="${round(0.09 - i * 0.014)}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${defs(`
      <linearGradient id="front" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${GLASS}" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${INK_2}"/>
      </linearGradient>
      <linearGradient id="side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${NAVY_2}"/>
        <stop offset="100%" stop-color="${INK}"/>
      </linearGradient>
      <linearGradient id="plaza" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${NAVY}" stop-opacity="0.75"/>
        <stop offset="100%" stop-color="${INK}"/>
      </linearGradient>`)}

    <rect width="${w}" height="${h}" fill="url(#sky)"/>
    <ellipse cx="${w * 0.7}" cy="${groundY * 0.86}" rx="${w * 0.44}" ry="${h * 0.42}" fill="url(#glow)"/>
    <g>${backdrop}</g>
    <g>${haze}</g>

    <!-- receding side face -->
    <polygon points="${round(frontR)},${round(frontTop)} ${round(sideR)},${round(sideTop)} ${round(sideR)},${round(groundY)} ${round(frontR)},${round(groundY)}" fill="url(#side)"/>
    <g>${sideGrid}</g>

    <!-- front glass face -->
    <rect x="${round(frontL)}" y="${round(frontTop)}" width="${round(frontR - frontL)}" height="${round(groundY - frontTop)}" fill="url(#front)"/>
    <g>${grid}</g>

    <!-- structural edges -->
    <line x1="${round(frontL)}" y1="${round(frontTop)}" x2="${round(frontL)}" y2="${round(groundY)}" stroke="${GOLD}" stroke-opacity="0.4" stroke-width="2"/>
    <line x1="${round(frontR)}" y1="${round(frontTop)}" x2="${round(frontR)}" y2="${round(groundY)}" stroke="${GOLD}" stroke-opacity="0.28" stroke-width="2"/>
    <line x1="${round(frontL)}" y1="${round(frontTop)}" x2="${round(frontR)}" y2="${round(frontTop)}" stroke="url(#goldEdge)" stroke-width="2.5"/>

    <!-- wet plaza + reflection -->
    <rect y="${round(groundY)}" width="${w}" height="${round(h - groundY)}" fill="url(#plaza)"/>
    <g opacity="0.2" transform="translate(0 ${round(groundY * 2)}) scale(1 -1)">
      <rect x="${round(frontL)}" y="${round(groundY - (groundY - frontTop) * 0.4)}" width="${round(frontR - frontL)}" height="${round((groundY - frontTop) * 0.4)}" fill="${GOLD}" fill-opacity="0.16"/>
    </g>
    <rect y="${round(groundY - 1)}" width="${w}" height="2" fill="${GOLD}" fill-opacity="0.14"/>

    <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  </svg>`;
}

/* ── A-to-Z: blueprint environment ───────────────────────────────────────── */

function blueprint(w, h) {
  const rng = makeRng(4242);
  let lines = '';

  // Isometric field — two axis families at ±30°, sparse enough to stay ambient.
  for (let i = -20; i < 60; i += 1) {
    const x = i * (w / 34);
    lines += `<line x1="${round(x)}" y1="0" x2="${round(x + h * 0.577)}" y2="${h}" stroke="${GOLD}" stroke-opacity="${round(0.02 + rng() * 0.035)}" stroke-width="1"/>`;
    lines += `<line x1="${round(x)}" y1="0" x2="${round(x - h * 0.577)}" y2="${h}" stroke="${GOLD}" stroke-opacity="${round(0.015 + rng() * 0.03)}" stroke-width="1"/>`;
  }

  let boxes = '';
  for (let i = 0; i < 7; i += 1) {
    const bw = 120 + rng() * 260;
    const bh = bw * (0.5 + rng() * 0.3);
    const x = rng() * (w - bw);
    const y = rng() * (h - bh);
    const d = bw * 0.28;
    boxes += `<g stroke="${GOLD}" stroke-opacity="${round(0.07 + rng() * 0.08)}" fill="none" stroke-width="1.25">
      <rect x="${round(x)}" y="${round(y)}" width="${round(bw)}" height="${round(bh)}"/>
      <rect x="${round(x + d)}" y="${round(y - d * 0.6)}" width="${round(bw)}" height="${round(bh)}"/>
      <line x1="${round(x)}" y1="${round(y)}" x2="${round(x + d)}" y2="${round(y - d * 0.6)}"/>
      <line x1="${round(x + bw)}" y1="${round(y)}" x2="${round(x + bw + d)}" y2="${round(y - d * 0.6)}"/>
      <line x1="${round(x + bw)}" y1="${round(y + bh)}" x2="${round(x + bw + d)}" y2="${round(y + bh - d * 0.6)}"/>
    </g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${defs()}
    <rect width="${w}" height="${h}" fill="${INK}"/>
    <ellipse cx="${w * 0.5}" cy="${h * 0.5}" rx="${w * 0.5}" ry="${h * 0.6}" fill="url(#glow)" opacity="0.35"/>
    <g>${lines}</g>
    <g>${boxes}</g>
    <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  </svg>`;
}

/* ── services: interior plates ───────────────────────────────────────────── */

/** Perspective interior shell shared by the AV and smart-home plates. */
function room(w, h, { vpY }) {
  const inset = w * 0.17;
  return `
    <rect width="${w}" height="${h}" fill="${INK}"/>
    <!-- back wall -->
    <rect x="${round(inset)}" y="${round(vpY - h * 0.2)}" width="${round(w - inset * 2)}" height="${round(h * 0.42)}" fill="${INK_2}"/>
    <!-- ceiling -->
    <polygon points="0,0 ${w},0 ${round(w - inset)},${round(vpY - h * 0.2)} ${round(inset)},${round(vpY - h * 0.2)}" fill="${INK}"/>
    <!-- floor -->
    <polygon points="0,${h} ${w},${h} ${round(w - inset)},${round(vpY + h * 0.22)} ${round(inset)},${round(vpY + h * 0.22)}" fill="${INK_2}"/>
    <!-- side walls -->
    <polygon points="0,0 ${round(inset)},${round(vpY - h * 0.2)} ${round(inset)},${round(vpY + h * 0.22)} 0,${h}" fill="${NAVY}" fill-opacity="0.5"/>
    <polygon points="${w},0 ${round(w - inset)},${round(vpY - h * 0.2)} ${round(w - inset)},${round(vpY + h * 0.22)} ${w},${h}" fill="${NAVY}" fill-opacity="0.34"/>`;
}

function serviceAv(w, h) {
  const vpY = h * 0.46;
  const sx = w * 0.24;
  const sw = w * 0.52;
  const sy = vpY - h * 0.14;
  const sh = h * 0.2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${defs(`<radialGradient id="screen" cx="42%" cy="38%" r="78%">
      <stop offset="0%" stop-color="#3C6E9C"/>
      <stop offset="45%" stop-color="${SCREEN}" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#0A1B2B"/>
    </radialGradient>
    <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${SCREEN}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${SCREEN}" stop-opacity="0"/>
    </linearGradient>`)}
    ${room(w, h, { vpY })}

    <ellipse cx="${round(w / 2)}" cy="${round(sy + sh / 2)}" rx="${round(sw)}" ry="${round(sh * 2.4)}" fill="url(#coolGlow)"/>
    <rect x="${round(sx)}" y="${round(sy)}" width="${round(sw)}" height="${round(sh)}" fill="url(#screen)"/>
    <rect x="${round(sx)}" y="${round(sy)}" width="${round(sw)}" height="${round(sh)}" fill="none" stroke="${GOLD}" stroke-opacity="0.22" stroke-width="1.5"/>

    <!-- light spilling from the screen onto the floor, as a widening trapezoid -->
    <polygon points="${round(sx)},${round(sy + sh)} ${round(sx + sw)},${round(sy + sh)} ${round(sx + sw * 1.5)},${h} ${round(sx - sw * 0.5)},${h}" fill="url(#spill)"/>

    <!-- gold cove strips along the ceiling break -->
    <rect x="${round(w * 0.17)}" y="${round(vpY - h * 0.205)}" width="${round(w * 0.66)}" height="2.5" fill="url(#goldEdge)"/>
    <rect x="${round(w * 0.06)}" y="${round(h * 0.12)}" width="3" height="${round(h * 0.3)}" fill="${GOLD}" fill-opacity="0.2"/>
    <rect x="${round(w * 0.94)}" y="${round(h * 0.12)}" width="3" height="${round(h * 0.3)}" fill="${GOLD}" fill-opacity="0.14"/>

    <!-- seating silhouettes -->
    <rect x="${round(w * 0.2)}" y="${round(h * 0.72)}" width="${round(w * 0.26)}" height="${round(h * 0.1)}" rx="10" fill="${INK}"/>
    <rect x="${round(w * 0.54)}" y="${round(h * 0.72)}" width="${round(w * 0.26)}" height="${round(h * 0.1)}" rx="10" fill="${INK}"/>
    <rect x="${round(w * 0.2)}" y="${round(h * 0.715)}" width="${round(w * 0.6)}" height="2" fill="${GOLD}" fill-opacity="0.1"/>

    <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  </svg>`;
}

function serviceSmartHome(w, h) {
  const rng = makeRng(777);
  const vpY = h * 0.48;
  let mullions = '';
  let cityDots = '';
  const gx = w * 0.2;
  const gw = w * 0.6;
  const gy = h * 0.24;
  const gh = h * 0.36;

  for (let i = 1; i < 5; i += 1) {
    mullions += `<line x1="${round(gx + (gw / 5) * i)}" y1="${round(gy)}" x2="${round(gx + (gw / 5) * i)}" y2="${round(gy + gh)}" stroke="${INK}" stroke-width="4"/>`;
  }
  for (let i = 0; i < 130; i += 1) {
    cityDots += `<rect x="${round(gx + rng() * gw)}" y="${round(gy + gh * 0.35 + rng() * gh * 0.6)}" width="3" height="4" fill="${GOLD}" fill-opacity="${round(0.15 + rng() * 0.45)}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${defs(`<linearGradient id="pane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0A1420"/>
      <stop offset="100%" stop-color="#111E2E"/>
    </linearGradient>`)}
    ${room(w, h, { vpY })}

    <rect x="${round(gx)}" y="${round(gy)}" width="${round(gw)}" height="${round(gh)}" fill="url(#pane)"/>
    <g>${cityDots}</g>
    <g>${mullions}</g>
    <rect x="${round(gx)}" y="${round(gy)}" width="${round(gw)}" height="${round(gh)}" fill="none" stroke="${GOLD}" stroke-opacity="0.16" stroke-width="1.5"/>

    <!-- concealed linear light above the glazing -->
    <rect x="${round(gx - 20)}" y="${round(gy - 12)}" width="${round(gw + 40)}" height="3" fill="url(#goldEdge)"/>
    <ellipse cx="${round(w / 2)}" cy="${round(gy)}" rx="${round(gw * 0.7)}" ry="${round(h * 0.1)}" fill="url(#glow)" opacity="0.7"/>

    <!-- furniture silhouettes -->
    <rect x="${round(w * 0.16)}" y="${round(h * 0.7)}" width="${round(w * 0.44)}" height="${round(h * 0.08)}" rx="8" fill="${INK}"/>
    <rect x="${round(w * 0.66)}" y="${round(h * 0.68)}" width="${round(w * 0.18)}" height="${round(h * 0.11)}" rx="8" fill="${INK}"/>
    <rect x="${round(w * 0.16)}" y="${round(h * 0.86)}" width="${round(w * 0.68)}" height="2" fill="${GOLD}" fill-opacity="0.09"/>

    <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  </svg>`;
}

function serviceControl(w, h) {
  const px = w * 0.18;
  const pw = w * 0.64;
  const py = h * 0.28;
  const ph = h * 0.4;
  let ui = '';

  for (let i = 0; i < 5; i += 1) {
    ui += `<rect x="${round(px + pw * 0.09)}" y="${round(py + ph * (0.2 + i * 0.13))}" width="${round(pw * (0.5 - i * 0.06))}" height="3" fill="${GOLD}" fill-opacity="${round(0.5 - i * 0.07)}"/>`;
  }
  for (let i = 0; i < 3; i += 1) {
    ui += `<circle cx="${round(px + pw * 0.78)}" cy="${round(py + ph * (0.26 + i * 0.2))}" r="${round(pw * 0.045)}" fill="none" stroke="${SCREEN}" stroke-opacity="0.7" stroke-width="2"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${defs(`<linearGradient id="stone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${INK_2}"/>
      <stop offset="50%" stop-color="#0B111A"/>
      <stop offset="100%" stop-color="${INK}"/>
    </linearGradient>
    <linearGradient id="panelFace" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0E1B29"/>
      <stop offset="100%" stop-color="#060B12"/>
    </linearGradient>`)}

    <rect width="${w}" height="${h}" fill="url(#stone)"/>
    <g stroke="${NAVY}" stroke-width="2" opacity="0.5">
      <line x1="0" y1="${round(h * 0.16)}" x2="${w}" y2="${round(h * 0.16)}"/>
      <line x1="0" y1="${round(h * 0.82)}" x2="${w}" y2="${round(h * 0.82)}"/>
    </g>

    <ellipse cx="${round(w / 2)}" cy="${round(py + ph / 2)}" rx="${round(pw)}" ry="${round(ph * 1.1)}" fill="url(#coolGlow)" opacity="0.75"/>

    <rect x="${round(px - 10)}" y="${round(py - 10)}" width="${round(pw + 20)}" height="${round(ph + 20)}" rx="14" fill="#0A1119"/>
    <rect x="${round(px - 10)}" y="${round(py - 10)}" width="${round(pw + 20)}" height="${round(ph + 20)}" rx="14" fill="none" stroke="${GOLD}" stroke-opacity="0.45" stroke-width="2"/>
    <rect x="${round(px)}" y="${round(py)}" width="${round(pw)}" height="${round(ph)}" rx="6" fill="url(#panelFace)"/>
    <g>${ui}</g>
    <rect x="${round(px)}" y="${round(py)}" width="${round(pw)}" height="${round(ph)}" rx="6" fill="none" stroke="${SCREEN}" stroke-opacity="0.35" stroke-width="1"/>
    <rect x="${round(px - 10)}" y="${round(py - 10)}" width="${round(pw + 20)}" height="3" fill="url(#goldEdge)"/>

    <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  </svg>`;
}

function serviceLowCurrent(w, h) {
  const rng = makeRng(31337);
  const rx = w * 0.16;
  const rw = w * 0.68;
  const ry = h * 0.12;
  const rh = h * 0.74;
  let units = '';
  let cables = '';

  const rows = 17;
  for (let i = 0; i < rows; i += 1) {
    const uy = ry + 12 + i * ((rh - 24) / rows);
    const uh = (rh - 24) / rows - 5;
    units += `<rect x="${round(rx + 14)}" y="${round(uy)}" width="${round(rw - 28)}" height="${round(uh)}" rx="2" fill="#0B131C"/>`;
    units += `<rect x="${round(rx + 14)}" y="${round(uy)}" width="${round(rw - 28)}" height="1" fill="${GOLD}" fill-opacity="0.08"/>`;
    const leds = 3 + Math.floor(rng() * 6);
    for (let l = 0; l < leds; l += 1) {
      const cool = rng() > 0.45;
      units += `<rect x="${round(rx + 30 + l * 16)}" y="${round(uy + uh * 0.42)}" width="4" height="4" rx="1" fill="${cool ? SCREEN : GOLD}" fill-opacity="${round(0.45 + rng() * 0.5)}"/>`;
    }
  }

  for (let i = 0; i < 9; i += 1) {
    const y0 = ry + 40 + rng() * (rh - 120);
    cables += `<path d="M ${round(rx)} ${round(y0)} C ${round(rx - 70)} ${round(y0 + 40)}, ${round(rx - 90)} ${round(y0 + 120)}, ${round(rx - 40)} ${round(rh + ry)}" fill="none" stroke="${NAVY_2}" stroke-opacity="${round(0.5 + rng() * 0.4)}" stroke-width="${round(3 + rng() * 4)}" stroke-linecap="round"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${defs()}
    <rect width="${w}" height="${h}" fill="${INK}"/>
    <ellipse cx="${round(w / 2)}" cy="${round(h * 0.5)}" rx="${round(w * 0.6)}" ry="${round(h * 0.5)}" fill="url(#coolGlow)" opacity="0.4"/>
    <g>${cables}</g>
    <rect x="${round(rx)}" y="${round(ry)}" width="${round(rw)}" height="${round(rh)}" rx="4" fill="#070C13" stroke="${NAVY_2}" stroke-width="2"/>
    <g>${units}</g>
    <rect x="${round(rx)}" y="${round(ry)}" width="${round(rw)}" height="2.5" fill="url(#goldEdge)"/>
    <rect width="${w}" height="${h}" fill="url(#vignette)"/>
  </svg>`;
}

/* ── pipeline ─────────────────────────────────────────────────────────────── */

/** Fine gaussian grain, composited soft-light so it reads as film, not noise. */
async function grainLayer(w, h) {
  return sharp({
    create: { width: w, height: h, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 7 } },
  })
    .png()
    .toBuffer();
}

async function render(name, svg, w, h, { blur = 0 } = {}) {
  let pipeline = sharp(Buffer.from(svg), { density: 96 });
  if (blur > 0) pipeline = pipeline.blur(blur);

  const base = await pipeline.png().toBuffer();
  const out = await sharp(base)
    .composite([{ input: await grainLayer(w, h), blend: 'soft-light' }])
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();

  await writeFile(join(OUT, `${name}.jpg`), out);
  console.log(`  ${name}.jpg  ${w}×${h}  ${(out.length / 1024).toFixed(0)} KB`);
}

const HERO_W = 2400;
const HERO_H = 1350;
const CARD_W = 1200;
const CARD_H = 1600;

await mkdir(OUT, { recursive: true });
console.log('Rendering plates →', OUT);

await render('hero-city', heroCity(HERO_W, HERO_H), HERO_W, HERO_H, { blur: 9 });
await render('hero-building', heroBuilding(HERO_W, HERO_H), HERO_W, HERO_H);
await render('atoz-blueprint', blueprint(HERO_W, HERO_H), HERO_W, HERO_H);
await render('service-av', serviceAv(CARD_W, CARD_H), CARD_W, CARD_H);
await render('service-smart-home', serviceSmartHome(CARD_W, CARD_H), CARD_W, CARD_H);
await render('service-control', serviceControl(CARD_W, CARD_H), CARD_W, CARD_H);
await render('service-low-current', serviceLowCurrent(CARD_W, CARD_H), CARD_W, CARD_H);

console.log('Done.');
