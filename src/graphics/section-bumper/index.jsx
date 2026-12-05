import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeIn, easeInOut, easeOutExpo, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'section-bumper',
  name: 'Section Bumper',
  category: 'Chapters & structure',
  kind: 'scene',
  purpose: 'A two-second card between sections: a big section number slams in, a title plate wipes open with the words lighting up one by one, then it all clears. Resets the pace and tells the viewer a new point has started.',
  whenToUse: 'At the top of each item in a numbered video ("number three:", "next up, pricing"). Use the same variant every time in one video so the rhythm becomes familiar.',
  avoid: 'Videos with no numbered structure (use chapter-list-tracker for an agenda), titles longer than 3-4 words, or more than one bumper per minute.',
  durationInFrames: 75,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'number', type: 'number | string', default: '1', description: 'Section number (zero-padded to 2 digits when numeric).'},
    {name: 'title', type: 'string', default: "''", description: 'Section title, 1-3 words. Long titles scale down.'},
    {name: 'total', type: 'number | null', default: 'null', description: 'Total sections; shows "01 / 05" in the kicker.'},
    {name: 'kicker', type: 'string', default: "'Part'", description: 'Small word above the number (slab variant).'},
    {name: 'variant', type: "'slab' | 'tile'", default: "'slab'", description: "slab: stacked panels, big number, plate wipes open. tile: number chip top-left and one centred title, hard and fast."},
    {name: 'flash', type: 'boolean', default: 'true', description: 'Bright flash on the first frames (slab variant).'},
    {name: 'exit', type: "'clear' | 'cut'", default: "'clear'", description: 'clear: panels slide away at the end. cut: holds to the last frame for a hard cut.'},
  ],
  sources: [
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '1:13', seconds: 73, note: 'Numbered section bumper: small cream number tile top-left, one red condensed title centred, cut in on the beat, hold ~1 s.'},
    {creator: 'Marques Brownlee', videoId: 'hdMszZ2ah5Q', t: '1:13', seconds: 73, note: 'Chrome slab bumper: white flash, glass slabs slide and stack, a dark plate wipes open left to right while the title glows in word by word.'},
  ],
};

// Background slabs (x, y, w, h in px at 1080p) and where each slides in from.
const SLABS = [
  {x: 1010, y: -60, w: 1000, h: 330, dx: 420, dy: 0, tone: 'surface2'},
  {x: -80, y: 760, w: 900, h: 400, dx: -380, dy: 0, tone: 'surface'},
  {x: 1180, y: 700, w: 820, h: 440, dx: 0, dy: 360, tone: 'bg2'},
  {x: 260, y: 300, w: 1180, h: 480, dx: 0, dy: -300, tone: 'surface'},
  {x: -60, y: -40, w: 560, h: 280, dx: -260, dy: -120, tone: 'bg2'},
];

