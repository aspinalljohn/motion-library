import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'terminal-playback',
  name: 'Terminal Playback',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Shows a CLI command typing itself into a styled macOS-style terminal window, streaming color-coded stdout lines one by one, and finishing with a clean exit-status pill.',
  whenToUse: 'When demonstrating a shell command, CLI workflow, build run, or automated script output ("run this one command and watch what happens").',
  avoid: 'Walls of raw logs longer than 8 lines: keep the stdout trimmed to the 4 to 7 lines that prove the outcome.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "'zsh — ~/workspace'", description: 'Window title shown in the terminal header bar.'},
    {name: 'promptSymbol', type: 'string', default: "'$'", description: 'Shell prompt prefix before the command.'},
    {name: 'command', type: 'string', default: "''", description: 'Command typed character by character with a blinking cursor.'},
    {name: 'lines', type: '{text, tone?}[]', default: '[]', description: 'Stdout lines streamed after the command. tone: default | muted | info | positive | warning | negative | accent.'},
    {name: 'statusLabel', type: 'string', default: "'Done in 1.4s'", description: 'Final exit-status pill text stamped when output finishes.'},
    {name: 'exitCode', type: 'number', default: '0', description: 'Process exit code (0 shows positive status, non-zero shows negative).'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-tech-ui', t: '0:00', seconds: 0, note: 'Dark macOS-style terminal window typing a shell command with blinking cursor, streaming color-coded stdout lines, and stamping an exit-status pill.'},
  ],
};

const MONO = '"SF Mono", ui-monospace, "JetBrains Mono", Menlo, Monaco, Consolas, monospace';

function StatusIcon({ok, size, color}) {
  const p = {fill: 'none', stroke: color, strokeWidth: 2.8, strokeLinecap: 'round', strokeLinejoin: 'round'};
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      {ok ? <path d="M5 12.5l4.5 4.5L19 7" {...p} /> : <path d="M6 6l12 12M18 6L6 18" {...p} />}
    </svg>
  );
}

