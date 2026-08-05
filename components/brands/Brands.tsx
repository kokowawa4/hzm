'use client';

/**
 * Partners — the platforms MPE builds on, orbiting a particle dome.
 *
 * Composition: three rings anchored to the bottom edge and pushed half below
 * it, so the section is a horizon with a dome rising through it. Partner marks
 * ride the arcs, setting behind the horizon on one side and rising on the other.
 *
 * Each brand is placed on its ring twice, 180° apart. That is what lets a full
 * revolution run without ever hiding a partner: the copy going down is the copy
 * coming up, and since the visible arc is a little under half the circle the two
 * are never in frame together. The mirrors are `aria-hidden`, so the section is
 * still read aloud as seven partners rather than fourteen.
 *
 * Division of labour: the revolution is CSS keyframes on `transform`, which the
 * compositor runs without waking JavaScript; GSAP owns only the entrance, fired
 * once when the section is reached. There is no scrubbed timeline here on
 * purpose — this is the exhale after three pinned acts, and it needs to keep
 * moving while the reader has stopped.
 */

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useGSAP } from '@gsap/react';

import { gsap, promoteFor } from '@/lib/motion/gsap';
import { EASE, ORBIT, STAGGER } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';
import type { Brand, Brands as BrandsContent } from '@/lib/content/schema';
import s from './Brands.module.css';

// Never in the initial bundle; fetched only where it is going to run.
const BrandDome = dynamic(() => import('./BrandDome'), { ssr: false });

/**
 * Ring geometry — layout, not motion, so it lives here rather than in the
 * motion tokens.
 *
 * Diameters are multiples of `--sky`, the one number the whole section is sized
 * from; the outermost stays under 2× so its apex never crosses the top edge and
 * clips a node. `span` is the arc a ring's marks are spread across at rest and
 * `phase` rotates that spread — tuned so the opening frame holds every partner
 * above the horizon with no two nodes within a diameter of each other. The
 * mirrored copies occupy the other half of each circle.
 */
const RINGS = [
  { size: 'calc(var(--sky) * 1.06)', span: 90, phase: -5 },
  { size: 'calc(var(--sky) * 1.48)', span: 90, phase: -25 },
  { size: 'calc(var(--sky) * 1.80)', span: 110, phase: 2 },
];

/**
 * Optical size corrections, by brand id.
 *
 * The logo box is wider than it is tall, so a wide mark hits the width bound
 * long before a square one hits the height bound and ends up reading smaller
 * beside it — Samsung's ellipse is 2.9:1 and lands about a fifth short. This is
 * layout, not content: the schema carries no numbers by design, and a scale
 * factor is exactly the kind of value the CMS must never be able to reach.
 */
const LOGO_SCALE: Record<string, number> = {
  samsung: 1.22,
};

/** Deal the set across the rings. The outer rings take the remainder — they
 *  have the circumference to carry it without crowding. */
function deal<T>(items: T[], rings: number): T[][] {
  const base = Math.floor(items.length / rings);
  const extra = items.length % rings;
  const out: T[][] = [];
  let at = 0;

  for (let i = 0; i < rings; i += 1) {
    const take = base + (i >= rings - extra ? 1 : 0);
    out.push(items.slice(at, at + take));
    at += take;
  }
  return out;
}

/** Evenly spaced starting angles across `span`, centred on `phase`. 0° is the
 *  apex of the ring; ±90° is the horizon. */
function startAngles(count: number, span: number, phase: number): number[] {
  if (count === 1) return [phase];
  const step = span / (count - 1);
  return Array.from({ length: count }, (_, i) => phase - span / 2 + step * i);
}

/**
 * What sits inside a node: the imported logo when there is one, the brand's
 * short mark when there is not.
 *
 * The fallback is on load failure rather than on the field being absent, so the
 * content can name a logo before the file exists. Supplying a partner logo is
 * then dropping a file into `incoming/brands/` and running the import script —
 * the node picks it up with no edit here and no edit to the content.
 */
function BrandGlyph({ brand }: { brand: Brand }) {
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  /*
   * The swap is on *successful* load, not on error, and the image is display:none
   * until then — so a path with no file behind it never paints a broken-image
   * icon, it simply never takes over from the mark.
   *
   * The effect is not redundant with `onLoad`. Server-rendered images are often
   * already settled by the time React hydrates and attaches handlers, so the
   * event has been and gone; `complete` is the only way to find out.
   */
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <>
      {!loaded && (
        <span className={s.chipMark} aria-hidden="true">
          {brand.mark ?? brand.name.slice(0, 2).toUpperCase()}
        </span>
      )}

      {brand.logo && (
        /* A raster mark riding a counter-rotating element. There is nothing here
           for the image pipeline to size or blur — the import script already
           fixed the dimensions — and the wrapper next/image adds would sit
           between the two transforms that have to cancel. */
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img}
          className={loaded ? s.chipLogo : s.chipLogoPending}
          style={
            LOGO_SCALE[brand.id]
              ? ({ '--logo-scale': LOGO_SCALE[brand.id] } as React.CSSProperties)
              : undefined
          }
          src={brand.logo}
          /* Empty, not the brand name — the name is a real text node beside
             this image now, and alt text would announce it a second time. */
          alt=""
          width={240}
          height={120}
          onLoad={() => setLoaded(true)}
        />
      )}
    </>
  );
}

/** The dome wherever WebGL does not run. Latitudes hold; the two meridians are
 *  great circles turned about the vertical axis (see Brands.module.css). */
