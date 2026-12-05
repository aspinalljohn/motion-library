import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeInOut, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'redacted-reveal',
  name: 'Redacted Reveal',
  category: 'Annotations',
  kind: 'scene',
  purpose: 'Editorial document card where key phrases start hidden under solid censorship bars and wipe away left-to-right beat by beat to reveal the highlighted claim underneath.',
  whenToUse: 'When uncovering a hidden metric, surprising clause, or root cause step by step ("here is what was actually buried in the report", "the part nobody mentions").',
  avoid: 'Dense paragraphs over 45 words or more than 4 redacted spans, which crowd the card and slow the pacing.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'kicker', type: 'string', default: "'AUDIT EXCERPT'", description: 'Short uppercase label at top-left of the document card.'},
    {name: 'docMeta', type: 'string', default: "'DOC 04-B'", description: 'Short reference code at top-right of the card.'},
    {name: 'heading', type: 'string', default: "''", description: 'Headline inside the document card.'},
    {name: 'segments', type: 'Array<{text, redact?, tone?}>', default: '[]', description: 'Ordered text segments; segments with redact: true start covered and wipe open in sequence.'},
    {name: 'footnote', type: 'string', default: "''", description: 'Optional verification line revealed once all bars clear.'},
  ],
  sources: [
    {creator: 'Documentary reference', videoId: 'round3-documentary', t: '0:00', seconds: 0, note: 'Editorial document card with dark redaction bars that wipe away left-to-right beat by beat to reveal highlighted phrases.'},
  ],
};

