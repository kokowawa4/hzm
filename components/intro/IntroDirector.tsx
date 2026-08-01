'use client';

/**
 * The intro is the only sequence that spans components, so one director owns it
 * and reaches into the DOM by data attribute. The alternative — threading
 * refs and state through Nav and Hero — would re-render both mid-animation.
 *
 * Shape of the shot:
 *   0.00  cube assembles as line-work, face by face
 *   0.90  strokes hand over to fills
 *   1.15  champagne light sweeps across the mark
 *   1.62  the lockup travels into the nav and the links unmask behind it
 *   1.80  the veil lifts (invisible — both sides are near-black)
 *   1.95  the hero resolves out of the dark, back plane to front
 *
 * There is no spinner. If assets are still loading the timeline holds at the
 * hand-off and the mark keeps catching light until they arrive.
 */

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';

import Mark from '@/components/brand/Mark';
import { gsap, Flip } from '@/lib/motion/gsap';
import { DUR, EASE, INTRO, STAGGER } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';
import { getEnter } from '@/lib/motion/stage';
import s from './Intro.module.css';

/** Fonts plus any image tagged as intro-critical. Never blocks past the deadline. */
function whenAssetsReady(): Promise<void> {
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const images = Array.from(document.querySelectorAll<HTMLImageElement>('[data-intro-asset] img'));
  const decoded = images.map((img) =>
    img.decode ? img.decode().catch(() => undefined) : Promise.resolve(),
  );
  return Promise.all([fonts, ...decoded]).then(() => undefined);
}

