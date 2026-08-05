'use client';

/**
 * DESIGN → SUPPLY → BUILD → SUPPORT.
 *
 * A short film driven by scroll position. One scrubbed timeline owns the whole
 * sequence: the connector line draws, each stage takes the frame in turn, the
 * environment relights around it, and the line finally retracts into the mark
 * as the closing statement resolves.
 *
 * The section overlaps the hero by one viewport (see `.act` in the stylesheet),
 * so it rises out from under the pinned hero as pure scroll — no transform on
 * the seam, which is why it reads as one continuous shot rather than two
 * sections meeting.
 */

import { Fragment, useRef } from 'react';
import Image from 'next/image';
import { useGSAP } from '@gsap/react';

import { MarkGeometry } from '@/components/brand/Mark';
import ProcessSchematic from './ProcessSchematic';
import { gsap } from '@/lib/motion/gsap';
import { EASE, SCROLL, SCRUB, STAGGER } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';
import { media } from '@/lib/media/registry';
import type { Process as ProcessContent } from '@/lib/content/schema';
import s from './Process.module.css';

/**
 * Where each stage sits on the scrubbed timeline (0 → 1 across the section).
 *
 * `span` is deliberately much longer than the reveal it contains. A stage
 * finishes assembling about a third of the way through its own span and then
 * simply holds — that hold is the reading time, and it is the only thing that
 * stops a fast scroll wiping a panel before its last word has landed.
 */
const SEQUENCE = { start: 0.05, span: 0.195, closing: 0.8 };

/** Beats within a stage's span, measured from the stage's own start. */
const STAGE = {
  title: 0,
  caption: 0.02,
  keywords: 0.035,
  keywordDuration: 0.045,
  /** How long before the span ends the stage begins clearing. */
  exitLead: 0.04,
};

/**
 * The closing statement, as offsets from `SEQUENCE.closing`.
 *
 * `tail` is the length of the whole closing sequence and it is the constraint
 * everything else answers to: `closing + tail` must stay under 1, because a
 * scrubbed timeline has nowhere past its own end to play. Moving `closing` to
 * 0.93 once left this running to 1.14, so at full scroll the lead and trail were
 * still four fifths of the way through their masks and rendered clipped in half.
 * A viewport tall enough to hide the offset made it look fine, which is why it
 * came and went with browser zoom.
 *
 * It has to land well short of 1, not merely inside it. Ending at 0.99 was
 * technically complete and still wrong to read: the statement only stood still
 * for the last two percent of the act, so anyone who stopped scrolling a moment
 * early saw it mid-flight. Finishing at 0.925 leaves the last seven and a half
 * percent — several hundred pixels of scroll — with the sentence simply sitting
 * there, which is the only part of this a reader actually wants.
 */
const CLOSE = {
  retract: { at: 0, duration: 0.07 },
  markPulse: { at: 0.03, duration: 0.04 },
  markSettle: { at: 0.07, duration: 0.04 },
  fade: { at: 0.02, duration: 0.03 },
  lines: { at: 0.03, duration: 0.04, stagger: 0.012 },
  chars: { at: 0.04, duration: 0.055, stagger: 0.015 },
  tail: 0.13,
};

/** Ambient light per stage. Cool at the drawing board, warm on site. */
const STAGE_LIGHT = [
  { x: '24%', y: '38%', tint: '120 165 210' },
  { x: '46%', y: '54%', tint: '186 160 108' },
  { x: '66%', y: '40%', tint: '214 172 96' },
  { x: '82%', y: '58%', tint: '128 186 176' },
];

const TRACK = { x0: 96, x1: 1128, y: 66, markX: 52 };

