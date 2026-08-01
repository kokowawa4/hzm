/**
 * Imports your own photography into public/media.
 *
 *   1. Drop your images into an `incoming/` folder at the repo root.
 *   2. node scripts/import-assets.mjs
 *
 * Naming: if a file is already called `hero-building.png` (any extension) it is
 * matched by name. Otherwise files are taken in alphabetical order and mapped
 * to the slots below — so `1.png … 7.png` works fine.
 *
 * Each image is cropped from the centre to the aspect the layout expects, then
 * written as an optimised JPEG under the filename `lib/media/registry.ts`
 * imports. No code changes are needed afterwards.
 */

import sharp from 'sharp';
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, parse } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const IN = join(ROOT, 'incoming');
const OUT = join(ROOT, 'public', 'media');

/** Order matters — it is the fallback mapping for unnamed files. */
const SLOTS = [
  { key: 'hero-building', w: 2400, h: 1350, note: 'hero — building, dark space on one side' },
  { key: 'hero-city', w: 2400, h: 1350, note: 'hero — distant skyline, blurred' },
  { key: 'service-av', w: 1200, h: 1600, note: 'AV Solutions' },
  { key: 'service-smart-home', w: 1200, h: 1600, note: 'Smart Home' },
  { key: 'service-control', w: 1200, h: 1600, note: 'Control Systems' },
  { key: 'service-low-current', w: 1200, h: 1600, note: 'Low Current' },
  { key: 'atoz-blueprint', w: 2400, h: 1350, note: 'A-to-Z background' },
];

const EXT = /\.(png|jpe?g|webp|avif|tiff?)$/i;

let files;
try {
  files = (await readdir(IN)).filter((f) => EXT.test(f)).sort();
} catch {
  console.error(`No "incoming/" folder found.\n\n  mkdir incoming   # then put your images in it\n`);
  process.exit(1);
}

if (!files.length) {
  console.error('"incoming/" is empty — add your images and run again.');
  process.exit(1);
}

await mkdir(OUT, { recursive: true });

const byName = new Map(files.map((f) => [parse(f).name.toLowerCase(), f]));
const unnamed = files.filter((f) => !SLOTS.some((s) => s.key === parse(f).name.toLowerCase()));
let cursor = 0;
let done = 0;

for (const slot of SLOTS) {
  const source = byName.get(slot.key) ?? unnamed[cursor++];
  if (!source) {
    console.log(`  – ${slot.key.padEnd(20)} no image supplied, keeping existing`);
    continue;
  }

  try {
    const out = await sharp(join(IN, source))
      // `cover` crops rather than squashes; the centre of these compositions is
      // always the subject, so a centre crop is the safe default.
      .resize(slot.w, slot.h, { fit: 'cover', position: 'centre' })
      .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
      .toBuffer();

    await writeFile(join(OUT, `${slot.key}.jpg`), out);
    console.log(
      `  ✓ ${slot.key.padEnd(20)} ← ${source.padEnd(24)} ${slot.w}×${slot.h}  ${(out.length / 1024).toFixed(0)} KB`,
    );
    done += 1;
  } catch (err) {
    console.log(`  ✗ ${slot.key.padEnd(20)} ← ${source} — ${err.message}`);
  }
}

console.log(`\n${done}/${SLOTS.length} imported. Restart the dev server.`);
if (done < SLOTS.length) {
  console.log('\nSlots and what belongs in them:');
  SLOTS.forEach((s, i) => console.log(`  ${i + 1}. ${s.key.padEnd(20)} ${s.note}`));
}
