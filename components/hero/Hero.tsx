'use client';

/**
 * Hero + first-scroll transition.
 *
 * Two timelines live here and they are deliberately kept apart:
 *
 *   entrance  — owns `clip-path` on the outer layers and the headline chars.
 *   transition — owns `transform` on the inner plates, the copy, and the nav.
 *
 * No property is written by both, so a user who starts scrolling mid-intro
 * gets a slightly overlapped shot rather than two tweens fighting for the
 * same matrix.
 */

import { useRef } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useGSAP } from '@gsap/react';

import Cta from '@/components/ui/Cta';
import { gsap, ScrollTrigger, SplitText } from '@/lib/motion/gsap';
import { DUR, EASE, SCROLL, SCRUB, STAGGER } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';
import { registerEnter } from '@/lib/motion/stage';
import { media } from '@/lib/media/registry';
import type { Hero as HeroContent } from '@/lib/content/schema';
import { ForegroundLines, TechnicalGrid } from './HeroLines';
import type { HeroSceneState } from './HeroCanvas';
import s from './Hero.module.css';

// WebGL never reaches the initial bundle; it is fetched only where it will run.
const HeroCanvas = dynamic(() => import('./HeroCanvas'), { ssr: false });

export default function Hero({ hero }: { hero: HeroContent }) {
  const root = useRef<HTMLElement>(null);
  const scene = useRef<HeroSceneState>({ progress: 0, opacity: 0 });
  const { desktop, canRender3D, reducedMotion, ready } = useMotionProfile();

  /* ── entrance ────────────────────────────────────────────────────────── */
  useGSAP(
    () => {
      if (!ready || !root.current) return;
      const q = gsap.utils.selector(root);

      const lines = q('[data-hero-line]');
      const splits = lines.map(
        (line) =>
          new SplitText(line, {
            type: 'chars',
            // The mask lives on the parent .line; chars only need to travel.
            charsClass: 'heroChar',
          }),
      );
      const chars = splits.flatMap((split) => split.chars);

      // Set the masked state now, in the same layout pass the markup lands in,
      // so the headline is never briefly visible before the intro reaches it.
      if (!reducedMotion) {
        // Characters carry transform only. The blur lives on the line — see the
        // reveal below for why that distinction matters.
        gsap.set(chars, { yPercent: 112, rotateX: -46, transformOrigin: '50% 100%' });
        gsap.set(lines, { filter: 'blur(10px)' });
        gsap.set(q('[data-hero-eyebrow]'), { yPercent: 115 });
      }

      const factory = () => {
        const tl = gsap.timeline({ defaults: { ease: EASE.reveal } });

        if (reducedMotion) {
          /*
           * Nothing to do. The still composition is defined in CSS under
           * `prefers-reduced-motion`, so it holds whether or not this ever
           * runs — and it cannot be undone by a hook context reverting.
           */
          scene.current.opacity = 1;
          return tl;
        }

        /* Layers open back-to-front. The far plane opens slowest, which is what
           sells depth — near things resolve first when a lens finds focus.
           `fromTo`, not `to`: the from-value lands inline the instant this
           starts, so the intro can drop `intro-pending` mid-reveal without the
           CSS pre-state disappearing out from under the tween. */
        tl.fromTo(
          q('[data-hero-layer]'),
          { clipPath: 'inset(50% 0 50% 0)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.5,
            ease: EASE.mask,
            stagger: { each: 0.12, from: 'start' },
          },
          0,
        );

        // WebGL structure fades up with the plates rather than after them.
        tl.to(scene.current, { opacity: 1, duration: 1.7, ease: EASE.soft }, 0.15);

        tl.to(q('[data-hero-rule]'), { scaleX: 1, duration: 0.8, ease: EASE.mask }, 0.3)
          .to(q('[data-hero-eyebrow]'), { yPercent: 0, duration: 0.7 }, 0.38);

        /* Headline. Position resolves on `expo.out` while the blur trails it —
           the letters arrive, then sharpen, which is what reads as a lens
           finding them rather than a fade. */
        splits.forEach((split, i) => {
          const at = 0.5 + i * STAGGER.headlineLines;
          tl.to(
            split.chars,
            {
              yPercent: 0,
              rotateX: 0,
              duration: DUR.headlineChar,
              stagger: STAGGER.headlineChars,
              ease: EASE.reveal,
            },
            at,
          ).to(
            /*
             * Blur on the line, not on each character. A per-char blur means
             * ~30 simultaneously filtered layers, and `filter` is a per-pixel
             * operation the compositor cannot cheat — it measured as the single
             * largest blocking task in the whole load. One filtered layer per
             * line reads the same and costs two.
             */
            lines[i],
            { filter: 'blur(0px)', duration: 0.8, ease: EASE.soft },
            at + 0.1,
          );
        });

        const after = 0.5 + splits.length * STAGGER.headlineLines + 0.5;

        tl.to(
          q('[data-hero-paragraph]'),
          { clipPath: 'inset(0 0% 0 0)', duration: DUR.paragraph, ease: EASE.mask },
          after,
        )
          .fromTo(
            q('[data-hero-cta]'),
            { clipPath: 'inset(0 0 100% 0)', y: 12 },
            {
              clipPath: 'inset(0 0 0% 0)',
              y: 0,
              duration: DUR.cta,
              stagger: STAGGER.cta,
              ease: EASE.reveal,
            },
            after + 0.16,
          )
          .fromTo(q('[data-hero-cue]'), { opacity: 0 }, { opacity: 1, duration: 0.6 }, after + 0.4);

        return tl;
      };

      const unregister = registerEnter('hero', factory);

      return () => {
        unregister();
        splits.forEach((split) => split.revert());
      };
    },
    { dependencies: [ready, reducedMotion], scope: root },
  );

  /* ── first-scroll transition ─────────────────────────────────────────── */
  useGSAP(
    () => {
      if (!ready || reducedMotion || !root.current) return;
      const q = gsap.utils.selector(root);

      const mm = gsap.matchMedia();

      mm.add(
        { desktop: '(min-width: 1024px)', mobile: '(max-width: 1023px)' },
        (ctx) => {
          const isDesktop = Boolean(ctx.conditions?.desktop);
          // Mobile travels half as far: the same distance on a small viewport
          // reads as a lurch, not a dolly.
          const k = isDesktop ? 1 : 0.5;

          const tl = gsap.timeline({
            defaults: { ease: EASE.scrub },
            scrollTrigger: {
              trigger: root.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: SCRUB.hero,
              onUpdate: (self) => {
                scene.current.progress = self.progress;
              },
            },
          });

          /* Plates: one dolly, four speeds. */
          tl.to(q('[data-plate="city"]'), { yPercent: -3 * k, scale: 1 + 0.05 * k, duration: 1 }, 0)
            .to(q('[data-plate="building"]'), { yPercent: -8 * k, scale: 1 + 0.14 * k, duration: 1 }, 0)
            // The grid travels *against* the plates. Nothing else in the frame
            // does, so it is the layer that makes the depth legible.
            .to(q('[data-plate="grid"]'), { yPercent: 9 * k, scale: 1 + 0.04 * k, duration: 1 }, 0)
            .to(q('[data-plate="fore"]'), { yPercent: -22 * k, scale: 1 + 0.2 * k, duration: 1 }, 0)
            .to(q('[data-hero-floor]'), { opacity: 1.35, duration: 1 }, 0);

          /* Copy retreats: shifts up, reduces slightly, leaves late. */
          tl.to(
            q('[data-hero-copy]'),
            { yPercent: -7 * k, scale: isDesktop ? 0.86 : 0.94, duration: 1 },
            0,
          )
            .to(q('[data-hero-cue]'), { opacity: 0, duration: 0.18 }, 0)
            .to(q('[data-hero-copy]'), { opacity: 0, duration: 0.3 }, 0.62);

          /* The nav compacts inside the same shot, so it reads as the camera
             settling rather than a scroll listener firing. */
          const backdrop = document.querySelector('[data-nav-backdrop]');
          const inner = document.querySelector('[data-nav-inner]');
          const logo = document.querySelector('[data-nav-logo]');

          tl.to(backdrop, { opacity: 1, scaleY: 0.7, duration: 0.3 }, 0)
            .to(inner, { y: -13, duration: 0.3 }, 0)
            .to(logo, { scale: 0.84, duration: 0.3 }, 0);

          // Gates the nav's backdrop-filter so it only exists once the bar is
          // actually opaque. See the note in Nav.module.css.
          const compact = ScrollTrigger.create({
            trigger: root.current,
            start: 'top+=60 top',
            end: 'max',
            toggleClass: { targets: 'html', className: 'nav-compact' },
          });

          return () => {
            compact.kill();
            document.documentElement.classList.remove('nav-compact');
            gsap.set([backdrop, inner, logo], { clearProps: 'all' });
          };
        },
      );

      return () => mm.revert();
    },
    { dependencies: [ready, reducedMotion], scope: root },
  );

  // Refresh once fonts settle — measured start/end values shift otherwise.
  useGSAP(() => {
    if (!ready) return;
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }, { dependencies: [ready] });

  const pin = desktop ? SCROLL.heroPinDesktop : SCROLL.heroPinMobile;
  const building = media(hero.media.building);
  const city = media(hero.media.city);

  return (
    <section
      ref={root}
      className={s.act}
      data-act
      style={{ height: `${(1 + pin) * 100}vh` }}
      aria-label="Introduction"
    >
      <div className={s.stage} data-stage>
        <div className={s.scene}>
          <div className={`${s.layer} ${s.city}`} data-hero-layer>
            <div className={s.plate} data-plate="city">
              <Image src={city} alt="" priority sizes="100vw" placeholder="blur" />
            </div>
          </div>

          <div className={`${s.layer} ${s.building}`} data-hero-layer data-intro-asset>
            <div className={s.plate} data-plate="building">
              <Image src={building} alt="" priority sizes="100vw" placeholder="blur" />
            </div>
          </div>

          <div className={`${s.layer} ${s.grid}`} data-hero-layer>
            <div className={s.plate} data-plate="grid">
              <TechnicalGrid />
            </div>
          </div>

          {canRender3D && (
            <div className={s.canvas}>
              <HeroCanvas state={scene} />
            </div>
          )}

          <div className={`${s.layer} ${s.fore}`} data-hero-layer>
            <div className={s.plate} data-plate="fore">
              <ForegroundLines />
            </div>
          </div>

          <span className={s.horizon} aria-hidden="true" />
          <span className={s.floor} data-hero-floor aria-hidden="true" />
          <span className="stageLight" aria-hidden="true" />
        </div>

        <div className={s.copy} data-hero-copy>
          <span className={s.rule} data-hero-rule aria-hidden="true" />
          <span className={s.eyebrowLine}>
            <span className={`eyebrow ${s.eyebrowInner}`} data-hero-eyebrow>
              {hero.eyebrow}
            </span>
          </span>

          <h1 className={s.headline} aria-label={hero.headline.join(' ')}>
            {hero.headline.map((line, i) => (
              <span key={line} className={s.line} aria-hidden="true">
                <span className={`${s.lineInner} ${i > 0 ? s.gold : ''}`} data-hero-line>
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <p className={s.paragraph} data-hero-paragraph>
            {hero.paragraph}
          </p>

          <div className={s.ctas}>
            {hero.ctas.map((cta) => (
              <span key={cta.label} data-hero-cta>
                <Cta link={cta} />
              </span>
            ))}
          </div>
        </div>

        <div className={s.cue} data-hero-cue aria-hidden="true">
          <span>Scroll</span>
          <span className={s.cueTrack}>
            <span className={s.cueHead} />
          </span>
        </div>
      </div>
    </section>
  );
}
