/**
 * Lifts supplied partner logos off their white page.
 *
 *   1. Drop the files into `incoming/brands/`, named after the brand id used in
 *      lib/content/data/site.ts — crestron.png, control4.png, biamp.svg …
 *   2. node scripts/import-brands.mjs            # keeps brand colour
 *      node scripts/import-brands.mjs --mono     # reverses to white instead
 *
 * Manufacturer kits are drawn for print: a dark mark on a white page. Two things
 * are wrong with dropping one of those straight into a node — the page shows as
 * a rectangle, and however much padding the source carried decides how big the
 * logo looks. So every file is trimmed to its ink and the page is turned into
 * transparency.
 *
 * ── colour (default) ────────────────────────────────────────────────────────
 * Alpha comes from the *smallest* channel, not from luminance:
 *
 *     a = 1 - min(r,g,b)/255            c' = (c - (1-a)·255) / a
 *
 * which is the exact inverse of compositing over white. Pure red returns as
 * opaque red rather than 79% red; a pixel half way between red and white returns
 * as red at 50% alpha. Luminance would have flattened both, because it cannot
 * tell a light ink from a light blend of a dark one. The result composites
 * correctly over any background, so the node can be any colour it likes.
 *
 * Colour needs a light node behind it — that is the whole reason these logos are
 * navy and black in the first place. See .chip in Brands.module.css.
 *
 * ── --mono ──────────────────────────────────────────────────────────────────
 * Alpha from inverted luminance, colour channels forced white, normalised so the
 * darkest ink present reaches full opacity — otherwise Crestron's navy returns
 * at 84% while Bose's black returns at 100% and the wall reads as though some
 * partners mattered less. For dark nodes.
 */

import sharp from 'sharp';
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, parse } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const IN = join(ROOT, 'incoming', 'brands');
const OUT = join(ROOT, 'public', 'brands');

const MONO = process.argv.includes('--mono');

/**
 * Per-brand treatment, for the logos that do not survive a dark disc as drawn.
 *
 * A list rather than an automatic threshold on purpose — a logo silently
 * changing colour because someone re-exported it slightly darker is worse than
 * a list somebody has to read. Measured as WCAG contrast against the disc face
 * (#0b1119), alpha-weighted over the ink; below about 2.2 the mark is not there.
 *
 *   'white'     every pixel reversed to white. For marks that are one flat dark
 *               colour and have no coloured part worth keeping.
 *
 *   'lift'      hue and saturation kept, lightness raised until it reads. For a
 *               mark whose colour *is* the brand — Crestron's navy is the logo,
 *               so it becomes a lighter blue rather than white.
 *
 *   'greys'     desaturated ink turns white, saturated ink keeps its colour.
 *               This is the one that handles a two-part mark: Biamp's black
 *               wordmark reverses while its red dot stays red, KNX's grey N
 *               reverses while the green K and blue X stay, Logitech's wordmark
 *               reverses while the swirl keeps its colours. One rule, because
 *               all three are the same problem.
 */
const TREATMENT = {
  crestron: 'lift', // 1.66
  samsung: 'white', // 1.38
  biamp: 'greys', // 1.23
  knx: 'greys',
  logitech: 'greys',
};

/**
 * Ink whose channel spread is at or below this counts as neutral under 'greys'.
 *
 * Absolute spread (max − min out of 255), not saturation. Saturation is a ratio,
 * so a near-black with the faintest cast scores high on it: Biamp's wordmark is
 * about rgb(40,8,8), which is 0.8 saturated and was kept as "coloured" while
 * being visually black. It is 32 apart in absolute terms. Its red dot is over
 * 200 apart, KNX's greens and blues over 160, so nothing real sits near this.
 */
const NEUTRAL_CHROMA = 70;

/**
 * What a reversed mark is painted with. White unless a brand asks otherwise.
 *
 * Samsung's ellipse is rgb(0,48,144) — 1.51 contrast against the disc, so it
 * cannot keep its own colour, but flat white made it the loudest thing in the
 * section. A pale blue reads just as clearly and keeps the brand's hue.
 */
