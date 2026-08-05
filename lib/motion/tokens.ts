/**
 * Motion tokens — the single source of truth for how this site moves.
 *
 * PROTECTED FROM THE CMS BY DESIGN.
 * Nothing in `lib/content` may reach these values, and nothing here may import
 * from `lib/content` (enforced by the `no-restricted-imports` rule in
 * eslint.config.mjs). Editors control words and pictures; timing is code.
 */

/** Easing curves. Architectural: fast authority, long settle, no bounce. */
export const EASE = {
  /** Primary reveal — decisive departure, long calm settle. */
  reveal: 'expo.out',
  /** Mask edges and wipes — symmetric, mechanical. */
  mask: 'power4.inOut',
  /** Soft supporting motion. */
  soft: 'power2.out',
  /** Camera-like moves; almost linear so scrub feels like a dolly. */
  camera: 'power1.inOut',
  /** Linear, for anything scrubbed by scroll position. */
  scrub: 'none',
} as const;

/** Durations in seconds. */
export const DUR = {
  logoStroke: 0.86,
  logoFill: 0.42,
  goldSweep: 0.72,
  logoToNav: 0.78,
  navLinks: 0.5,
  overlayWipe: 0.6,
  headlineChar: 0.92,
  paragraph: 0.7,
  cta: 0.55,
  serviceSwap: 0.7,
  hover: 0.4,
  menu: 0.62,
} as const;

/** Stagger amounts in seconds. */
export const STAGGER = {
  logoFaces: 0.11,
  headlineChars: 0.018,
  headlineLines: 0.12,
  navLinks: 0.05,
  cta: 0.06,
  menuItems: 0.055,
  orbitRings: 0.14,
  orbitChips: 0.055,

  /**
   * Keyword reveals inside the scrubbed acts.
   *
   * Not seconds. A scrubbed timeline is 0 → 1 across its whole section, so a
   * stagger here is a *fraction of the act*. This was 0.045 — a twentieth of the
   * section per word, which spread four keywords across 0.135 while the stage
   * that owned them only lasted 0.14 and began leaving at 0.11. The fourth word
   * started revealing after its own panel had already faded out, so nobody ever
   * saw "Commissioning" or "Warranty" no matter how slowly they scrolled.
   */
  scrubWords: 0.013,
} as const;

/**
 * The partner orbit — three rings revolving above a particle dome.
 *
 * The rings run on CSS keyframes rather than a GSAP ticker: an idle, endless
 * rotation that nothing else reads from has no business costing a JS frame, and
 * the compositor handles a pure `rotate` for free. GSAP owns the entrance only.
 *
 * A full revolution would normally hide half the set below the horizon at any
 * moment — so every brand is placed on its ring twice, 180° apart. The copy that
 * sets on one side is the copy that rises on the other, which keeps each partner
 * permanently in frame without the two ever being visible together.
 *
 * Periods share no small common factor, so the three rings never settle into a
 * repeating pattern the eye can lock onto.
 */
export const ORBIT = {
  /** Seconds per revolution, inner ring → outer ring. */
  periods: [22, 28, 36],
  /** Alternating direction gives the depth a shear rather than a spin. */
  reversed: [false, true, false],
  /** Entrance, played once when the section is reached. */
  ringIn: 1.15,
  domeIn: 1.5,
  chipIn: 0.74,
  /** The word rising inside the dome, once the partners have arrived. */
  markIn: 1.25,
  /** Seconds per revolution of the dome itself. */
  domePeriod: 42,
} as const;

/**
 * Hero depth stack. Higher factor = closer to camera = travels further.
 * `z` is the plane position in the WebGL scene; `factor` drives the CSS
 * fallback so both paths read as the same shot.
 */
export const DEPTH = {
  city: { z: -14, factor: 0.04 },
  building: { z: -8, factor: 0.1 },
  grid: { z: -4, factor: 0.18 },
  foreground: { z: -1.5, factor: 0.28 },
} as const;

/**
 * Scroll distances, expressed in viewport heights.
 *
 * The two sequenced acts are longer than they need to be to *play* — that is
 * the point. Each stage has to survive a fast scroll long enough to be read, and
 * the only currency for that is scroll distance: a scrubbed timeline has no
 * duration of its own, so the reader's speed is the playback speed.
 */
export const SCROLL = {
  heroPinDesktop: 1.4,
  heroPinMobile: 1.0,
  atozPinDesktop: 4.6,
  atozPinMobile: 3.2,
  servicesPinDesktop: 4.6,
  servicesPinMobile: 3.4,
} as const;

/** Scrub smoothing — seconds of catch-up lag on a scrubbed timeline. */
export const SCRUB = {
  hero: 1.1,
  atoz: 0.9,
  services: 0.8,
} as const;

/**
 * The intro. Step values are absolute timeline positions.
 *
 * The veil lifts *before* the hero layers move: both are near-black, so the
 * wipe itself is invisible and the hero genuinely appears to emerge from the
 * dark rather than being uncovered. The logo outlives the veil — it is still
 * travelling to the nav while the hero resolves behind it.
 */
export const INTRO = {
  at: {
    stroke: 0,
    fill: 0.9,
    sweep: 1.15,
    toNav: 1.62,
    veilOut: 1.8,
    heroLayers: 1.95,
  },
  /** If assets are still loading at this point, the logo loops instead of a spinner. */
  assetDeadline: 2.6,
  /** Repeat visits inside a session skip to this short form. */
  shortForm: 0.4,
  /** Reduced-motion: a single calm settle, nothing else. */
  reducedForm: 0.3,
  sessionKey: 'mpe.intro.seen',
} as const;

/** Custom cursor feel. */
export const CURSOR = {
  dotLerp: 0.9,
  ringLerp: 0.16,
  ringSize: 34,
  ringSizeExpanded: 92,
  dotSize: 5,
} as const;

/** Magnetic buttons — restrained on purpose. */
export const MAGNET = {
  strength: 0.18,
  maxOffset: 8,
  radius: 90,
  release: 0.5,
} as const;

/** Breakpoint used to split desktop and mobile motion behaviour. */
export const BREAKPOINT = {
  desktop: '(min-width: 1024px)',
  mobile: '(max-width: 1023px)',
  reduced: '(prefers-reduced-motion: reduce)',
  finePointer: '(pointer: fine)',
} as const;