export default function IntroDirector({ brandName, brandFull }: { brandName: string; brandFull: string }) {
  const root = useRef<HTMLDivElement>(null);
  const { reducedMotion, ready } = useMotionProfile();

  useGSAP(
    () => {
      if (!ready) return;

      const rootEl = root.current;
      if (!rootEl) return;

      const html = document.documentElement;
      const pending = html.classList.contains('intro-pending');
      const heroEnter = getEnter('hero');

      // Dropping the class hides the overlay and releases every pre-intro state
      // in one go. Safe at this point because the hero's entrance writes its own
      // from-values inline the moment it starts.
      const finish = () => {
        html.classList.remove('intro-pending');
        try {
          sessionStorage.setItem(INTRO.sessionKey, '1');
        } catch {
          /* private mode — the intro simply replays, which is harmless */
        }
      };

      /* ── skip path: reduced motion, or already seen this session ────────── */
      if (!pending) {
        heroEnter?.();
        return;
      }

      const faces = rootEl.querySelectorAll<SVGPathElement>('[data-mark-face]');
      const detail = rootEl.querySelectorAll<SVGPathElement>('[data-mark-detail] path');
      const sweep = rootEl.querySelector<HTMLElement>('[data-intro-sweep]');
      const sweepBar = rootEl.querySelector<HTMLElement>('[data-intro-sweep-bar]');
      const logo = rootEl.querySelector<HTMLElement>('[data-intro-logo]');
      const veil = rootEl.querySelector<HTMLElement>('[data-intro-veil]');
      const veilLight = rootEl.querySelector<HTMLElement>('[data-intro-veil-light]');
      const wordLines = rootEl.querySelectorAll<HTMLElement>('[data-intro-word]');
      const navLogo = document.querySelector<HTMLElement>('[data-nav-logo]');
      const navLinks = document.querySelectorAll<HTMLElement>('[data-nav-links] > a');

      const tl = gsap.timeline({ defaults: { ease: EASE.reveal } });

      /* 1 — geometric assembly. Strokes only; the faces are still hollow. */
      tl.set(logo, { scale: 3, transformOrigin: 'center center' })
        .set(faces, { drawSVG: '50% 50%', fillOpacity: 0 })
        .set(detail, { drawSVG: '0%' })
        .set(wordLines, { yPercent: 115 })
        .to(veilLight, { opacity: 1, duration: 1.1, ease: EASE.soft }, 0)
        .to(
          faces,
          {
            drawSVG: '0% 100%',
            duration: DUR.logoStroke,
            ease: EASE.mask,
            stagger: STAGGER.logoFaces,
          },
          INTRO.at.stroke,
        )
        .to(detail, { drawSVG: '0% 100%', duration: 0.52, ease: EASE.mask, stagger: 0.07 }, 0.52);

      /* 2 — strokes hand over to fills. */
      tl.to(
        faces,
        {
          fillOpacity: (i: number) => [0.92, 0.9, 0.8][i] ?? 0.85,
          duration: DUR.logoFill,
          ease: EASE.soft,
          stagger: 0.06,
        },
        INTRO.at.fill,
      );

      /* 3 — champagne sweep, clipped to the cube silhouette. */
      tl.set(sweep, { opacity: 1 }, INTRO.at.sweep)
        .fromTo(
          sweepBar,
          { xPercent: -260 },
          { xPercent: 260, duration: DUR.goldSweep, ease: 'power2.inOut' },
          INTRO.at.sweep,
        )
        .to(sweep, { opacity: 0, duration: 0.2 }, INTRO.at.sweep + DUR.goldSweep - 0.1);

      /* 3b — the wordmark unmasks under the sweep. */
      tl.to(
        wordLines,
        { yPercent: 0, duration: 0.62, ease: EASE.reveal, stagger: 0.07 },
        INTRO.at.sweep + 0.12,
      );

      /*
       * 4 — hold for assets. The mark keeps catching light instead of showing a
       * loader, and the hold is skipped entirely once everything has decoded.
       */
      let shimmer: gsap.core.Tween | null = null;
      tl.addPause(INTRO.at.toNav, () => {
        shimmer = gsap.fromTo(
          sweepBar,
          { xPercent: -260 },
          {
            xPercent: 260,
            duration: 1.5,
            ease: 'power1.inOut',
            repeat: -1,
            repeatDelay: 0.5,
            onStart: () => gsap.set(sweep, { opacity: 0.8 }),
          },
        );
        const release = () => {
          shimmer?.kill();
          shimmer = null;
          gsap.set(sweep, { opacity: 0 });
          tl.play();
        };
        Promise.race([
          whenAssetsReady(),
          new Promise<void>((resolve) => {
            gsap.delayedCall(INTRO.assetDeadline, resolve);
          }),
        ]).then(release);
      });

      /* 5 — the lockup travels into the nav. Flip.fit resolves the two boxes
             into a single transform, so this is one scaled translate. */
      if (logo && navLogo) {
        const fit = Flip.fit(logo, navLogo, {
          duration: DUR.logoToNav,
          ease: EASE.mask,
          scale: true,
        }) as gsap.core.Tween;
        tl.add(fit, INTRO.at.toNav);
      }

      /* Swap the travelling lockup for the real nav one at the landing frame. */
      tl.set(navLogo, { opacity: 1 }, INTRO.at.toNav + DUR.logoToNav - 0.02)
        .set(logo, { opacity: 0 }, INTRO.at.toNav + DUR.logoToNav - 0.02)
        .fromTo(
          navLinks,
          { opacity: 0, y: -8 },
          { opacity: 1, y: 0, duration: DUR.navLinks, ease: EASE.reveal, stagger: STAGGER.navLinks },
          INTRO.at.toNav + 0.28,
        );

      /* 6 — the veil lifts as a band wipe. Near-black over near-black: the
             hero is not uncovered so much as it stops being hidden. */
      tl.to(
        veil,
        { clipPath: 'inset(0 0 100% 0)', duration: DUR.overlayWipe, ease: EASE.mask },
        INTRO.at.veilOut,
      ).to(veilLight, { opacity: 0, duration: 0.4 }, INTRO.at.veilOut);

      /* 7 — hand off to the hero's own reveal. Called rather than nested: the
             hero owns its timing, and the intro only decides the frame it
             starts on. */
      tl.call(
        () => {
          heroEnter?.();
        },
        undefined,
        INTRO.at.heroLayers,
      );

      // Only once the lockup has actually landed in the nav — the hero reveal
      // starts earlier and outlives this, which is the point of the overlap.
      tl.call(finish, undefined, INTRO.at.toNav + DUR.logoToNav + 0.05);

      return () => {
        shimmer?.kill();
        html.classList.remove('intro-pending');
      };
    },
    { dependencies: [ready, reducedMotion], scope: root },
  );

  return (
    <div ref={root} className={s.root} aria-hidden="true">
      <div className={s.veil} data-intro-veil>
        <span className={s.veilLight} data-intro-veil-light />
      </div>

      <div className={s.logoStage}>
        <div className={s.logoWrap} data-intro-logo>
        <span className={s.markBox}>
          <Mark className={s.mark} drawable />
          <span className={s.sweep} data-intro-sweep>
            <span className={s.sweepBar} data-intro-sweep-bar />
          </span>
        </span>
        <span className={s.wordmark}>
          <span className={s.wordLine}>
            <span className={s.word} data-intro-word>
              {brandName}
            </span>
          </span>
          <span className={s.subLine}>
            <span className={s.sub} data-intro-word>
              {brandFull}
            </span>
          </span>
        </span>
        </div>
      </div>
    </div>
  );
}
