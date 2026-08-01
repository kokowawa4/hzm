'use client';

/**
 * Custom cursor — desktop, fine pointer, full motion only.
 *
 * The ring lags the pointer and the dot does not. That difference is the whole
 * effect: the dot stays honest about where you are clicking while the ring
 * carries the weight. Anything more (trails, particles, rotation) reads as
 * decoration and gets in the way of the work.
 *
 * States come from `data-cursor` on whatever is under the pointer, so sections
 * declare their own affordance instead of the cursor knowing about them.
 */

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { CURSOR, EASE } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';
import s from './Cursor.module.css';

type CursorState = 'default' | 'link' | 'project' | 'drag';

export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const { finePointer, desktop, reducedMotion, ready } = useMotionProfile();
  const active = ready && finePointer && desktop && !reducedMotion;

  useEffect(() => {
    if (!active || !root.current) return;

    const rootEl = root.current;
    const ring = rootEl.querySelector<HTMLElement>('[data-cursor-ring]');
    const dot = rootEl.querySelector<HTMLElement>('[data-cursor-dot]');
    const label = rootEl.querySelector<HTMLElement>('[data-cursor-label]');
    const arrows = rootEl.querySelector<HTMLElement>('[data-cursor-arrows]');
    if (!ring || !dot || !label || !arrows) return;

    const setRingX = gsap.quickSetter(ring, 'x', 'px');
    const setRingY = gsap.quickSetter(ring, 'y', 'px');
    const setDotX = gsap.quickSetter(dot, 'x', 'px');
    const setDotY = gsap.quickSetter(dot, 'y', 'px');

    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ringPos = { ...pointer };
    let visible = false;
    let state: CursorState = 'default';

    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!visible) {
        visible = true;
        gsap.to(rootEl, { opacity: 1, duration: 0.3, ease: EASE.soft });
      }
    };

    const applyState = (next: CursorState) => {
      if (next === state) return;
      state = next;

      const size =
        next === 'project' ? CURSOR.ringSizeExpanded : next === 'link' ? 52 : CURSOR.ringSize;

      gsap.to(ring, {
        width: size,
        height: size,
        margin: `${-size / 2}px 0 0 ${-size / 2}px`,
        borderColor:
          next === 'default' ? 'rgba(201,169,106,0.8)' : 'rgba(201,169,106,0.95)',
        backgroundColor:
          next === 'project' ? 'rgba(201,169,106,0.1)' : 'rgba(201,169,106,0.04)',
        duration: 0.42,
        ease: EASE.reveal,
      });
      gsap.to(dot, { opacity: next === 'default' ? 1 : 0, duration: 0.25 });
      gsap.to(label, { opacity: next === 'project' ? 1 : 0, duration: 0.3 });
      gsap.to(arrows, { opacity: next === 'drag' ? 1 : 0, duration: 0.3 });
    };

    const onOver = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest?.('[data-cursor]');
      const next = (el?.getAttribute('data-cursor') as CursorState | undefined) ?? 'default';
      applyState(next);
    };

    const onLeave = () => {
      visible = false;
      gsap.to(rootEl, { opacity: 0, duration: 0.3 });
    };

    const tick = () => {
      // Ring eases toward the pointer; the dot is pinned to it exactly.
      ringPos.x += (pointer.x - ringPos.x) * CURSOR.ringLerp;
      ringPos.y += (pointer.y - ringPos.y) * CURSOR.ringLerp;
      setRingX(ringPos.x);
      setRingY(ringPos.y);
      setDotX(pointer.x);
      setDotY(pointer.y);
    };

    document.documentElement.classList.add('custom-cursor');
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    gsap.ticker.add(tick);

    return () => {
      document.documentElement.classList.remove('custom-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerleave', onLeave);
      gsap.ticker.remove(tick);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div ref={root} className={s.root} style={{ opacity: 0 }} aria-hidden="true">
      <div className={s.ring} data-cursor-ring>
        <span className={s.label} data-cursor-label>
          View Project
        </span>
        <span className={s.arrows} data-cursor-arrows>
          <svg viewBox="0 0 9 9" fill="none">
            <polyline points="5,1 1,4.5 5,8" stroke="currentColor" strokeWidth="1" />
          </svg>
          <svg viewBox="0 0 9 9" fill="none">
            <polyline points="4,1 8,4.5 4,8" stroke="currentColor" strokeWidth="1" />
          </svg>
        </span>
      </div>
      <div className={s.dot} data-cursor-dot />
    </div>
  );
}