export default function RedactedReveal({
  theme: th = 'studio',
  kicker = 'AUDIT EXCERPT',
  docMeta = 'DOC 04-B',
  heading = '',
  segments = [],
  footnote = '',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';

  const cardIn = springAt(t, ts(0.08), {damping: 20, stiffness: 130, fps});
  const out = ramp(t, dur - 0.38, 0.38, easeIn);

  // Assign sequential reveal indices to redacted segments.
  let redactCount = 0;
  const indexed = (segments || []).map((seg) => (
    seg && seg.redact ? {...seg, rIdx: redactCount++} : {...seg, rIdx: -1}
  ));

  // Distribute redaction wipes evenly between ts(0.95) and ts(3.55).
  const firstReveal = ts(0.95);
  const revealSpan = Math.max(ts(0.6), ts(2.2));
  const revealDur = ts(0.46);
  const stepGap = redactCount > 1 ? revealSpan / (redactCount - 1) : 0;
  const lastDoneAt = redactCount > 0 ? firstReveal + (redactCount - 1) * stepGap + revealDur : ts(1.0);
  const footIn = ramp(t, lastDoneAt + ts(0.1), ts(0.38), easeOutExpo);

  const highlightStyle = (tone) => {
    if (tone === 'positive') return {bg: c.positive, fg: c.bg};
    if (tone === 'warning') return {bg: c.warning, fg: c.bg};
    return {bg: c.accent, fg: c.onAccent};
  };

  const cardW = 1360;
  const cardX = (1920 - cardW) / 2;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 16 * u}px)`}}>
        <div style={{
          position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2,
          width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            width: cardW,
            borderRadius: theme.radius.card,
            background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
            border: `${theme.hairline}px solid ${c.line}`,
            boxShadow: theme.shadow,
            padding: '54px 72px 58px',
            opacity: clamp01(cardIn * 2),
            transform: `translateY(${(1 - cardIn) * 44}px) scale(${lerp(0.96, 1, clamp01(cardIn))})`,
            display: 'flex', flexDirection: 'column', gap: 34,
          }}>
            {/* Top editorial bar */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              paddingBottom: 22, borderBottom: `${theme.hairline}px solid ${c.line}`,
            }}>
              <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                <div style={{
                  width: 12, height: 12, borderRadius: theme.radius.small > 0 ? 3 : 0,
                  background: c.accent, boxShadow: theme.glow(c.accent),
                }} />
                <div style={font(theme, 'label', {fontSize: 20, color: c.accent})}>
                  {kicker}
                </div>
              </div>
              {docMeta && (
                <div style={font(theme, 'label', {
                  fontSize: 18, color: c.textDim, fontVariantNumeric: 'tabular-nums',
                })}>
                  {docMeta}
                </div>
              )}
            </div>

            {/* Heading */}
            {heading && (
              <div style={font(theme, 'display', {
                fontSize: 56, lineHeight: 1.1, color: c.text,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              })}>
                {heading}
              </div>
            )}

            {/* Body with redaction bars */}
            <div style={font(theme, 'body', {
              fontSize: 42, lineHeight: 1.62, color: c.textMuted,
            })}>
              {indexed.map((seg, idx) => {
                if (!seg.redact) {
                  return <span key={idx}>{seg.text}</span>;
                }
                const startAt = firstReveal + seg.rIdx * stepGap;
                const wipe = ramp(t, startAt, revealDur, easeInOut);
                const hl = highlightStyle(seg.tone);
                const barScale = Math.max(0, 1 - wipe);
                const sweeping = wipe > 0.02 && wipe < 0.98;

                return (
                  <span
                    key={idx}
                    style={{
                      position: 'relative', display: 'inline-block',
                      padding: '2px 12px', margin: '0 3px',
                      borderRadius: theme.radius.small > 0 ? Math.min(theme.radius.small, 8) : 0,
                      background: hl.bg, color: hl.fg, fontWeight: 700,
                      verticalAlign: 'baseline', lineHeight: 1.32,
                    }}
                  >
                    <span style={{opacity: wipe > 0.05 ? 1 : 0}}>{seg.text}</span>

                    {/* Solid dark redaction bar wiping left-to-right */}
                    {barScale > 0.004 && (
                      <span style={{
                        position: 'absolute', inset: -2,
                        borderRadius: theme.radius.small > 0 ? Math.min(theme.radius.small, 6) : 0,
                        background: c.bg,
                        border: `${theme.hairline}px solid ${c.line}`,
                        transform: `scaleX(${barScale})`,
                        transformOrigin: 'right center',
                        display: 'block',
                      }} />
                    )}

                    {/* Leading edge scan line during wipe */}
                    {sweeping && (
                      <span style={{
                        position: 'absolute', top: -4, bottom: -4,
                        left: `${wipe * 100}%`, width: 3,
                        background: flat ? c.accent : c.text,
                        boxShadow: theme.glow(c.accent),
                        transform: 'translateX(-50%)',
                        display: 'block',
                      }} />
                    )}
                  </span>
                );
              })}
            </div>

            {/* Footnote / status bar */}
            {footnote && (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                paddingTop: 22, borderTop: `${theme.hairline}px solid ${c.line}`,
                opacity: footIn, transform: `translateY(${(1 - footIn) * 10}px)`,
              }}>
                <div style={font(theme, 'body', {fontSize: 22, color: c.textDim})}>
                  {footnote}
                </div>
                <div style={{
                  padding: '6px 14px', borderRadius: theme.radius.pill,
                  background: c.surface2, border: `${theme.hairline}px solid ${c.line}`,
                  ...font(theme, 'label', {fontSize: 15, color: c.textMuted}),
                }}>
                  DECLASSIFIED
                </div>
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <RedactedReveal
      theme={theme}
      kicker="INTERNAL BENCHMARK"
      docMeta="LOG 09-A · 180 RUNS"
      heading="Where the team actually lost time"
      segments={[
        {text: 'Across 180 weekly handoffs, '},
        {text: '64% of delays', redact: true, tone: 'accent'},
        {text: ' happened before a single prompt ran. Once intake was routed through '},
        {text: 'one shared schema', redact: true, tone: 'positive'},
        {text: ', review time fell from four hours to '},
        {text: 'eleven minutes', redact: true, tone: 'warning'},
        {text: '.'},
      ]}
      footnote="Measured across Q3 automated pipeline logs"
    />
  );
}
