/**
 * MPE mark — a hexagon holding an isometric cube whose three visible faces
 * carry the M, P and E.
 *
 * ⚠️ PLACEHOLDER GEOMETRY. Rebuilt from the supplied artwork rather than traced
 * from the original vector, so proportions are close but not exact. Replace it
 * with the official file before shipping — see the swap notes at the bottom.
 *
 * Construction: the hexagon's three faces are parallelograms, so each letter is
 * drawn once in a plain unit square and mapped onto its face by a matrix. That
 * is what puts the letters in perspective — no letterform is hand-distorted, so
 * fixing a letter means editing one upright path, not three skewed ones.
 *
 *   matrix(a b c d e f) maps (x,y) -> (a·x + c·y + e, b·x + d·y + f)
 *   so for a face at origin O with edge vectors U and V:
 *   a=U.x  b=U.y  c=V.x  d=V.y  e=O.x  f=O.y
 *
 * Stroke widths are in unit space and scale with the matrix, which is why the
 * letters thicken and thin correctly across the faces.
 */

type Props = {
  className?: string;
  /** Faces start unfilled so the intro can hand strokes over to fills. */
  drawable?: boolean;
  title?: string;
};

/* Hexagon: R = 60 to the top vertex, half-width = R·√3/2 ≈ 52. */
const T = '52,0';
const UR = '104,30';
const LR = '104,90';
const B = '52,120';
const LL = '0,90';
const UL = '0,30';
const C = '52,60';

/* Unit-square letterforms, drawn upright. The faces do the rest. */
const LETTER = {
  m: 'M0.16,0.84 L0.16,0.2 L0.5,0.56 L0.84,0.2 L0.84,0.84',
  p: 'M0.26,0.86 L0.26,0.16 L0.68,0.16 L0.68,0.5 L0.26,0.5',
  e: 'M0.76,0.16 L0.28,0.16 L0.28,0.84 L0.76,0.84 M0.28,0.5 L0.62,0.5',
} as const;

/* origin, U edge, V edge -> face matrix */
const FACE = {
  //  O = UL,  U = T-UL = (52,-30),  V = C-UL = (52,30)
  //  V must run from the letter's top to its bottom, so it points *into* the
  //  cube (toward C). Pointing it at T instead mirrors the M.
  top: 'matrix(52 -30 52 30 0 30)',
  //  O = UL,  U = C-UL = (52,30),   V = LL-UL = (0,60)
  left: 'matrix(52 30 0 60 0 30)',
  //  O = C,   U = UR-C = (52,-30),  V = B-C  = (0,60)
  right: 'matrix(52 -30 0 60 52 60)',
} as const;

function Letter({ face, d }: { face: keyof typeof FACE; d: string }) {
  return (
    <g transform={FACE[face]} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* Gold edge first, light core over it — the ribbon read of the original. */}
      <path d={d} stroke="var(--gold)" strokeWidth="0.28" />
      <path d={d} stroke="var(--paper)" strokeWidth="0.155" />
    </g>
  );
}

export function MarkGeometry({ drawable = false }: { drawable?: boolean }) {
  return (
    <>
      {/* Rounded hexagon body. The wide round-joined stroke is what rounds the
          six corners — cheaper and crisper than arcs in the path data. */}
      <polygon
        points={`${T} ${UR} ${LR} ${B} ${LL} ${UL}`}
        fill="var(--ink-2)"
        fillOpacity={drawable ? 0 : 1}
        stroke="var(--ink-2)"
        strokeWidth="9"
        strokeLinejoin="round"
        opacity={drawable ? 0 : 1}
      />

      <g data-mark-faces fill="none" strokeLinejoin="round">
        <path
          data-mark-face="top"
          d={`M${T} L${UR} L${C} L${UL} Z`}
          fill="var(--gold-hi)"
          fillOpacity={drawable ? 0 : 0.14}
          stroke="var(--gold-hi)"
          strokeWidth="2"
        />
        <path
          data-mark-face="right"
          d={`M${UR} L${LR} L${B} L${C} Z`}
          fill="var(--gold)"
          fillOpacity={drawable ? 0 : 0.07}
          stroke="var(--gold)"
          strokeWidth="2"
        />
        <path
          data-mark-face="left"
          d={`M${UL} L${C} L${B} L${LL} Z`}
          fill="var(--gold)"
          fillOpacity={drawable ? 0 : 0.1}
          stroke="var(--gold)"
          strokeWidth="2"
        />
      </g>

      {/* The letters are the detail pass — the intro draws them last. */}
      <g data-mark-detail>
        <Letter face="top" d={LETTER.m} />
        <Letter face="left" d={LETTER.p} />
        <Letter face="right" d={LETTER.e} />
      </g>
    </>
  );
}

export default function Mark({ className, drawable = false, title = 'MPE' }: Props) {
  return (
    <svg
      className={className}
      viewBox="-6 -6 116 132"
      role="img"
      aria-label={title}
      data-mark
      fill="none"
    >
      <MarkGeometry drawable={drawable} />
    </svg>
  );
}

/*
 * ── Swapping in the official vector ──────────────────────────────────────────
 * Export the logo as SVG and replace `MarkGeometry`'s contents, keeping:
 *   • three paths carrying data-mark-face="top" | "right" | "left"
 *   • a group carrying data-mark-detail
 * The intro (components/intro/IntroDirector.tsx) draws the faces, hands their
 * strokes over to fills, then draws the detail group — so anything with a
 * stroke inside those hooks animates without further changes.
 */