export default function SectionBumper({
  theme: th = 'studio', number = 1, title = '', total = null, kicker = 'Part', variant = 'slab', flash = true, exit = 'clear',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(2.5);
  const neon = theme.glow(c.accent) !== 'none';
  const plain = theme.shadow === 'none';
  const num = typeof number === 'number' ? String(number).padStart(2, '0') : String(number);
  const words = String(title).split(/\s+/).filter(Boolean);
  const out = exit === 'cut' ? 0 : ramp(t, dur - s(0.42), s(0.4), easeInOut);

  if (variant === 'tile') {
    const pop = ramp(t, 0, s(0.2), easeOutExpo);
    const sc = lerp(1.1, 1, pop);
    const tfs = Math.max(56, Math.min(170, 1560 / Math.max(1, title.length * 0.68)));
    const tint = (c.tints && c.tints[0]) || c.text;
    return (
      <AbsoluteFill style={{opacity: 1 - out}}>
        <SceneBackground theme={theme} />
        <div style={font(theme, 'display', {
          position: 'absolute', left: 120, top: 110, minWidth: 150, height: 176, padding: '0 28px', background: tint, color: c.bg,
          fontSize: 140, lineHeight: '176px', textAlign: 'center', borderRadius: theme.radius.small, transform: `scale(${sc})`, transformOrigin: '0 0',
          fontVariantNumeric: 'tabular-nums',
        })}>{typeof number === 'number' ? String(number) : num}</div>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transform: `scale(${sc}) translateX(${-out * 60}px)`}}>
          <div style={font(theme, 'display', {
            fontSize: tfs, color: c.accent, textTransform: 'uppercase', letterSpacing: '0.01em', whiteSpace: 'nowrap', maxWidth: 1640,
            overflow: 'hidden', textOverflow: 'ellipsis', textShadow: theme.glow(c.accent), padding: '0 20px',
          })}>{title}</div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // Slab variant.
  const flashK = flash ? 1 - ramp(t, 0, s(0.22), easeOut) : 0;
  const numK = springAt(t, s(0.1), {damping: 20, stiffness: 260, fps});
  const numBlur = (1 - clamp01(ramp(t, s(0.1), s(0.2)))) * 16;
  const wipe = ramp(t, s(0.28), s(0.38), easeInOut);
  const kickIn = ramp(t, s(0.3), s(0.3));

  // Plate + title sizing (title never overflows the plate).
  const plateX = 620, plateW = 1180, plateH = 236, plateY = 540 - plateH / 2;
  const tfs = Math.max(48, Math.min(124, (plateW - 130) / Math.max(1, title.length * 0.55)));
  const glowText = neon ? theme.glow(c.accent2) : plain ? 'none' : '0 0 22px rgba(255,255,255,.28), 0 2px 0 rgba(0,0,0,.25)';

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <SceneBackground theme={theme} />

      {/* Slabs stack in, then slide back out the way they came. */}
      {SLABS.map((sl, i) => {
        const k = ramp(t, s(0.04 + i * 0.045), s(0.42), easeOutExpo);
        const o = out;
        const x = sl.x + sl.dx * (1 - k) + sl.dx * 1.6 * o;
        const y = sl.y + sl.dy * (1 - k) + sl.dy * 1.6 * o;
        return (
          <div key={i} style={{
            position: 'absolute', left: x, top: y, width: sl.w, height: sl.h, opacity: clamp01(k * 1.4) * (1 - o * 0.6),
            borderRadius: theme.radius.card * 1.4, background: c[sl.tone], border: `${theme.hairline}px solid ${c.line}`,
            boxShadow: plain ? 'none' : '0 30px 80px rgba(0,0,0,.35)', overflow: 'hidden',
          }}>
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,255,255,.09) 0%, rgba(255,255,255,0) 42%, rgba(255,255,255,.04) 70%, rgba(255,255,255,0) 100%)'}} />
          </div>
        );
      })}

      <AbsoluteFill style={{transform: `translateX(${-out * 140}px)`, opacity: 1 - out, filter: out > 0 ? `blur(${out * 10}px)` : 'none'}}>
        {/* Kicker + number. */}
        <div style={{position: 'absolute', left: 150, top: 540, transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
          <div style={font(theme, 'label', {fontSize: 30, color: c.textMuted, opacity: kickIn, transform: `translateY(${(1 - kickIn) * 10}px)`, marginBottom: 6, whiteSpace: 'nowrap'})}>
            {kicker}{total ? <span style={{color: c.textDim}}>{`  ·  ${num} / ${String(total).padStart(2, '0')}`}</span> : null}
          </div>
          <div style={font(theme, 'display', {
            fontSize: 300, lineHeight: 0.9, color: c.accent, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
            transform: `scale(${lerp(1.45, 1, clamp01(numK)) + (numK > 1 ? (numK - 1) * 0.2 : 0)})`, transformOrigin: '30% 60%',
            opacity: clamp01(numK * 2), filter: numBlur > 0.3 ? `blur(${numBlur}px)` : 'none', textShadow: theme.glow(c.accent),
          })}>{num}</div>
        </div>

        {/* Plate wipes open left to right; title words glow in one by one. */}
        <div style={{
          position: 'absolute', left: plateX, top: plateY, width: plateW, height: plateH, borderRadius: theme.radius.card,
          clipPath: `inset(-40px ${(1 - wipe) * 100}% -40px -40px)`,
        }}>
          <div style={{
            position: 'absolute', inset: 0, borderRadius: theme.radius.card, background: c.bg, border: `${theme.hairline}px solid ${c.line}`,
            boxShadow: plain ? 'none' : theme.shadow, overflow: 'hidden',
          }}>
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,255,255,.07), rgba(255,255,255,0) 55%)'}} />
            <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: Math.max(4, theme.hairline * 5), background: c.accent}} />
          </div>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', padding: '0 60px', overflow: 'hidden'}}>
            <div style={font(theme, 'display', {fontSize: tfs, color: c.text, whiteSpace: 'nowrap', display: 'flex', gap: tfs * 0.26, lineHeight: 1.1})}>
              {words.map((w, i) => {
                const k = ramp(t, s(0.4 + i * 0.09), s(0.3), easeOut);
                return (
                  <span key={i} style={{display: 'inline-block', opacity: 0.15 + 0.85 * k, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : 'none', textShadow: k > 0.2 ? glowText : 'none'}}>{w}</span>
                );
              })}
            </div>
          </div>
        </div>
      </AbsoluteFill>

      {flashK > 0 && <AbsoluteFill style={{background: c.text, opacity: flashK * 0.75}} />}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return <SectionBumper theme={theme} number={3} total={5} kicker="Part" title="Memory that sticks" />;
}
