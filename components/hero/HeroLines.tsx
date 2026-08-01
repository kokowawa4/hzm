/**
 * Hero line-work. Two separate planes so they can travel at different speeds:
 * the grid sits behind the subject, the brackets sit in front of it.
 *
 * Pure geometry, no text — this is instrumentation, not content, so nothing
 * here belongs in the CMS.
 */

export function TechnicalGrid() {
  const columns = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92];

  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1" opacity="0.13">
        {columns.map((c) => (
          <line key={c} x1={c * 1600} y1="0" x2={c * 1600} y2="900" />
        ))}
        <line x1="0" y1="180" x2="1600" y2="180" />
        <line x1="0" y1="720" x2="1600" y2="720" />
      </g>

      {/* Tick rail — the small increments are what make it read as measured. */}
      <g stroke="currentColor" strokeWidth="1" opacity="0.3">
        {Array.from({ length: 41 }, (_, i) => (
          <line key={i} x1={80 + i * 36} y1="180" x2={80 + i * 36} y2={i % 5 === 0 ? 166 : 173} />
        ))}
      </g>

      {/* Survey reticle, echoing the instrumentation motif in the reference. */}
      <g
        transform="translate(1300 300)"
        stroke="currentColor"
        fill="none"
        strokeWidth="1"
        opacity="0.26"
      >
        <circle r="128" />
        <circle r="86" opacity="0.7" />
        <circle r="34" opacity="0.5" />
        <line x1="-150" y1="0" x2="150" y2="0" opacity="0.6" />
        <line x1="0" y1="-150" x2="0" y2="150" opacity="0.6" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const outer = i % 6 === 0 ? 146 : 137;
          // Rounded: unrounded trig serialises to different precision on the
          // server and the client, which React reports as a hydration mismatch.
          const r = (n: number) => Math.round(n * 100) / 100;
          return (
            <line
              key={i}
              x1={r(Math.cos(a) * 128)}
              y1={r(Math.sin(a) * 128)}
              x2={r(Math.cos(a) * outer)}
              y2={r(Math.sin(a) * outer)}
            />
          );
        })}
      </g>
    </svg>
  );
}

export function ForegroundLines() {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g stroke="currentColor" fill="none" strokeWidth="1.25" opacity="0.42">
        {/* Frame brackets */}
        <polyline points="60,120 60,60 130,60" />
        <polyline points="1540,120 1540,60 1470,60" />
        <polyline points="60,780 60,840 130,840" />
        <polyline points="1540,780 1540,840 1470,840" />
      </g>

      {/* Construction diagonals — sparse, and never crossing the headline. */}
      <g stroke="currentColor" strokeWidth="1" opacity="0.16">
        <line x1="900" y1="900" x2="1380" y2="240" />
        <line x1="1010" y1="900" x2="1490" y2="240" />
        <line x1="1180" y1="900" x2="1600" y2="320" />
      </g>

      <g stroke="currentColor" strokeWidth="1" opacity="0.34">
        <line x1="1240" y1="470" x2="1420" y2="470" />
        <circle cx="1240" cy="470" r="3" fill="currentColor" stroke="none" />
        <line x1="1300" y1="560" x2="1440" y2="560" />
        <circle cx="1300" cy="560" r="3" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}