export default function Process({ process }: { process: ProcessContent }) {
  const root = useRef<HTMLElement>(null);
  const { desktop, reducedMotion, ready } = useMotionProfile();

  const stages = process.stages;

  /*
   * The big letters come from the content, not from the component.
   *
   * They used to be the literals A / to / Z with `closing.emphasis` wired up as
   * an aria-label, so the field described the artwork instead of producing it —
   * editing it changed what screen readers heard and nothing that was drawn.
   * Outer tokens are set in the display serif, anything between them is the
   * small connector, which is the same shape for "A to Z" or "start to finish".
   */
  const emphasisParts = process.closing.emphasis.split(/\s+/).filter(Boolean);
  const nodeX = stages.map(
    (_, i) => TRACK.x0 + 40 + ((TRACK.x1 - TRACK.x0 - 40) / (stages.length - 1)) * i,
  );

  useGSAP(
    () => {
      if (!ready || reducedMotion || !root.current) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add({ desktop: '(min-width: 900px)', compact: '(max-width: 899px)' }, (ctx) => {
        const isDesktop = Boolean(ctx.conditions?.desktop);

        const tl = gsap.timeline({
          defaults: { ease: EASE.scrub },
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: SCRUB.atoz,
          },
        });

        /* The lit edge that announces the panel as it clears the hero. */
        tl.fromTo(q('[data-process-edge]'), { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0)
          .to(q('[data-process-edge]'), { opacity: 0, duration: 0.06 }, 0.08)
          .to(q('[data-process-headrule]'), { scaleX: 1, duration: 0.1 }, 0.02)
          .to(q('[data-process-backdrop]'), { yPercent: -6, scale: 1.08, duration: 1 }, 0);

        /* The connector line draws across the whole sequence. */
        const lineEnd = SEQUENCE.start + stages.length * SEQUENCE.span;
        if (isDesktop) {
          tl.fromTo(
            q('[data-process-line]'),
            { drawSVG: '0%' },
            { drawSVG: '0% 100%', duration: lineEnd - 0.02 },
            0.02,
          );
        } else {
          tl.fromTo(
            q('[data-process-rail-fill]'),
            { scaleX: 0 },
            { scaleX: 1, duration: lineEnd - 0.02 },
            0.02,
          );
        }

        /* Each stage takes the frame, then hands it on. */
        stages.forEach((stage, i) => {
          const at = SEQUENCE.start + i * SEQUENCE.span;
          const out = at + SEQUENCE.span - STAGE.exitLead;
          const last = i === stages.length - 1;

          const panel = q(`[data-panel="${stage.id}"]`);
          const title = q(`[data-panel="${stage.id}"] [data-panel-title]`);
          const caption = q(`[data-panel="${stage.id}"] [data-panel-caption]`);
          const keywords = q(`[data-panel="${stage.id}"] [data-panel-keyword]`);
          const schematic = q(`[data-panel="${stage.id}"] [data-schematic] path`);

          tl.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.02 }, at)
            .fromTo(title, { yPercent: 112 }, { yPercent: 0, duration: 0.06, ease: EASE.reveal }, at)
            .fromTo(
              caption,
              { clipPath: 'inset(0 100% 0 0)' },
              { clipPath: 'inset(0 0% 0 0)', duration: 0.05, ease: EASE.mask },
              at + STAGE.caption,
            )
            .fromTo(
              keywords,
              { yPercent: 130 },
              {
                yPercent: 0,
                duration: STAGE.keywordDuration,
                ease: EASE.reveal,
                stagger: STAGGER.scrubWords,
              },
              at + STAGE.keywords,
            );

          if (isDesktop && schematic.length) {
            tl.fromTo(
              schematic,
              { drawSVG: '0%' },
              { drawSVG: '0% 100%', duration: 0.08, stagger: 0.006, ease: EASE.mask },
              at + 0.02,
            );
          }

          /* Node + label activate as the line head reaches them. */
          if (isDesktop) {
            tl.fromTo(
              q(`[data-node-ring="${stage.id}"]`),
              { scale: 0.35, opacity: 0 },
              { scale: 1, opacity: 1, duration: 0.06, ease: EASE.reveal },
              at,
            ).to(q(`[data-node-label="${stage.id}"]`), { fill: 'var(--gold)', duration: 0.04 }, at);
          } else {
            tl.to(
              q(`[data-rail-node="${stage.id}"]`),
              { color: 'var(--gold)', duration: 0.04 },
              at,
            );
          }

          /* Relight the environment for this stage. */
          tl.to(q(`[data-light="${stage.id}"]`), { opacity: 1, duration: 0.07 }, at);
          if (i > 0) {
            tl.to(q(`[data-light="${stages[i - 1].id}"]`), { opacity: 0, duration: 0.07 }, at);
          }

          /* Hand off — the last stage dissolves into the closing instead. */
          if (!last) {
            tl.to(title, { yPercent: -112, duration: 0.05, ease: EASE.mask }, out)
              .to(caption, { clipPath: 'inset(0 0 0 100%)', duration: 0.04, ease: EASE.mask }, out)
              .to(panel, { opacity: 0, duration: 0.03 }, out + 0.02);

            if (isDesktop) {
              tl.to(q(`[data-node-ring="${stage.id}"]`), { opacity: 0.35, duration: 0.05 }, out).to(
                q(`[data-node-label="${stage.id}"]`),
                { fill: 'var(--paper-faint)', duration: 0.04 },
                out,
              );
            } else {
              tl.to(
                q(`[data-rail-node="${stage.id}"]`),
                { color: 'var(--paper-faint)', duration: 0.04 },
                out,
              );
            }
          }
        });

        /* ── closing ─────────────────────────────────────────────────────
           The drawn line retracts toward the mark: `drawSVG: '0% 0%'`
           collapses it to its start point, which is exactly where the cube
           sits. The sequence ends by returning to the brand. */
        const c = SEQUENCE.closing;
        const lastStage = stages[stages.length - 1];

        tl.to(q(`[data-panel="${lastStage.id}"]`), { opacity: 0, duration: 0.04 }, c)
          .to(q(`[data-light="${lastStage.id}"]`), { opacity: 0.4, duration: 0.06 }, c)
          .to(q('[data-node-ring]'), { opacity: 0, duration: 0.05, stagger: 0.01 }, c)
          .to(q('[data-node-label]'), { opacity: 0, duration: 0.05, stagger: 0.01 }, c);

        if (isDesktop) {
          tl.to(
            q('[data-process-line]'),
            { drawSVG: '0% 0%', duration: CLOSE.retract.duration, ease: EASE.mask },
            c + CLOSE.retract.at,
          );
        } else {
          tl.to(
            q('[data-process-rail-fill]'),
            { scaleY: 0, duration: CLOSE.retract.duration, ease: EASE.mask },
            c + CLOSE.retract.at,
          );
        }

        tl.to(
          q('[data-process-mark]'),
          { scale: 1.14, duration: CLOSE.markPulse.duration, ease: EASE.reveal },
          c + CLOSE.markPulse.at,
        )
          .to(
            q('[data-process-mark]'),
            { scale: 1, duration: CLOSE.markSettle.duration },
            c + CLOSE.markSettle.at,
          )
          .to(
            q('[data-closing]'),
            { opacity: 1, duration: CLOSE.fade.duration },
            c + CLOSE.fade.at,
          )
          .fromTo(
            q('[data-closing-line]'),
            { yPercent: 118 },
            {
              yPercent: 0,
              duration: CLOSE.lines.duration,
              ease: EASE.reveal,
              stagger: CLOSE.lines.stagger,
            },
            c + CLOSE.lines.at,
          )
          .fromTo(
            q('[data-closing-char]'),
            { yPercent: 116, scale: 0.86 },
            {
              yPercent: 0,
              scale: 1,
              duration: CLOSE.chars.duration,
              ease: EASE.reveal,
              stagger: CLOSE.chars.stagger,
            },
            c + CLOSE.chars.at,
          );

        return () => {
          tl.scrollTrigger?.kill();
        };
      });

      return () => mm.revert();
    },
    { dependencies: [ready, reducedMotion], scope: root },
  );

  const pin = desktop ? SCROLL.atozPinDesktop : SCROLL.atozPinMobile;
  const blueprint = media(process.media.blueprint);

  return (
    <section
      ref={root}
      className={s.act}
      data-act
      style={{ height: `${(1 + pin) * 100}vh` }}
      aria-label="Our process, from A to Z"
    >
      <div className={s.stage} data-stage>
        <span className={s.edge} data-process-edge aria-hidden="true" />

        <div className={s.backdrop} data-process-backdrop aria-hidden="true">
          <Image src={blueprint} alt="" sizes="100vw" placeholder="blur" loading="lazy" />
        </div>

        {stages.map((stage, i) => (
          <span
            key={stage.id}
            className={s.light}
            data-light={stage.id}
            aria-hidden="true"
            style={{
              background: `radial-gradient(58% 54% at ${STAGE_LIGHT[i % 4].x} ${STAGE_LIGHT[i % 4].y}, rgb(${STAGE_LIGHT[i % 4].tint} / 0.17) 0%, rgb(${STAGE_LIGHT[i % 4].tint} / 0.05) 40%, transparent 72%)`,
            }}
          />
        ))}

        <div className={s.inner}>
          <div className={s.head}>
            <span className="eyebrow">{process.eyebrow}</span>
            <span className={s.headRule} data-process-headrule aria-hidden="true" />
          </div>

          {/* ── desktop connector line ── */}
          <div className={s.track} aria-hidden="true">
            <svg className={s.trackSvg} viewBox="0 0 1200 132" preserveAspectRatio="xMidYMid meet">
              <g data-process-mark style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                <circle cx={TRACK.markX} cy={TRACK.y} r="26" className={s.node} />
                {/* 104×120 geometry scaled to 30×34.5 and centred on the node. */}
                <g transform={`translate(${TRACK.markX - 15} ${TRACK.y - 17.3}) scale(0.288)`}>
                  <MarkGeometry />
                </g>
              </g>

              <line
                x1={TRACK.x0}
                y1={TRACK.y}
                x2={TRACK.x1}
                y2={TRACK.y}
                className={s.trackBase}
              />
              <line
                x1={TRACK.x0}
                y1={TRACK.y}
                x2={TRACK.x1}
                y2={TRACK.y}
                className={s.trackDraw}
                data-process-line
              />

              {stages.map((stage, i) => (
                <g key={stage.id}>
                  <circle
                    cx={nodeX[i]}
                    cy={TRACK.y}
                    r="18"
                    className={s.nodeRing}
                    data-node-ring={stage.id}
                    opacity="0"
                  />
                  <circle cx={nodeX[i]} cy={TRACK.y} r="4.5" className={s.node} />
                  <text
                    x={nodeX[i]}
                    y={TRACK.y + 46}
                    textAnchor="middle"
                    className={s.nodeLabel}
                    data-node-label={stage.id}
                  >
                    {stage.label.toUpperCase()}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* ── compact connector rail ── */}
          <div className={s.rail} aria-hidden="true">
            <div className={s.railTrack}>
              <span className={s.railFill} data-process-rail-fill />
            </div>
            <div className={s.railNodes}>
              {stages.map((stage) => (
                <span
                  key={stage.id}
                  className={s.railNode}
                  data-rail-node={stage.id}
                  style={{ color: 'var(--paper-faint)' }}
                >
                  <span className={s.railDot} />
                  <span className={s.railLabel} style={{ color: 'inherit' }}>
                    {stage.label}
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* ── stage panels ── */}
          <div className={s.panels}>
            {stages.map((stage, i) => (
              <div key={stage.id} className={s.panel} data-panel={stage.id}>
                <div>
                  <span className={s.panelIndex}>{`0${i + 1} — ${stage.label}`}</span>
                  <span className={s.panelTitleMask}>
                    <span className={s.panelTitle} data-panel-title>
                      {stage.label}
                    </span>
                  </span>
                </div>

                <div>
                  <p className={s.panelCaption} data-panel-caption>
                    {stage.caption}
                  </p>
                  <div className={s.keywords}>
                    {stage.keywords.map((word) => (
                      <span key={word} className={s.keyword}>
                        <span style={{ display: 'block' }} data-panel-keyword>
                          {word}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                <ProcessSchematic id={stage.id} className={s.schematic} />
              </div>
            ))}

            {/* ── closing ──
                The three parts are one sentence, so they are separated by real
                whitespace rather than by layout alone. Without it the section
                copies and reads out as "We Do It FromAtoZDesign · Supply …";
                a flex container drops whitespace-only nodes, so nothing moves. */}
            <div className={s.closing} data-closing>
              <span className={s.closingLead}>
                <span style={{ display: 'block' }} data-closing-line>
                  {process.closing.lead}
                </span>
              </span>{' '}
              <span className={s.closingEmphasis}>
                {emphasisParts.map((part, i) => (
                  <Fragment key={`${part}-${i}`}>
                    {i > 0 ? ' ' : null}
                    <span
                      className={
                        i === 0 || i === emphasisParts.length - 1 ? s.closingChar : s.closingTo
                      }
                      data-closing-char
                    >
                      {part}
                    </span>
                  </Fragment>
                ))}
              </span>{' '}
              <span className={s.closingTrail}>
                <span style={{ display: 'block' }} data-closing-line>
                  {process.closing.trail}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
