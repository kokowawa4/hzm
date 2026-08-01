/**
 * MPE mark.
 *
 * ⚠️ PLACEHOLDER — this is a reconstruction of the cube mark from the reference
 * artwork, rebuilt as clean geometry so it can be stroke-drawn and assembled by
 * the intro. It is not the official MPE vector and must be replaced with the
 * real logo file before this goes anywhere near production. The intro timeline
 * targets the `data-mark-*` attributes below, so a replacement only needs to
 * carry the same three face paths and the same inner detail group.
 */

type Props = {
  className?: string;
  /** Faces start unfilled so the intro can hand strokes over to fills. */
  drawable?: boolean;
  title?: string;
};

/**
 * Just the geometry, in a 104×104 coordinate space. Exported separately so it
 * can be dropped into another SVG's coordinate system — a nested `<svg>` would
 * need explicit x/y/width/height and still resolve its own viewport, which is
 * what misplaces it inside a parent viewBox.
 */
export function MarkGeometry({ drawable = false }: { drawable?: boolean }) {
  return (
    <>
      <g data-mark-faces>
        {/* Top face */}
        <path
          data-mark-face="top"
          d="M52 8 L90.1 30 L52 52 L13.9 30 Z"
          fill="var(--gold-hi)"
          fillOpacity={drawable ? 0 : 0.92}
          stroke="var(--gold-hi)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Right face — the darkest plane, reads as the shadow side */}
        <path
          data-mark-face="right"
          d="M90.1 30 L90.1 74 L52 96 L52 52 Z"
          fill="var(--gold-dim)"
          fillOpacity={drawable ? 0 : 0.9}
          stroke="var(--gold)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Left face */}
        <path
          data-mark-face="left"
          d="M13.9 30 L52 52 L52 96 L13.9 74 Z"
          fill="var(--gold)"
          fillOpacity={drawable ? 0 : 0.8}
          stroke="var(--gold)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>

      {/* Inner fold detail — drawn last, gives the mark its constructed feel */}
      <g data-mark-detail stroke="var(--ink)" strokeOpacity="0.5" strokeWidth="1.4" fill="none">
        <path d="M52 30 L71 41 L52 52 L33 41 Z" />
        <path d="M71 41 L71 63 L52 74" />
        <path d="M33 41 L33 63 L52 74" />
      </g>
    </>
  );
}

export default function Mark({ className, drawable = false, title = 'MPE' }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 104 104"
      role="img"
      aria-label={title}
      data-mark
      fill="none"
    >
      <MarkGeometry drawable={drawable} />
    </svg>
  );
}
