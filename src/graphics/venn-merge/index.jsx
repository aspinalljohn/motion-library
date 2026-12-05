import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'venn-merge',
  name: 'Venn Merge',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'Two or three ingredients start apart while a red pill names what goes wrong without them; then the circles slide together, the overlap gets a check and a result label. Variant: one circle stays missing as a dashed ghost and the failure pill sits in the gap.',
  whenToUse: 'When you say it takes all of X, Y and Z ("context, prompt and tools, or the agent falls over"). Use missing when you explain what happens if one piece is skipped, one beat per missing piece.',
  avoid: 'More than 3 circles or circle names longer than 2 words. Failure labels longer than 2 words. Ideas that are a sequence, not an overlap (use keyword-chain).',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading top-left.'},
    {name: 'circles', type: 'string[]', default: '[]', description: '2 or 3 circle names (top first, then clockwise). Each gets a skin tint.'},
    {name: 'failures', type: 'string[]', default: '[]', description: 'Labels the red pill cycles through while the circles are apart (or in the gap when one is missing).'},
    {name: 'result', type: 'string', default: "''", description: 'What the full overlap gives you; shown as a callout from the check.'},
    {name: 'missing', type: 'number | null', default: 'null', description: 'Index of a circle that never arrives: it stays a dashed ghost, the rest merge and the failure pill takes the centre instead of the check.'},
    {name: 'failGap', type: 'number', default: '0.95', description: 'Seconds each failure label holds.'},
  ],
  sources: [{creator: 'Ali Abdaal', videoId: 'Y0-xv7bNVvU', t: '17:06', seconds: 1026, note: 'Three pastel circles (Goal, Plan, System) with a red X pill in the gap whose label morphs (Burnout, Disappointment); then the circles slide into an overlapping Venn with multiply blend and a green check springs in.'}],
};

const VX = 860;
const VY = 585;

// Apart and merged layouts for 2 or 3 circles.
function layout(n) {
  if (n === 2) {
    return {
      apart: {r: 250, pts: [[-310, 0], [310, 0]]},
      merged: {r: 300, pts: [[-175, 0], [175, 0]]},
    };
  }
  const tri = (d) => [[0, -d], [d * Math.cos(Math.PI / 6), d * 0.5], [-d * Math.cos(Math.PI / 6), d * 0.5]];
  return {apart: {r: 212, pts: tri(286)}, merged: {r: 290, pts: tri(168)}};
}

