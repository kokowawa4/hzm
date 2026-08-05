'use client';

/**
 * Services — a pinned editorial sequence, not a card grid.
 *
 * One service holds the frame at a time. Scrolling moves between them, and the
 * image swap is an architectural wipe: the incoming plate is revealed by a
 * clip-path travelling from the direction of scroll while the outgoing plate
 * pushes back and darkens. Title, summary and capabilities transition on their
 * own beats so the copy never feels welded to the picture.
 *
 * This is the opening of the services experience — the mechanism and its
 * transitions — with the full editorial treatment to follow.
 */

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';

import { useMagnetic } from '@/components/ui/useMagnetic';
import { gsap } from '@/lib/motion/gsap';
import { DUR, EASE, SCROLL, SCRUB, STAGGER } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';
import { media } from '@/lib/media/registry';
import type { Service, Services as ServicesContent } from '@/lib/content/schema';
import s from './Services.module.css';

/** First swap lands here; each subsequent swap is `step` further along. */
const SWAP = { first: 0.17, step: 0.25 };

/** Background warmth per service — cool for AV, warm through to infrastructure. */
const SERVICE_LIGHT = [
  { x: '30%', y: '60%', tint: '116 158 204' },
  { x: '38%', y: '44%', tint: '206 170 112' },
  { x: '58%', y: '52%', tint: '150 176 196' },
  { x: '52%', y: '64%', tint: '196 158 96' },
];

function ServiceSlotLink({ service }: { service: Service }) {
  const { ref, magnetProps } = useMagnetic<HTMLAnchorElement>();
  return (
    <Link ref={ref} href={service.href} className={s.slotLink} data-cursor="link" {...magnetProps}>
      <span>Explore {service.title}</span>
      <svg className={s.slotLinkIcon} viewBox="0 0 22 8" fill="none" aria-hidden="true">
        <line x1="0" y1="4" x2="20" y2="4" stroke="currentColor" strokeWidth="1" />
        <polyline points="16,1 20,4 16,7" stroke="currentColor" strokeWidth="1" fill="none" />
      </svg>
      <span className={s.slotLinkRule} aria-hidden="true" />
    </Link>
  );
}

