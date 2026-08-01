'use client';

/**
 * Single GSAP registration point. Import `gsap` and plugins from here so
 * plugins are registered exactly once and never during SSR.
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { Flip } from 'gsap/Flip';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, Flip);

  // Scrubbed timelines are driven by Lenis' rAF. Lag smoothing fights that and
  // produces a rubber-band on slow frames, so it is off.
  gsap.ticker.lagSmoothing(0);

  gsap.defaults({ overwrite: 'auto' });
}

export { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, Flip };

/**
 * Applies `will-change` for the life of a timeline and clears it after.
 * Leaving will-change standing costs memory on every layer for the whole
 * session, so it is always paired with a teardown.
 */
export function promoteFor(timeline: gsap.core.Timeline, targets: gsap.TweenTarget) {
  timeline.eventCallback('onStart', () => gsap.set(targets, { willChange: 'transform, opacity' }));
  const clear = () => gsap.set(targets, { willChange: 'auto' });
  timeline.eventCallback('onComplete', clear);
  timeline.eventCallback('onReverseComplete', clear);
  return timeline;
}