export default function VennMerge({
  theme: th = 'studio', title = '', circles = [], failures = [], result = '', missing = null, failGap = 0.95,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(8);
  const glowy = theme.glow(c.accent) !== 'none';
  const round = theme.radius.pill > 10;
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  const names = circles.slice(0, 3);
  const n = names.length === 2 ? 2 : 3;
  const L = layout(n);
  const miss = missing != null && missing >= 0 && missing < names.length ? missing : -1;
  const hasMiss = miss >= 0;
  const fails = failures.slice(0, 4);

  // ---- Timeline (design seconds) ------------------------------------------
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const circleAt = (i) => s(0.15) + i * s(0.18);
  let pillAt, labelAt, pillOutAt, mergeAt;
  if (!hasMiss) {
    pillAt = s(0.9);
    labelAt = (i) => s(1.25) + i * s(failGap);
    pillOutAt = fails.length ? labelAt(fails.length) - s(0.15) : s(0.9);
    mergeAt = fails.length ? pillOutAt + s(0.1) : s(1.0);
  } else {
    mergeAt = s(1.15);
    pillAt = mergeAt + s(1.0);
    labelAt = (i) => pillAt + s(0.3) + i * s(failGap);
    pillOutAt = 1e9;
  }
  const merge = ramp(t, mergeAt, s(0.9), easeInOut);
  const ghost = hasMiss ? ramp(t, s(0.8), s(0.4), easeInOut) : 0;
  const checkAt = mergeAt + s(0.8);
  const check = hasMiss ? 0 : springAt(t, checkAt, {damping: 10, stiffness: 190, fps});
  const ring = hasMiss ? 0 : ramp(t, checkAt, s(0.9), easeOut);
  const resultK = !hasMiss && result ? ramp(t, checkAt + s(0.3), s(0.5), easeOut) : 0;
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  const r = lerp(L.apart.r, L.merged.r, merge);
  const centerOf = (i) => {
    const a = L.apart.pts[i], m = L.merged.pts[i];
    return [VX + lerp(a[0], m[0], merge), VY + lerp(a[1], m[1], merge)];
  };

  // Failure pill: X disc plus a label whose width morphs between words.
  const pFs = 40;
  const pH = 84;
  const wOf = (label) => (label ? pH + 24 + label.length * pFs * 0.56 : pH);
  const curIdx = fails.reduce((acc, _, i) => (t >= labelAt(i) ? i : acc), -1);
  const swapK = curIdx >= 0 ? ramp(t, labelAt(curIdx), s(0.3), easeInOut) : 0;
  const prevW = curIdx > 0 ? wOf(fails[curIdx - 1]) : pH;
  const pillW = curIdx >= 0 ? lerp(prevW, wOf(fails[curIdx]), swapK) : pH;
  const pillIn = springAt(t, pillAt, {damping: 12, stiffness: 200, fps});
  const pillOut = ramp(t, pillOutAt, s(0.25), easeIn);
  const pillScale = Math.max(0, pillIn) * (1 - pillOut);

  // Result callout geometry (upper right, clear of the face-cam corner).
  const calloutX = 1390;
  const calloutY = 340;
  const leadK = ramp(t, checkAt + s(0.15), s(0.45), easeInOut);
  const longest = Math.max(1, ...String(result).split(/\s+/).map((w) => w.length));
  const resFs = Math.max(48, Math.min(100, 440 / (longest * 0.62)));

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: 120, top: 66, maxWidth: 1200, fontSize: 56, lineHeight: 1.05, color: c.text,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`,
        })}>{title}</div>
      )}

      {/* Circles: an isolated group so overlaps multiply with each other only */}
      <AbsoluteFill style={{isolation: 'isolate'}}>
        {names.map((name, i) => {
          const k = springAt(t, circleAt(i), {damping: 13, stiffness: 170, fps});
          if (k <= 0) return null;
          const [cx, cy] = centerOf(i);
          const isMiss = i === miss;
          const fillA = isMiss ? 1 - ghost : 1;
          return (
            <div key={i} style={{
              position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%',
              background: tints[i % tints.length], opacity: fillA * 0.94, mixBlendMode: i === 0 ? 'normal' : 'multiply',
              transform: `scale(${Math.max(0, k)})`,
            }} />
          );
        })}
      </AbsoluteFill>

      {/* Ghost outline for the missing circle */}
      {hasMiss && ghost > 0 && (() => {
        const [cx, cy] = centerOf(miss);
        return (
          <div style={{
            position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%',
            border: `${theme.hairline * 4}px dashed ${tints[miss % tints.length]}`, opacity: ghost * 0.8,
          }} />
        );
      })()}

      {/* Circle names: centred apart, pushed outward once merged */}
      {names.map((name, i) => {
        const k = springAt(t, circleAt(i) + s(0.1), {damping: 14, stiffness: 170, fps});
        if (k <= 0) return null;
        const [cx, cy] = centerOf(i);
        const m = L.merged.pts[i];
        const len = Math.hypot(m[0], m[1]) || 1;
        const push = merge * r * 0.5;
        const lx = cx + (m[0] / len) * push;
        const ly = cy + (m[1] / len) * push;
        const isMiss = i === miss;
        return (
          <div key={i} style={font(theme, 'display', {
            position: 'absolute', left: lx - 200, top: ly, width: 400, textAlign: 'center', transform: `translateY(-50%) scale(${Math.min(1.1, Math.max(0, k))})`,
            fontSize: 54, lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 6px',
            color: isMiss ? lerpColor(c.bg, tints[i % tints.length], ghost) : c.bg, opacity: isMiss ? 1 - ghost * 0.15 : 1,
          })}>{name}</div>
        );
      })}

      {/* Check in the overlap, with a pulse ring */}
      {!hasMiss && check > 0 && (
        <>
          {ring > 0 && ring < 1 && (
            <div style={{position: 'absolute', left: VX, top: VY, width: 110, height: 110, borderRadius: '50%', border: `4px solid ${c.positive}`, transform: `translate(-50%,-50%) scale(${1 + ring * 1.8})`, opacity: 1 - ring}} />
          )}
          <div style={{
            position: 'absolute', left: VX, top: VY, width: 110, height: 110, borderRadius: '50%',
            background: c.positive, transform: `translate(-50%,-50%) scale(${Math.max(0, check)})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 8px ${c.bg}${glowy ? `, 0 0 30px ${c.positive}` : ''}`,
          }}>
            <svg width={58} height={58} viewBox="0 0 24 24" fill="none" stroke={c.bg} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ramp(t, checkAt + s(0.05), s(0.3))} />
            </svg>
          </div>
        </>
      )}

      {/* Result callout */}
      {resultK > 0 && (
        <>
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <path d={`M ${VX + 62} ${VY - 30} L ${lerp(VX + 62, calloutX - 26, leadK)} ${lerp(VY - 30, calloutY, leadK)}`} stroke={c.text} strokeWidth={3} strokeLinecap="round" fill="none" />
            {leadK > 0.98 && <circle cx={calloutX - 26} cy={calloutY} r={7} fill={c.text} />}
          </svg>
          <div style={{
            position: 'absolute', left: calloutX, top: calloutY, transform: `translate(${(1 - resultK) * -24}px, -50%)`, opacity: resultK,
            width: 1840 - calloutX,
          }}>
            <div style={font(theme, 'label', {fontSize: 26, color: c.textMuted, marginBottom: 12})}>= Result</div>
            <div style={font(theme, 'display', {
              fontSize: resFs, lineHeight: 1.04, color: c.accent, textShadow: theme.glow(c.accent), overflowWrap: 'break-word',
            })}>{result}</div>
          </div>
        </>
      )}

      {/* Failure pill */}
      {pillScale > 0 && (
        <div style={{
          position: 'absolute', left: VX, top: VY, width: pillW, height: pH, transform: `translate(-50%,-50%) scale(${pillScale})`,
          borderRadius: round ? pH / 2 : theme.radius.pill, background: c.negative, overflow: 'hidden',
          boxShadow: `0 0 0 6px ${c.bg}${theme.shadow !== 'none' ? ', 0 10px 30px rgba(0,0,0,.35)' : ''}`,
        }}>
          <div style={{position: 'absolute', left: 0, top: 0, width: pH, height: pH, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke={c.text} strokeWidth={3.4} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </div>
          {fails.map((f, i) => {
            if (i < curIdx - 1 || i > curIdx) return null;
            const kin = i === curIdx ? swapK : 1;
            const kout = i === curIdx - 1 ? swapK : 0;
            return (
              <div key={i} style={font(theme, 'body', {
                position: 'absolute', left: pH - 8, top: 0, height: pH, display: 'flex', alignItems: 'center',
                fontSize: pFs, fontWeight: 800, color: c.text, whiteSpace: 'nowrap',
                opacity: i === curIdx ? kin : 1 - kout, transform: `translateY(${i === curIdx ? (1 - kin) * 22 : -kout * 22}px)`,
              })}>{f}</div>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
}

// Blend two #rrggbb colours (falls back to the second when not hex).
function lerpColor(a, b, k) {
  const pa = /^#([0-9a-f]{6})$/i.exec(a || ''), pb = /^#([0-9a-f]{6})$/i.exec(b || '');
  if (!pa || !pb) return k > 0.5 ? b : a;
  const va = parseInt(pa[1], 16), vb = parseInt(pb[1], 16);
  const ch = (v, sh) => (v >> sh) & 255;
  const mix = (sh) => Math.round(lerp(ch(va, sh), ch(vb, sh), clamp01(k)));
  return `rgb(${mix(16)},${mix(8)},${mix(0)})`;
}

export function Example({theme}) {
  return (
    <VennMerge
      theme={theme}
      circles={['Context', 'Prompt', 'Tools']}
      failures={['Hallucinations', 'Busywork']}
      result="Reliable agent"
    />
  );
}
