/**
 * Downloads the cinematic renders generated for this project and writes them
 * into public/media with the filenames the media registry expects.
 *
 *   node scripts/fetch-renders.mjs
 *
 * These were generated during the first delivery but could not be committed:
 * the build environment's egress policy blocks the CDN that serves them. An
 * ordinary machine has no such restriction, so this runs fine locally.
 *
 * Sources are PNG; they are converted to optimised JPEG here because that is
 * what `lib/media/registry.ts` imports. Change both together if you'd rather
 * keep another format.
 */

import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'media');
const BASE = 'https://d8j0ntlcm91z4.cloudfront.net/user_3DsEUObKjLvJYh09vsufJ8oe9QD';

const RENDERS = [
  ['hero-building', 'hf_20260801_040937_6d673968-07b9-4bf9-94a0-3d52c0522ba1.png'],
  ['hero-city', 'hf_20260801_040946_c95e7b87-eca6-456e-823b-03c2804ccbeb.png'],
  ['service-av', 'hf_20260801_040949_2bdd27e4-1680-4b51-9c7f-70409655eb84.png'],
  ['service-smart-home', 'hf_20260801_040958_1706b46c-0f7b-4615-9e19-9a770998e805.png'],
  ['service-control', 'hf_20260801_041002_0bd6b8fe-01a5-402f-83de-3c9ff68c67df.png'],
  ['service-low-current', 'hf_20260801_041013_75564efb-9c88-43ed-902c-e0f3596ab8be.png'],
  ['atoz-blueprint', 'hf_20260801_041016_0238684d-13da-4806-948b-4836488e27c3.png'],
];

await mkdir(OUT, { recursive: true });

let ok = 0;
for (const [name, file] of RENDERS) {
  const url = `${BASE}/${file}`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const png = Buffer.from(await res.arrayBuffer());
    const jpg = await sharp(png)
      .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
      .toBuffer();

    await writeFile(join(OUT, `${name}.jpg`), jpg);
    const { width, height } = await sharp(jpg).metadata();
    console.log(`  ✓ ${name}.jpg  ${width}×${height}  ${(jpg.length / 1024).toFixed(0)} KB`);
    ok += 1;
  } catch (err) {
    console.log(`  ✗ ${name}  — ${err.message}`);
  }
}

console.log(
  ok === RENDERS.length
    ? `\nAll ${ok} renders in place. Restart the dev server.`
    : `\n${ok}/${RENDERS.length} downloaded. Anything that failed still has its authored placeholder — ` +
      `re-download it by hand from the Higgsfield dashboard and save it under the name above.`,
);
