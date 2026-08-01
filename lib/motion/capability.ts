'use client';

/**
 * Device capability detection.
 *
 * Everything expensive in this site asks here first. Reduced motion is treated
 * as a real, composed alternative — not a degraded one — and low-power devices
 * lose WebGL rather than lose frames.
 */

import { useEffect, useState } from 'react';
import { BREAKPOINT } from './tokens';

export type MotionProfile = {
  /** User asked for less motion. Pins release, Lenis is off, WebGL is off. */
  reducedMotion: boolean;
  /** Mouse or trackpad. Gates the custom cursor and magnetic effects. */
  finePointer: boolean;
  /** >= 1024px. Splits the timeline set. */
  desktop: boolean;
  /** Weak CPU/memory or data saver. Swaps WebGL for a static poster. */
  lowPower: boolean;
  /** WebGL actually works here. */
  webgl: boolean;
  /** Convenience: is the hero canvas allowed to mount at all. */
  canRender3D: boolean;
  /** Resolved once on the client; false during SSR and first paint. */
  ready: boolean;
};

export const DEFAULT_PROFILE: MotionProfile = {
  reducedMotion: false,
  finePointer: false,
  desktop: false,
  lowPower: false,
  webgl: false,
  canRender3D: false,
  ready: false,
};

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

let webglSupport: boolean | null = null;

/** Probe WebGL exactly once — creating contexts is not free. */
function detectWebGL(): boolean {
  if (webglSupport !== null) return webglSupport;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl');
    webglSupport = Boolean(gl);
    // Release the probe context immediately; browsers cap how many exist.
    if (gl && 'getExtension' in gl) {
      (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

/**
 * Calibrated against what the hero scene actually costs: two draw calls of
 * untextured lines and no post-processing. A 4-core machine runs that at 60fps
 * without noticing, so the bar is set at genuinely constrained hardware —
 * gating it any higher would drop the scene on ordinary laptops for nothing.
 */
function detectLowPower(): boolean {
  if (typeof navigator === 'undefined') return true;
  const nav = navigator as NavigatorWithHints;
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return true;
  const effective = nav.connection?.effectiveType;
  if (effective === 'slow-2g' || effective === '2g' || effective === '3g') return true;
  return false;
}

export function readMotionProfile(): MotionProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;

  const reducedMotion = window.matchMedia(BREAKPOINT.reduced).matches;
  const finePointer = window.matchMedia(BREAKPOINT.finePointer).matches;
  const desktop = window.matchMedia(BREAKPOINT.desktop).matches;
  const lowPower = detectLowPower();
  const webgl = detectWebGL();

  return {
    reducedMotion,
    finePointer,
    desktop,
    lowPower,
    webgl,
    canRender3D: webgl && desktop && !lowPower && !reducedMotion,
    ready: true,
  };
}

/**
 * Subscribes to the media queries that can change mid-session (viewport,
 * reduced-motion, pointer type). Device tier is read once — it does not change.
 */
export function useMotionProfile(): MotionProfile {
  const [profile, setProfile] = useState<MotionProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    const queries = [BREAKPOINT.reduced, BREAKPOINT.finePointer, BREAKPOINT.desktop].map((q) =>
      window.matchMedia(q),
    );
    const sync = () => setProfile(readMotionProfile());

    sync();
    queries.forEach((q) => q.addEventListener('change', sync));
    return () => queries.forEach((q) => q.removeEventListener('change', sync));
  }, []);

  return profile;
}
