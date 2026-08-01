/**
 * Walks the prototype and captures the motion at fixed scroll offsets.
 *
 *   node scripts/shots.mjs [outDir] [--reduced]
 *
 * Scroll is driven by wheel events rather than window.scrollTo so Lenis and
 * every ScrollTrigger see the same interpolated positions a real visitor
 * produces — jumping the scroll position would skip the scrub entirely.
 */

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const OUT = process.argv[2] ?? '/tmp/shots';
const REDUCED = process.argv.includes('--reduced');
const URL = 'http://localhost:3000/';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

/** Fractions of total scrollable height to capture. */
const STOPS = [0, 0.06, 0.13, 0.22, 0.3, 0.4, 0.5, 0.6, 0.68, 0.78, 0.88, 0.96];

const wait = (page, ms) => page.waitForTimeout(ms);

async function scrollTo(page, target) {
  // Nudge in wheel-sized steps until we land, then let the scrub settle.
  for (let i = 0; i < 400; i += 1) {
    const current = await page.evaluate(() => window.scrollY);
    const delta = target - current;
    if (Math.abs(delta) < 8) break;
    await page.mouse.wheel(0, Math.max(-900, Math.min(900, delta)));
    await wait(page, 16);
  }
  await wait(page, 900);
}

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });

for (const vp of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    reducedMotion: REDUCED ? 'reduce' : 'no-preference',
    hasTouch: vp.name === 'mobile',
    isMobile: vp.name === 'mobile',
  });
  const page = await context.newPage();

  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto(URL, { waitUntil: 'networkidle' });

  const tag = `${vp.name}${REDUCED ? '-reduced' : ''}`;

  if (!REDUCED) {
    // The intro, sampled while it runs.
    await page.reload({ waitUntil: 'domcontentloaded' });
    for (const ms of [280, 700, 1250, 1800, 2350, 3200]) {
      await page.waitForTimeout(ms === 280 ? 280 : 0);
      if (ms !== 280) await page.waitForTimeout(0);
      await page.screenshot({ path: `${OUT}/${tag}-intro-${ms}.png` });
      await page.waitForTimeout(ms === 280 ? 420 : 550);
    }
    await page.waitForTimeout(1500);
  }

  const height = await page.evaluate(() => document.body.scrollHeight - window.innerHeight);
  console.log(`${tag}: scrollable ${height}px`);

  for (const stop of STOPS) {
    await scrollTo(page, Math.round(height * stop));
    await page.screenshot({ path: `${OUT}/${tag}-${String(Math.round(stop * 100)).padStart(3, '0')}.png` });
  }

  if (errors.length) {
    console.log(`\n${tag} console errors:`);
    errors.slice(0, 12).forEach((e) => console.log('  ', e));
  } else {
    console.log(`${tag}: no console errors`);
  }

  await context.close();
}

await browser.close();
console.log('Shots →', OUT);