export default function Services({ services }: { services: ServicesContent }) {
  const root = useRef<HTMLElement>(null);
  const { desktop, reducedMotion, ready } = useMotionProfile();
  const items = services.items;

  useGSAP(
    () => {
      if (!ready || reducedMotion || !root.current) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add({ desktop: '(min-width: 900px)', compact: '(max-width: 899px)' }, (ctx) => {
        const isDesktop = Boolean(ctx.conditions?.desktop);

        const tl = gsap.timeline({
          defaults: { ease: EASE.scrub },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: SCRUB.services,
          },
        });

        /* Service 0 owns the frame from the start; its progress bar and light
           come up during the lead-in rather than at a swap. */
        tl.to(q(`[data-light="${items[0].id}"]`), { opacity: 1, duration: 0.06 }, 0).fromTo(
          q(`[data-progress="${items[0].id}"]`),
          { scaleX: 0 },
          { scaleX: 1, duration: SWAP.first },
          0,
        );

        items.forEach((item, i) => {
          if (i === 0) return;
          const at = SWAP.first + (i - 1) * SWAP.step;
          const prev = items[i - 1];

          const panel = q(`[data-panel="${item.id}"]`);
          const prevPanel = q(`[data-panel="${prev.id}"] [data-panel-inner]`);
          const slot = q(`[data-slot="${item.id}"]`);
          const prevSlot = q(`[data-slot="${prev.id}"]`);

          /* Image: architectural wipe. On desktop the panel arrives from the
             right edge, on compact from the bottom — always along the axis the
             layout puts the next service on. */
          tl.fromTo(
            panel,
            { clipPath: isDesktop ? 'inset(0 0 0 100%)' : 'inset(100% 0 0 0)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: DUR.serviceSwap * 0.16,
              ease: EASE.mask,
            },
            at,
          )
            /* Outgoing pushes back and loses its light. */
            .to(
              prevPanel,
              { scale: 1.06, filter: 'brightness(0.55)', duration: 0.12, ease: EASE.soft },
              at,
            );

          /* Copy transitions separately from the image. */
          tl.to(
            q(`[data-slot="${prev.id}"] [data-slot-title]`),
            { yPercent: -112, duration: 0.06, ease: EASE.mask },
            at - 0.02,
          )
            .to(
              q(`[data-slot="${prev.id}"] [data-slot-summary]`),
              { clipPath: 'inset(0 0 0 100%)', duration: 0.05, ease: EASE.mask },
              at - 0.02,
            )
            .to(prevSlot, { opacity: 0, duration: 0.03 }, at + 0.02)
            .fromTo(slot, { opacity: 0 }, { opacity: 1, duration: 0.02 }, at + 0.03)
            .fromTo(
              q(`[data-slot="${item.id}"] [data-slot-title]`),
              { yPercent: 112 },
              { yPercent: 0, duration: 0.07, ease: EASE.reveal },
              at + 0.03,
            )
            .fromTo(
              q(`[data-slot="${item.id}"] [data-slot-summary]`),
              { clipPath: 'inset(0 100% 0 0)' },
              { clipPath: 'inset(0 0% 0 0)', duration: 0.06, ease: EASE.mask },
              at + 0.05,
            )
            .fromTo(
              q(`[data-slot="${item.id}"] [data-capability]`),
              { yPercent: 130 },
              { yPercent: 0, duration: 0.05, stagger: STAGGER.scrubWords, ease: EASE.reveal },
              at + 0.06,
            );

          /* Oversized index number swaps on its own mask. */
          tl.fromTo(
            q(`[data-index="${item.id}"]`),
            { yPercent: 110 },
            { yPercent: 0, duration: 0.07, ease: EASE.reveal },
            at + 0.02,
          ).to(q(`[data-index="${prev.id}"]`), { yPercent: -110, duration: 0.06 }, at);

          /* Relight, and advance the rail. */
          tl.to(q(`[data-light="${item.id}"]`), { opacity: 1, duration: 0.08 }, at)
            .to(q(`[data-light="${prev.id}"]`), { opacity: 0, duration: 0.08 }, at)
            .fromTo(
              q(`[data-progress="${item.id}"]`),
              { scaleX: 0 },
              { scaleX: 1, duration: SWAP.step },
              at,
            );
        });

        return () => {
          tl.scrollTrigger?.kill();
        };
      });

      return () => mm.revert();
    },
    { dependencies: [ready, reducedMotion], scope: root },
  );

  const pin = desktop ? SCROLL.servicesPinDesktop : SCROLL.servicesPinMobile;

  return (
    <section
      ref={root}
      className={s.act}
      data-act
      style={{ height: `${(1 + pin) * 100}vh` }}
      aria-label={services.title}
    >
      <div className={s.stage} data-stage>
        {items.map((item, i) => (
          <span
            key={item.id}
            className={s.light}
            data-light={item.id}
            aria-hidden="true"
            style={{
              background: `radial-gradient(62% 58% at ${SERVICE_LIGHT[i % 4].x} ${SERVICE_LIGHT[i % 4].y}, rgb(${SERVICE_LIGHT[i % 4].tint} / 0.15) 0%, rgb(${SERVICE_LIGHT[i % 4].tint} / 0.04) 42%, transparent 74%)`,
            }}
          />
        ))}

        <div className={s.grid}>
          {/* ── visual ── */}
          <div className={s.visual}>
            <div className={s.frame}>
              {items.map((item, i) => (
                <div key={item.id} className={s.panel} data-panel={item.id}>
                  <div className={s.panelInner} data-panel-inner>
                    <Image
                      src={media(item.image)}
                      alt={item.title}
                      sizes="(min-width: 900px) 55vw, 100vw"
                      placeholder="blur"
                      priority={i === 0}
                      loading={i === 0 ? undefined : 'lazy'}
                    />
                  </div>
                </div>
              ))}
            </div>

            <span className={s.visualVeil} aria-hidden="true" />

            <span className={s.brackets} aria-hidden="true">
              <span className={s.bracket} />
              <span className={s.bracket} />
              <span className={s.bracket} />
              <span className={s.bracket} />
            </span>

            <span className={s.visualIndex} aria-hidden="true">
              {items.map((item) => (
                <span key={item.id} className={s.visualIndexMask} style={{ position: 'absolute', bottom: 0, left: 0 }}>
                  <span style={{ display: 'block' }} data-index={item.id}>
                    {item.index}
                  </span>
                </span>
              ))}
              {/* Reserves the box so the absolutely positioned numerals have height. */}
              <span style={{ visibility: 'hidden' }}>{items[0].index}</span>
            </span>
          </div>

          {/* ── content ── */}
          <div className={s.content}>
            <div className={s.header}>
              <span className="eyebrow">{services.eyebrow}</span>
              <h2 className={s.sectionTitle}>{services.title}</h2>
              <p className={s.sectionIntro}>{services.intro}</p>
            </div>

            <div className={s.slots}>
              {items.map((item) => (
                <article key={item.id} className={s.slot} data-slot={item.id}>
                  <h3 className={s.slotTitleMask}>
                    <span className={s.slotTitle} data-slot-title>
                      {item.title}
                    </span>
                  </h3>
                  <p className={s.slotSummary} data-slot-summary>
                    {item.summary}
                  </p>
                  <div className={s.capabilities}>
                    {item.capabilities.map((capability) => (
                      <span key={capability} className={s.capability}>
                        <span style={{ display: 'block' }} data-capability>
                          {capability}
                        </span>
                      </span>
                    ))}
                  </div>
                  <ServiceSlotLink service={item} />
                </article>
              ))}
            </div>

            <div className={s.progress} role="presentation">
              {items.map((item) => (
                <span key={item.id} className={s.progressItem}>
                  <span className={s.progressFill} data-progress={item.id} />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
