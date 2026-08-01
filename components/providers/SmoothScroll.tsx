'use client';

/**
 * Lenis ↔ GSAP bridge.
 *
 * One rAF loop drives both scroll interpolation and every tween on the page.
 * Running Lenis on its own loop alongside gsap.ticker produces a half-frame
 * offset that reads as micro-jitter on scrubbed timelines.
 *
 * Under `prefers-reduced-motion` Lenis is not instantiated at all — native
 * scrolling is the accessible behaviour, not a smoothed approximation of it.
 */

import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '@/lib/motion/gsap';
import { useMotionProfile } from '@/lib/motion/capability';

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const { reducedMotion, ready } = useMotionProfile();

  useEffect(() => {
    if (!ready) return;

    if (reducedMotion) {
      document.documentElement.classList.add('reduced-motion');
      ScrollTrigger.refresh();
      return () => {
        document.documentElement.classList.remove('reduced-motion');
      };
    }

    const lenis = new Lenis({
      duration: 1.05,
      // Long, flat curve: the page keeps gliding after the wheel stops, which is
      // what makes the pinned camera moves feel like footage rather than steps.
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      touchMultiplier: 1.6,
      wheelMultiplier: 0.9,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);

    ScrollTrigger.refresh();

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [reducedMotion, ready]);

  return <>{children}</>;
}
