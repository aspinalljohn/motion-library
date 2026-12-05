import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'agent-tool-trace',
  name: 'Agent Tool Trace',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'Visualizes a vertical AI execution trace (Prompt -> Tool Call -> Tool Call -> Output) where each step slides in, runs a live progress spinner and bar, resolves to a check icon, and stamps its latency badge.',
  whenToUse: 'When explaining what an AI agent does under the hood across tool calls ("first it reads the prompt, calls two tools, and returns the final brief").',
  avoid: 'More than 4 steps in one trace: group minor sub-calls so each card stays legible at 1080p.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "'Agent execution'", description: 'Heading above the trace.'},
    {name: 'steps', type: '{kind, label, detail, latency}[]', default: '[]', description: 'Up to 4 steps. kind: prompt | tool | output.'},
    {name: 'totalLabel', type: 'string', default: "'Total 2.1s'", description: 'Final latency summary pill shown once all steps resolve.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-tech-ui', t: '0:00', seconds: 0, note: 'Vertical AI agent execution trace with step cards, animated spinner/progress bar resolving to checkmarks, and stamped latency badges.'},
  ],
};

const MONO = '"SF Mono", ui-monospace, "JetBrains Mono", Menlo, Monaco, Consolas, monospace';

const KIND_LABEL = {
  prompt: 'PROMPT',
  tool: 'TOOL CALL',
  output: 'OUTPUT',
};