export default function TerminalPlayback({
  theme: th = 'studio',
  title = 'zsh — ~/workspace',
  promptSymbol = '$',
  command = '',
  lines = [],
  statusLabel = 'Done in 1.4s',
  exitCode = 0,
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

  const visibleLines = (lines || []).slice(0, 8);
  const ok = exitCode === 0;

  // Timeline
  const winIn = springAt(t, ts(0.08), {damping: 20, stiffness: 130, fps});
  const typeStart = ts(0.45);
  const typeDur = Math.max(ts(0.45), Math.min(ts(1.45), command.length / 36));
  const typeEnd = typeStart + typeDur;
  const typedCount = Math.round(command.length * ramp(t, typeStart, typeDur, (x) => clamp01(x)));
  const typingDone = t >= typeEnd;

  const streamStart = typeEnd + ts(0.22);
  const lineGap = visibleLines.length > 0
    ? Math.min(ts(0.32), Math.max(ts(0.14), (dur - ts(1.35) - streamStart) / Math.max(1, visibleLines.length)))
    : ts(0.25);
  const streamEnd = streamStart + visibleLines.length * lineGap;
  const statusAt = Math.min(dur - ts(0.85), streamEnd + ts(0.18));
  const statusIn = springAt(t, statusAt, {damping: 16, stiffness: 170, fps});
  const out = ramp(t, dur - 0.45, 0.45, easeIn);

  const cursorBlink = Math.floor(t * 2.4) % 2 === 0;
  const showCmdCursor = !typingDone || t < streamStart;
  const showIdleCursor = t >= statusAt + ts(0.12);

  const toneColor = (tone) => ({
    positive: c.positive,
    negative: c.negative,
    warning: c.warning,
    accent: c.accent,
    info: c.accent2,
    muted: c.textMuted,
    default: c.text,
  }[tone] || c.text);

  const winW = 1480;
  const winX = (1920 - winW) / 2;
  const winY = 148;
  const dotRadius = theme.radius.small === 0 ? 0 : 999;
  const statusColor = ok ? c.positive : c.negative;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 18 * u}px)`}}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          <div style={{
            position: 'absolute', left: winX, top: winY, width: winW,
            opacity: clamp01(winIn * 2),
            transform: `translateY(${(1 - winIn) * 44}px) scale(${lerp(0.96, 1, winIn)})`,
            borderRadius: theme.radius.card,
            background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
            border: `${theme.hairline}px solid ${c.line}`,
            boxShadow: theme.shadow,
            overflow: 'hidden',
          }}>
            {/* Window header */}
            <div style={{
              height: 64, padding: '0 26px', display: 'flex', alignItems: 'center',
              background: c.surface2, borderBottom: `${theme.hairline}px solid ${c.line}`,
              position: 'relative',
            }}>
              <div style={{display: 'flex', alignItems: 'center', gap: 11}}>
                {[c.negative, c.warning, c.positive].map((col, idx) => (
                  <div key={idx} style={{
                    width: 14, height: 14, borderRadius: dotRadius,
                    background: flat ? c.textDim : col, opacity: flat ? 0.55 : 0.9,
                  }} />
                ))}
              </div>
              <div style={{
                position: 'absolute', left: '50%', transform: 'translateX(-50%)',
                fontFamily: MONO, fontSize: 21, fontWeight: 500, color: c.textMuted,
                whiteSpace: 'nowrap', maxWidth: 820, overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
                {title}
              </div>
              <div style={{
                marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 9,
                ...font(theme, 'label', {fontSize: 15, color: t >= statusAt ? statusColor : c.textDim}),
              }}>
                <div style={{
                  width: 9, height: 9, borderRadius: dotRadius,
                  background: t >= statusAt ? statusColor : c.accent,
                  opacity: t >= statusAt ? 1 : (0.45 + 0.55 * Math.abs(Math.sin(t * 5))),
                }} />
                {t >= statusAt ? (ok ? 'READY' : 'FAILED') : 'RUNNING'}
              </div>
            </div>

            {/* Terminal body */}
            <div style={{
              padding: '38px 46px 34px', minHeight: 620, display: 'flex', flexDirection: 'column',
              fontFamily: MONO, fontSize: 28, lineHeight: 1.56,
            }}>
              {/* Command row */}
              <div style={{display: 'flex', alignItems: 'baseline', gap: 16, marginBottom: 22}}>
                <span style={{color: c.accent, fontWeight: 700, flex: 'none'}}>{promptSymbol}</span>
                <span style={{color: c.text, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                  {command.slice(0, typedCount)}
                  {showCmdCursor && (
                    <span style={{
                      display: 'inline-block', width: 15, height: 32, background: c.accent,
                      verticalAlign: 'text-bottom', marginLeft: 4,
                      opacity: !typingDone || cursorBlink ? 1 : 0,
                    }} />
                  )}
                </span>
              </div>

              {/* Streamed stdout lines */}
              <div style={{display: 'flex', flexDirection: 'column', gap: 11, flex: 1}}>
                {visibleLines.map((line, i) => {
                  const start = streamStart + i * lineGap;
                  const k = ramp(t, start, ts(0.28), easeOutExpo);
                  if (k <= 0) return null;
                  const col = toneColor(line.tone);
                  const accented = line.tone && line.tone !== 'default' && line.tone !== 'muted';
                  return (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      opacity: k, transform: `translateY(${(1 - k) * 14}px)`,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                      <div style={{
                        width: 4, height: 26, flex: 'none',
                        background: accented ? col : 'transparent',
                        borderRadius: theme.radius.small === 0 ? 0 : 2,
                      }} />
                      <span style={{color: col, overflow: 'hidden', textOverflow: 'ellipsis'}}>{line.text}</span>
                    </div>
                  );
                })}
                {showIdleCursor && (
                  <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 8, opacity: clamp01(statusIn)}}>
                    <span style={{color: c.accent, fontWeight: 700}}>{promptSymbol}</span>
                    <span style={{
                      display: 'inline-block', width: 14, height: 30, background: c.textMuted,
                      opacity: cursorBlink ? 0.85 : 0,
                    }} />
                  </div>
                )}
              </div>

              {/* Footer status bar */}
              <div style={{
                marginTop: 28, paddingTop: 22, borderTop: `${theme.hairline}px solid ${c.line}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <div style={{fontFamily: MONO, fontSize: 21, color: c.textDim}}>
                  {t >= statusAt ? `exit ${exitCode}` : `${Math.min(visibleLines.length, Math.max(0, Math.floor((t - streamStart) / lineGap) + 1))} / ${visibleLines.length} lines`}
                </div>
                {statusLabel && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 22px',
                    borderRadius: theme.radius.pill,
                    background: statusColor, color: c.bg,
                    opacity: clamp01(statusIn * 2),
                    transform: `translateY(${(1 - statusIn) * 12}px) scale(${lerp(0.9, 1, clamp01(statusIn))})`,
                    boxShadow: flat ? 'none' : theme.glow(statusColor),
                    ...font(theme, 'body', {fontSize: 23, fontWeight: 700, whiteSpace: 'nowrap'}),
                  }}>
                    <StatusIcon ok={ok} size={22} color={c.bg} />
                    {statusLabel}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <TerminalPlayback
      theme={theme}
      title="zsh — ~/workflows/digest"
      command="agent run daily-digest --sources inbox,calendar"
      lines={[
        {text: '→ Loading 3 workflow rules from ./rules.yaml', tone: 'muted'},
        {text: '→ Reading 18 unread threads and 4 calendar events', tone: 'info'},
        {text: '  grouped 6 action items across 2 active projects', tone: 'default'},
        {text: '  flagged 1 overdue reply (waiting 72h)', tone: 'warning'},
        {text: '✓ Wrote brief to ./out/2026-digest.md (412 words)', tone: 'positive'},
        {text: '✓ Queued morning summary for review', tone: 'accent'},
      ]}
      statusLabel="Done in 1.4s"
      exitCode={0}
    />
  );
}