const REVERSE_INK = {
  samsung: [158, 203, 247],
};
const DEFAULT_INK = [255, 255, 255];

/** Target lightness for 'lift'. High enough to clear the disc, short of white so
 *  the hue is still legible as the brand's own. */
const LIFT_L = 0.62;

/** Keeps hue and saturation, raises lightness. Untouched if already light. */
function lift(r, g, b) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const mx = Math.max(R, G, B);
  const mn = Math.min(R, G, B);
  const l = (mx + mn) / 2;
  if (l >= LIFT_L) return [r, g, b];

  const d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (mx === R) h = ((G - B) / d) % 6;
    else if (mx === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
  }

  const c = (1 - Math.abs(2 * LIFT_L - 1)) * s;
  const x = c * (1 - Math.abs((h % 2) - 1));
  const m = LIFT_L - c / 2;
  const seg = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ][Math.floor(((h % 6) + 6) % 6)];
  return seg.map((v) => Math.round(clamp01(v + m) * 255));
}

/**
 * Longest edge of the exported asset. Deliberately *not* letterboxed to a fixed
 * frame: padding a square mark out to a wide box would leave the CSS `contain`
 * fitting the padding rather than the logo, and every square logo would come out
 * half the size of every wordmark. Natural aspect, and the node decides.
 */
const LONG_EDGE = 480;

/** Anything this close to white in the source is treated as page, not mark. */
const PAGE_CUTOFF = 246;

/**
 * Alpha below this fraction is clamped away.
 *
 * Not every supplied file is on a pure white page — some are exports at 235–245
 * grey. A hard cutoff leaves those a few points of alpha, which is invisible on
 * one pixel and a distinctly lighter rectangle across the thousands of them that
 * make up a logo's background. The toe costs nothing at the edges, where alpha
 * crosses this range within a pixel or two.
 */
const TOE = 0.14;

const EXT = /\.(png|jpe?g|webp|avif|tiff?|svg)$/i;

const clamp01 = (n) => Math.min(Math.max(n, 0), 1);

let files;
try {
  files = (await readdir(IN)).filter((f) => EXT.test(f)).sort();
} catch {
  console.error(
    `No "incoming/brands/" folder found.\n\n  mkdir -p incoming/brands   # then put the logo files in it\n`,
  );
  process.exit(1);
}

if (!files.length) {
  console.error('"incoming/brands/" is empty — add the logo files and run again.');
  process.exit(1);
}

await mkdir(OUT, { recursive: true });
console.log(MONO ? 'Reversing to white.\n' : 'Keeping brand colour.\n');