function DomeWire() {
  return (
    <svg className={s.domeWire} viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <g stroke="rgb(150 186 228)" strokeWidth="0.7" vectorEffect="non-scaling-stroke">
        {/* Silhouette — always a full circle, whatever the meridians are doing. */}
        <circle cx="100" cy="100" r="88" />
        <ellipse cx="100" cy="100" rx="88" ry="30" />
        <ellipse cx="100" cy="66" rx="79" ry="22" />
        <ellipse cx="100" cy="134" rx="79" ry="22" />
        <g className={s.domeMeridians}>
          <circle cx="100" cy="100" r="88" />
          <circle cx="100" cy="100" r="88" />
        </g>
      </g>
    </svg>
  );
}

function PartnerNode({ brand, angle, mirror }: { brand: Brand; angle: number; mirror?: boolean }) {
  return (
    <div
      className={`${s.node}${mirror ? ` ${s.mirror}` : ''}`}
      style={{ '--angle': `${angle}deg` } as React.CSSProperties}
      aria-hidden={mirror || undefined}
    >
      <div className={s.chipAnchor} data-chip>
        <div className={s.chip} title={brand.name}>
          <BrandGlyph brand={brand} />
          {/* Always rendered, revealed on hover. Icon-only marks do not name
              themselves, so this is the only thing identifying the partner —
              which is also why it cannot be conditional on the logo failing. */}
          <span className={s.chipName}>{brand.name}</span>
        </div>
      </div>
    </div>
  );
}

export default function Brands({
  brands,
  brandName,
}: {
  brands: BrandsContent;
  brandName: string;
}) {
  const root = useRef<HTMLElement>(null);
  const { webgl, lowPower, reducedMotion, ready } = useMotionProfile();

  // Lighter than the hero scene by an order of magnitude, so this one is not
  // gated on desktop — only on hardware that would actually struggle.
  const canRenderDome = webgl && !lowPower && !reducedMotion;

  useGSAP(
    () => {
      if (!ready || reducedMotion || !root.current) return;
      const q = gsap.utils.selector(root);

      const tl = gsap.timeline({
        defaults: { ease: EASE.reveal },
        scrollTrigger: { trigger: root.current, start: 'top 76%', once: true },
      });

      /*
       * `fromTo`, never `from`.
       *
       * A `from()` tween works out its destination by reading the element, and
       * with `immediateRender` the start value is written before that reading is
       * final — so the disc's 0.62 was captured as its *end* state and every
       * node rendered permanently at 62% of its size. Stating both ends means
       * there is nothing left to infer.
       */
      tl.fromTo(
        q('[data-ring]'),
        { scale: 0.82, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: ORBIT.ringIn,
          stagger: STAGGER.orbitRings,
          ease: EASE.mask,
        },
        0,
      )
        /* Marks arrive out of order — a synchronised set reads as a menu
           appearing, which is the one thing an orbit should never look like. */
        .fromTo(
          q('[data-chip]'),
          { scale: 0.62, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: ORBIT.chipIn,
            stagger: { each: STAGGER.orbitChips, from: 'random' },
          },
          0.42,
        )
        /* Last, and from underneath: the word is inside the dome, so it has to
           come up out of the horizon rather than fade in place. It starts while
           the partners are still landing, so the section resolves as one move
           instead of two. */
        .fromTo(
          q('[data-dome-word]'),
          { yPercent: 118 },
          { yPercent: 0, duration: ORBIT.markIn, ease: EASE.reveal },
          1.55,
        );

      promoteFor(tl, [...q('[data-ring]'), ...q('[data-chip]'), ...q('[data-dome-word]')]);

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    },
    { dependencies: [ready, reducedMotion], scope: root },
  );

  const dealt = deal(brands.items, RINGS.length);

  return (
    <section ref={root} className={s.act} aria-label={brands.title}>
      <div className={s.header}>
        <span className="eyebrow">{brands.eyebrow}</span>
        <h2 className={s.title}>{brands.title}</h2>
        <p className={s.intro}>{brands.intro}</p>
      </div>

      <div className={s.sky}>
        <span className={s.skyLight} aria-hidden="true" />

        {RINGS.map((ring, ringIndex) => {
          const items = dealt[ringIndex];
          if (!items.length) return null;

          const angles = startAngles(items.length, ring.span, ring.phase);
          const period = ORBIT.periods[ringIndex % ORBIT.periods.length];
          const reversed = ORBIT.reversed[ringIndex % ORBIT.reversed.length];

          return (
            <div
              key={ringIndex}
              className={s.ring}
              data-ring
              style={
                {
                  '--ring': ring.size,
                  '--period': `${period}s`,
                  '--dir': reversed ? 'reverse' : 'normal',
                } as React.CSSProperties
              }
            >
              {items.map((brand, i) => (
                <PartnerNode key={brand.id} brand={brand} angle={angles[i]} />
              ))}
              {items.map((brand, i) => (
                <PartnerNode key={`${brand.id}-mirror`} brand={brand} angle={angles[i] + 180} mirror />
              ))}
            </div>
          );
        })}

        <div
          className={s.dome}
          style={{ '--dome-period': `${ORBIT.domePeriod}s` } as React.CSSProperties}
        >
          {/* Under the canvas by design — see .domeWord in the stylesheet. */}
          <span className={s.domeWord} aria-hidden="true">
            <span className={s.domeWordInner} data-dome-word>
              {brandName}
            </span>
          </span>

          {canRenderDome ? (
            <div className={s.domeCanvas}>
              <BrandDome />
            </div>
          ) : (
            <DomeWire />
          )}
        </div>

        <span className={s.horizon} aria-hidden="true" />
      </div>
    </section>
  );
}
