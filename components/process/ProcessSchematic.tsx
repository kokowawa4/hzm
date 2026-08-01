/**
 * Per-stage technical schematics.
 *
 * Every visible line is a `path` so the whole diagram can be drawn by
 * DrawSVGPlugin as its stage activates — the drawing *is* the animation, which
 * is why these are line diagrams rather than icons with fills.
 */

const common = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.25,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

function Design() {
  return (
    <>
      <path d="M14 20 H106 V88 H14 Z" {...common} />
      <path d="M14 36 H106" {...common} opacity={0.5} />
      <path d="M38 36 V88" {...common} opacity={0.5} />
      <path d="M38 58 H106" {...common} opacity={0.5} />
      <path d="M70 58 V88" {...common} opacity={0.35} />
      <path d="M120 20 A 34 34 0 0 1 120 88" {...common} />
      <path d="M120 54 H150" {...common} />
      <path d="M150 44 L164 54 L150 64" {...common} />
    </>
  );
}

function Supply() {
  return (
    <>
      <path d="M16 40 L46 26 L76 40 L46 54 Z" {...common} />
      <path d="M16 40 V70 L46 84 V54" {...common} />
      <path d="M76 40 V70 L46 84" {...common} />
      <path d="M92 40 H132" {...common} />
      <path d="M120 30 L132 40 L120 50" {...common} />
      <path d="M92 70 H132" {...common} opacity={0.5} />
      <path d="M120 60 L132 70 L120 80" {...common} opacity={0.5} />
      <path d="M148 26 H180 V84 H148 Z" {...common} />
      <path d="M148 46 H180" {...common} opacity={0.5} />
      <path d="M148 64 H180" {...common} opacity={0.5} />
    </>
  );
}

function Build() {
  return (
    <>
      <path d="M18 88 V28 H90 V88" {...common} />
      <path d="M18 48 H90" {...common} opacity={0.6} />
      <path d="M18 68 H90" {...common} opacity={0.6} />
      <path d="M18 28 L90 68" {...common} opacity={0.3} />
      <path d="M90 28 L18 68" {...common} opacity={0.3} />
      <path d="M106 88 V44 L142 22 L178 44 V88" {...common} />
      <path d="M106 62 H178" {...common} opacity={0.5} />
      <path d="M142 22 V88" {...common} opacity={0.4} />
    </>
  );
}

function Support() {
  return (
    <>
      <path d="M52 20 L88 34 V62 C88 78 72 88 52 94 C32 88 16 78 16 62 V34 Z" {...common} />
      <path d="M30 58 H42 L48 44 L56 72 L62 58 H74" {...common} />
      <path d="M112 56 A 26 26 0 0 1 164 56" {...common} opacity={0.4} />
      <path d="M120 56 A 18 18 0 0 1 156 56" {...common} opacity={0.7} />
      <path d="M130 56 A 8 8 0 0 1 146 56" {...common} />
      <path d="M138 56 V80" {...common} opacity={0.5} />
      <path d="M112 80 H164" {...common} opacity={0.5} />
    </>
  );
}

const VARIANTS: Record<string, () => React.JSX.Element> = {
  design: Design,
  supply: Supply,
  build: Build,
  support: Support,
};

export default function ProcessSchematic({ id, className }: { id: string; className?: string }) {
  const Variant = VARIANTS[id];
  if (!Variant) return null;

  return (
    <svg className={className} viewBox="0 0 196 110" aria-hidden="true" data-schematic>
      <Variant />
    </svg>
  );
}