for (const file of files) {
  const id = parse(file).name.toLowerCase().replace(/\s+/g, '-');
  const treatment = MONO ? 'white' : (TREATMENT[id] ?? 'colour');
  const mono = treatment === 'white';
  const ink = REVERSE_INK[id] ?? DEFAULT_INK;

  try {
    /*
     * Flatten to its own buffer before anything else touches the image.
     *
     * sharp runs its operations in a fixed pipeline order, not in call order,
     * and `trim` comes before `flatten` in that order. Chained together, a PNG
     * with a transparent background was being trimmed against white while it was
     * still transparent — nothing matched, so nothing was cropped and the logo
     * arrived as a small mark adrift in a 16:9 canvas. Forcing the flatten to
     * finish first is the only way to guarantee trim sees a white page.
     *
     * Density matters only for SVG sources; raster input ignores it.
     */
    const flattened = await sharp(join(IN, file), { density: 600 })
      .flatten({ background: '#ffffff' })
      .png()
      .toBuffer();

    // Trim against white specifically — `trim()` samples the top-left pixel,
    // which is the page on every one of these files.
    const { data, info } = await sharp(flattened)
      .trim({ background: '#ffffff', threshold: 12 })
      .resize(LONG_EDGE, LONG_EDGE, { fit: 'inside', withoutEnlargement: false })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = info.width * info.height;
    const ch = info.channels;
    const rgba = Buffer.alloc(pixels * 4);

    /* Only the reversing paths need to know how dark the darkest ink is — the
       colour path is an exact inverse and must not be rescaled. Under 'greys'
       only the neutral pixels are being reversed, so only those set the range. */
    let darkest = 255;
    if (mono || treatment === 'greys') {
      for (let i = 0; i < pixels; i += 1) {
        const r = data[i * ch];
        const g = data[i * ch + 1];
        const b = data[i * ch + 2];
        if (treatment === 'greys' && Math.max(r, g, b) - Math.min(r, g, b) > NEUTRAL_CHROMA) continue;
        const lum = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
        if (lum < darkest) darkest = lum;
      }
    }
    const range = Math.max(PAGE_CUTOFF - darkest, 1);

    for (let i = 0; i < pixels; i += 1) {
      const r = data[i * ch];
      const g = data[i * ch + 1];
      const b = data[i * ch + 2];

      if (mono) {
        const lum = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
        const raw = clamp01((PAGE_CUTOFF - lum) / range);
        const a = raw <= TOE ? 0 : (raw - TOE) / (1 - TOE);

        rgba[i * 4] = ink[0];
        rgba[i * 4 + 1] = ink[1];
        rgba[i * 4 + 2] = ink[2];
        rgba[i * 4 + 3] = Math.round(a * 255);
        continue;
      }

      /*
       * Neutral ink under 'greys' takes the reversing path, not the colour one.
       *
       * The colour path derives alpha by unmixing white, which reads a mid grey
       * as "black at 34% coverage" — true of the ink, but once that pixel is
       * forced to white it comes back as white at 34%, and KNX's grey N all but
       * disappeared. Coverage has to come from how dark it is instead, on the
       * same normalised ramp the fully reversed logos use.
       */
      if (treatment === 'greys' && Math.max(r, g, b) - Math.min(r, g, b) <= NEUTRAL_CHROMA) {
        const lum = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
        const rawN = clamp01((PAGE_CUTOFF - lum) / range);
        const aN = rawN <= TOE ? 0 : (rawN - TOE) / (1 - TOE);
        rgba[i * 4] = ink[0];
        rgba[i * 4 + 1] = ink[1];
        rgba[i * 4 + 2] = ink[2];
        rgba[i * 4 + 3] = Math.round(aN * 255);
        continue;
      }

      const min = Math.min(r, g, b);
      const raw = min >= PAGE_CUTOFF ? 0 : clamp01(1 - min / 255);
      const a = raw <= TOE ? 0 : (raw - TOE) / (1 - TOE);

      if (a <= 0) {
        rgba[i * 4 + 3] = 0;
        continue;
      }

      // Undo the white the page contributed, so the ink comes back at full
      // strength instead of washed toward the paper it was printed on.
      const unmix = (c) => Math.round(clamp01((c / 255 - (1 - a)) / a) * 255);
      let R = unmix(r);
      let G = unmix(g);
      let B = unmix(b);

      if (treatment === 'lift') {
        [R, G, B] = lift(R, G, B);
      }

      rgba[i * 4] = R;
      rgba[i * 4 + 1] = G;
      rgba[i * 4 + 2] = B;
      rgba[i * 4 + 3] = Math.round(a * 255);
    }

    const png = await sharp(rgba, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .png({ compressionLevel: 9 })
      .toBuffer();

    await writeFile(join(OUT, `${id}.png`), png);
    console.log(
      `  ✓ ${id.padEnd(16)} ← ${file.padEnd(24)} ${(png.length / 1024).toFixed(0).padStart(3)} KB` +
        (treatment !== 'colour' && !MONO ? `   ${treatment}` : ''),
    );
  } catch (err) {
    console.log(`  ✗ ${id.padEnd(16)} ← ${file} — ${err.message}`);
  }
}

console.log(`\nWritten to public/brands/. Add the path to the matching entry in
lib/content/data/site.ts, for example:

  { id: 'crestron', name: 'Crestron', mark: 'CR', logo: '/brands/crestron.png' },
`);
