# MPE — Cinematic Website Prototype

First delivery: a working interactive prototype that establishes the motion
language before the rest of the site is built.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

---

## What is in this delivery

Six sequences, composed so the seams between them are part of the shot.

| # | Sequence | Where |
|---|---|---|
| 1 | Intro logo animation | `components/intro/IntroDirector.tsx` |
| 2 | Navigation entrance + compaction | `components/nav/Nav.tsx` |
| 3 | Hero — layered depth, masked headline | `components/hero/` |
| 4 | First-scroll transition | `components/hero/Hero.tsx` (scroll timeline) |
| 5 | DESIGN → SUPPLY → BUILD → SUPPORT | `components/process/Process.tsx` |
| 6 | Services transition (opening) | `components/services/Services.tsx` |

**Deliberately not built yet:** projects, project detail pages, shared-element
page transitions, partners rail, final CTA, forms, real CMS integration. The
architecture is shaped around them so they drop in without rework.

---

## The CMS boundary

Content is editable. Motion is not. This is enforced twice, because a
convention is not a boundary:

1. **Structurally** — `lib/content/schema.ts` contains no numeric field of any
   kind. No duration, delay, easing, offset, depth or colour. There is no shape
   an editor could use to reach a tween, even deliberately.
2. **By lint** — `eslint.config.mjs` forbids `lib/motion/**` from importing
   `lib/content/**`.

Every timing value in the site lives in `lib/motion/tokens.ts`.

### Swapping in a real CMS

Rewrite the body of `getContent()` in `lib/content/index.ts`. That is the whole
change — no component, stylesheet or timeline is touched.

```ts
export async function getContent(): Promise<SiteContent> {
  const raw = await sanity.fetch(HOMEPAGE_QUERY);
  return siteContentSchema.parse(mapSanity(raw));   // fails loudly at the edge
}
```

---

## Motion architecture

**Sticky, not pinned.** Every long sequence is a tall `[data-act]` container
with a `position: sticky` `[data-stage]` inside it. ScrollTrigger supplies
scrub progress only — it never pins. Pin-spacing rewrites layout on each
refresh, which fights Lenis and makes hand-offs jitter; sticky is resolved by
the compositor and does not.

**The hero → process seam.** The process section carries `margin-top: -100vh`,
so its sticky stage rises out from under the pinned hero as pure scrolling.
There is no transform on the seam, which is why it reads as one continuous shot
rather than two sections meeting.

**Entrance and scrub never share a property.** The entrance owns `clip-path` on
the outer layers; the scrubbed transition owns `transform` on the inner plates.
A visitor who scrolls mid-intro gets a slightly overlapped shot, not two tweens
fighting over one matrix.

**Where Three.js earns its place.** One canvas, in the hero
(`HeroCanvas.tsx`), drawing a real architectural volume in real space — two
draw calls of untextured lines, no post-processing. The push-in produces
genuine perspective shear and the light band travels in world space. Everything
photographic stays in DOM layers behind it. WebGL is dynamically imported, so
it never reaches the initial bundle.

**No spinner.** The intro holds at the hand-off frame if assets are still
decoding, and the mark keeps catching light until they arrive.

---

## Accessibility

Reduced motion is a real alternative, not a degraded one — and it is expressed
in **CSS**, not resolved by a timeline, so the composed layout holds even if no
JavaScript runs at all.

- Sticky stages become ordinary stacked sections; every sequence stays readable.
- The split headline keeps its accessible name (`aria-label` on the `h1`).
- The mobile menu traps focus: `inert` on the closed panel, and `inert` on
  `<main>` while it is open.
- Skip link is the first tab stop; focus rings are a visible gold hairline.
- The custom cursor mounts only on a fine pointer, desktop width, full motion —
  and only then is the native cursor hidden.

The pre-intro state is applied by a synchronous gate in `<head>`, and only when
the intro will actually run. A returning visitor, a reduced-motion visitor, or
anyone whose JavaScript never arrives gets a complete page rather than a hidden
one waiting on a script.

---

## Performance notes

Measured against the production build:

| Sequence | Median frame | p90 | Frames > 32ms |
|---|---|---|---|
| Services swaps | 16.7ms | 17.1ms | 0% |
| Process film | 23.5ms | 35.7ms | 18% |
| Hero → process | 24.0ms | 44.8ms | 27% |

The services sequence — no WebGL, no blur — holds a clean 60fps, and that is
the number validating the timeline architecture. The heavier figures come from
the hero and were measured in a container with **no GPU** (SwiftShader software
rasterization); a CPU profile attributes them almost entirely to native paint
rather than JavaScript. Re-measure on real hardware before treating them as
representative.

Two fixes came out of profiling and are worth knowing about:

- **Blur belongs on the line, not the character.** A per-character
  blur-to-sharp meant ~30 simultaneously filtered layers. `filter` is per-pixel
  and the compositor cannot cheat it. One filtered layer per line reads the
  same and costs two.
- **`backdrop-filter` is paid for at `opacity: 0`.** The nav backdrop kept
  blurring the region behind an invisible element across the whole first
  viewport. Gating it behind a `nav-compact` class cut total blocking time by
  about a quarter.

Also: scrubbed paths touch only `transform` / `opacity` / `clip-path`; Lenis
drives `gsap.ticker` so the page has one rAF loop; `will-change` is cleared on
completion; the hero canvas pauses via `IntersectionObserver` when offscreen.

---

## ⚠️ Placeholder assets — must be replaced

**The MPE logo in `components/brand/Mark.tsx` is a reconstruction**, rebuilt as
clean geometry from the reference artwork so the intro can stroke-draw and
assemble it. It is *not* the official MPE vector and must be replaced before
this goes anywhere near production. A replacement needs the same three face
paths and the same `data-mark-*` attributes.

**The image plates in `public/media/` are authored compositions**, generated by
`scripts/generate-plates.mjs` — deliberate architectural artwork in the brand
palette, not photography. Replace the files using the same filenames and
nothing in the code changes.

> Cinematic renders **were** generated for this delivery via the Higgsfield MCP
> tools, but the build environment's egress policy blocks the CDN that serves
> them, so they could not be committed from there. Any ordinary machine can
> fetch them:
>
> ```bash
> node scripts/fetch-renders.mjs
> ```
>
> That downloads all seven, converts them to optimised JPEG and drops them into
> `public/media/` under the right filenames. Restart the dev server afterwards.

---

## Layout

```
app/                    layout, page, tokens (globals.css)
components/
  brand/                the mark
  intro/                intro director + overlay
  nav/                  navigation, mobile menu
  hero/                 hero, WebGL canvas, line-work
  process/              A-to-Z sequence, schematics
  services/             pinned services sequence
  cursor/               desktop cursor
  ui/                   CTA, magnetic hook
  providers/            Lenis ↔ GSAP bridge
lib/
  motion/               tokens, capability detection, gsap registration
  content/              THE CMS SEAM — schema + adapter + data
  media/                media key → file registry
scripts/                plate generation, screenshot walker
```

## Scripts

```bash
node scripts/fetch-renders.mjs           # pull the cinematic renders into public/media
node scripts/generate-plates.mjs         # re-render the authored placeholder plates
node scripts/shots.mjs ./out             # walk the page, screenshot each beat
node scripts/shots.mjs ./out --reduced   # same, with prefers-reduced-motion
```
