'use client';

/**
 * Restrained magnetic pull.
 *
 * Capped at a few pixels on purpose: a button that lunges at the cursor reads
 * as a gimmick, while a button that leans slightly reads as weight. The effect
 * is compiled out entirely on coarse pointers and under reduced motion.
 */

import { useCallback, useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { EASE, MAGNET } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';

export function useMagnetic<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const { finePointer, reducedMotion } = useMotionProfile();
  const active = finePointer && !reducedMotion;

  const onMove = useCallback(
    (event: React.PointerEvent<T>) => {
      const el = ref.current;
      if (!el || !active) return;

      const box = el.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);

      gsap.to(el, {
        x: gsap.utils.clamp(-MAGNET.maxOffset, MAGNET.maxOffset, dx * MAGNET.strength),
        y: gsap.utils.clamp(-MAGNET.maxOffset, MAGNET.maxOffset, dy * MAGNET.strength),
        duration: 0.45,
        ease: EASE.soft,
      });
    },
    [active],
  );

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (!el || !active) return;
    gsap.to(el, { x: 0, y: 0, duration: MAGNET.release, ease: EASE.reveal });
  }, [active]);

  // If the pointer type changes mid-session, drop any offset we left behind.
  useEffect(() => {
    if (active || !ref.current) return;
    gsap.set(ref.current, { x: 0, y: 0 });
  }, [active]);

  return { ref, magnetProps: { onPointerMove: onMove, onPointerLeave: onLeave } };
}