function CheckIcon({size, color}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      <path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SpinnerIcon({size, color, angle}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none', transform: `rotate(${angle}deg)`}}>
      <circle cx="12" cy="12" r="9" fill="none" stroke={color} strokeOpacity="0.24" strokeWidth="2.6" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export default function AgentToolTrace({
  theme: th = 'studio',
  title = 'Agent execution',
  steps = [],
  totalLabel = 'Total 2.1s',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';

  const list = (steps || []).slice(0, 4);
  const count = Math.max(1, list.length);

  // Timeline: distribute step start & resolve cleanly across [0.35s, 4.45s]
  const titleIn = ramp(t, ts(0.05), ts(0.45), easeOutExpo);
  const traceStart = ts(0.32);
  const span = Math.max(ts(1.2), Math.min(ts(4.15), dur - ts(1.35)));
  const slot = span / count;
  const runDur = slot * 0.68;
  const allDoneAt = traceStart + (count - 1) * slot + runDur;
  const totalIn = springAt(t, allDoneAt + ts(0.05), {damping: 16, stiffness: 170, fps});
  const out = ramp(t, dur - 0.45, 0.45, easeIn);

  const stackW = 1420;
  const stackX = (1920 - stackW) / 2;
  const stackY = 205;
  const cardH = 148;
  const gap = 26;
  const railX = 36;
  const nodeSize = 46;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 18 * u}px)`}}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          {/* Header */}
          <div style={{
            position: 'absolute', left: stackX, top: 96, width: stackW,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={font(theme, 'display', {
              fontSize: 66, lineHeight: 1, color: c.text,
              opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            })}>
              {title}
            </div>

            {/* Total latency / running pill */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 11, padding: '10px 22px',
              borderRadius: theme.radius.pill,
              background: t >= allDoneAt ? c.positive : c.surface2,
              color: t >= allDoneAt ? c.bg : c.textMuted,
              border: `${theme.hairline}px solid ${t >= allDoneAt ? c.positive : c.line}`,
              opacity: titleIn,
              transform: `scale(${t >= allDoneAt ? lerp(0.92, 1, clamp01(totalIn)) : 1})`,
              ...font(theme, 'body', {fontSize: 22, fontWeight: 700, whiteSpace: 'nowrap'}),
            }}>
              {t >= allDoneAt ? (
                <>
                  <CheckIcon size={20} color={c.bg} />
                  {totalLabel}
                </>
              ) : (
                <>
                  <SpinnerIcon size={20} color={c.accent} angle={t * 360} />
                  Running trace
                </>
              )}
            </div>
          </div>

          {/* Trace stack */}
          <div style={{position: 'absolute', left: stackX, top: stackY, width: stackW}}>
            {list.map((step, i) => {
              const enterAt = traceStart + i * slot;
              const resolveAt = enterAt + runDur;
              const cardIn = springAt(t, enterAt, {damping: 18, stiffness: 150, fps});
              const progress = ramp(t, enterAt + ts(0.08), runDur - ts(0.08), easeOutExpo);
              const resolved = t >= resolveAt;
              const checkPop = springAt(t, resolveAt, {damping: 14, stiffness: 190, fps});
              const badgePop = springAt(t, resolveAt + ts(0.04), {damping: 16, stiffness: 175, fps});
              const lineDraw = i < list.length - 1 ? ramp(t, resolveAt, slot - runDur + ts(0.12), easeOutExpo) : 0;

              const isOutput = step.kind === 'output';
              const accentCol = isOutput ? c.accent : c.positive;
              const topY = i * (cardH + gap);

              return (
                <React.Fragment key={i}>
                  {/* Vertical connector to next step */}
                  {i < list.length - 1 && (
                    <div style={{
                      position: 'absolute',
                      left: railX - 1.5,
                      top: topY + cardH / 2 + nodeSize / 2 + 4,
                      width: 3,
                      height: cardH + gap - nodeSize - 8,
                      background: c.line,
                      opacity: clamp01(cardIn),
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        width: '100%', height: '100%',
                        background: c.accent,
                        transform: `scaleY(${lineDraw})`, transformOrigin: 'top center',
                      }} />
                    </div>
                  )}

                  {/* Row */}
                  <div style={{
                    position: 'absolute', left: 0, top: topY, width: stackW, height: cardH,
                    display: 'flex', alignItems: 'center', gap: 28,
                    opacity: clamp01(cardIn * 2),
                    transform: `translateY(${(1 - cardIn) * 28}px)`,
                  }}>
                    {/* Left rail node */}
                    <div style={{
                      width: railX * 2, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
                    }}>
                      <div style={{
                        width: nodeSize, height: nodeSize, borderRadius: theme.radius.pill,
                        background: resolved ? accentCol : c.surface2,
                        border: `${theme.hairline * 1.5}px solid ${resolved ? accentCol : c.accent}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transform: `scale(${resolved ? lerp(0.85, 1, clamp01(checkPop)) : 1})`,
                        boxShadow: resolved && !flat ? theme.glow(accentCol) : 'none',
                      }}>
                        {resolved ? (
                          <CheckIcon size={24} color={isOutput ? c.onAccent : c.bg} />
                        ) : (
                          <SpinnerIcon size={24} color={c.accent} angle={t * 420} />
                        )}
                      </div>
                    </div>

                    {/* Step card */}
                    <div style={{
                      position: 'relative', flex: 1, height: '100%',
                      borderRadius: theme.radius.card,
                      background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
                      border: `${theme.hairline}px solid ${!resolved && cardIn > 0.2 ? c.accent : c.line}`,
                      boxShadow: theme.shadow,
                      padding: '24px 32px',
                      display: 'flex', alignItems: 'center', gap: 24,
                      overflow: 'hidden',
                    }}>
                      <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10}}>
                        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                          <span style={{
                            padding: '5px 12px', borderRadius: theme.radius.small,
                            background: isOutput ? c.accent : c.surface2,
                            color: isOutput ? c.onAccent : c.accent2,
                            border: `${theme.hairline}px solid ${isOutput ? c.accent : c.line}`,
                            ...font(theme, 'label', {fontSize: 15, lineHeight: 1.1, whiteSpace: 'nowrap'}),
                          }}>
                            {KIND_LABEL[step.kind] || 'STEP'}
                          </span>
                          <span style={font(theme, 'body', {
                            fontSize: 30, fontWeight: 700, color: c.text,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          })}>
                            {step.label}
                          </span>
                        </div>
                        <div style={{
                          fontFamily: MONO, fontSize: 22, color: c.textMuted,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                        }}>
                          {step.detail}
                        </div>
                      </div>

                      {/* Latency badge */}
                      <div style={{
                        flex: 'none', minWidth: 112, display: 'flex', justifyContent: 'flex-end',
                      }}>
                        {resolved ? (
                          <div style={{
                            padding: '9px 18px', borderRadius: theme.radius.pill,
                            background: c.surface2, border: `${theme.hairline}px solid ${c.line}`,
                            fontFamily: MONO, fontSize: 22, fontWeight: 700, color: accentCol,
                            fontVariantNumeric: 'tabular-nums',
                            opacity: clamp01(badgePop * 2),
                            transform: `scale(${lerp(0.84, 1, clamp01(badgePop))})`,
                            whiteSpace: 'nowrap',
                          }}>
                            {step.latency}
                          </div>
                        ) : (
                          <div style={{
                            fontFamily: MONO, fontSize: 20, color: c.textDim, whiteSpace: 'nowrap',
                          }}>
                            running…
                          </div>
                        )}
                      </div>

                      {/* Bottom progress bar */}
                      <div style={{
                        position: 'absolute', left: 0, right: 0, bottom: 0, height: 4,
                        background: c.line, opacity: resolved ? 0.35 : 0.7,
                      }}>
                        <div style={{
                          width: '100%', height: '100%',
                          background: resolved ? accentCol : c.accent,
                          transform: `scaleX(${progress})`, transformOrigin: 'left center',
                        }} />
                      </div>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AgentToolTrace
      theme={theme}
      title="Agent execution"
      totalLabel="Total 2.1s"
      steps={[
        {kind: 'prompt', label: 'User instruction', detail: '"Triage today\'s support queue and draft replies for urgent bugs"', latency: '0.2s'},
        {kind: 'tool', label: 'fetch_tickets', detail: 'status="open" window="24h"  →  42 tickets returned', latency: '0.6s'},
        {kind: 'tool', label: 'cluster_issues', detail: 'threshold=0.85  →  5 root causes ranked by volume', latency: '0.9s'},
        {kind: 'output', label: 'Structured brief', detail: '3 priority fixes flagged · 5 reply templates ready', latency: '0.4s'},
      ]}
    />
  );
}
