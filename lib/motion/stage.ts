'use client';

/**
 * Entrance registry.
 *
 * The intro is one continuous shot that has to hand off into the hero's own
 * reveal. Rather than lifting the hero's SplitText timeline into shared React
 * state — which would re-render the hero mid-animation — sections register a
 * factory here and the intro director calls it at the right frame.
 *
 * Deliberately not a React context: this is read once, imperatively, inside a
 * GSAP timeline. Putting it in state would buy nothing and cost renders.
 */

import type { gsap } from './gsap';

type EnterFactory = () => gsap.core.Timeline;

const registry = new Map<string, EnterFactory>();

export function registerEnter(key: string, factory: EnterFactory) {
  registry.set(key, factory);
  return () => {
    if (registry.get(key) === factory) registry.delete(key);
  };
}

export function getEnter(key: string): EnterFactory | undefined {
  return registry.get(key);
}
