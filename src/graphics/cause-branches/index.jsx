import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, clamp01, prng} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Icon} from './icons.jsx';

export const meta = {
  slug: 'cause-branches',
  name: 'Cause Branches',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'One cause on the left, its payoffs on the right. The cause types in word by word (or stacks up as a bracket of skills), then curved connectors branch out to 3-4 outcome pills. Optional wrong answers show up first and shatter.',
  whenToUse: 'When you say "if you do X, you get A, B and C": the benefits of an automation, what one skill unlocks, why a fix matters. Add decoys when you first knock down the answers people expect ("it is not more tools, it is...").',
  avoid: 'More than 5 outcomes, or outcome labels longer than about 3 words. Causes longer than one short sentence. Use decision-flowchart when the branches are choices, not results.',
  durationInFrames: 240,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading top-left.'},
    {name: 'statement', type: 'string', default: "''", description: 'The cause, typed in word by word on the card. In stack mode it becomes a small header above the bracket.'},
    {name: 'accentWords', type: 'string', default: "''", description: 'Phrase inside the statement that turns accent once the sentence is complete.'},
    {name: 'stack', type: '{label: string, icon?: string | ReactNode}[]', default: '[]', description: 'Stack mode: instead of a typed card the cause is a bracket holding these tiles (skills, tools, inputs). 2-4 items.'},
    {name: 'source', type: 'string', default: "''", description: 'Optional chip that feeds the cause from the left (e.g. "You").'},
    {name: 'branches', type: '{label: string, icon?: string | ReactNode}[]', default: '[]', description: 'Outcome pills, top to bottom. Icon names: bolt, clock, chart, box, dollar, cart, mail, bot, user, users, store, truck, tag, star, check, globe, refresh, sparkle, doc, search, inbox, layers, heart.'},
    {name: 'decoys', type: '{label: string}[] | string[]', default: '[]', description: 'Wrong answers that appear first, get struck and shatter before the real branches grow.'},
    {name: 'highlightIndex', type: 'number | null', default: 'null', description: 'Branch that lights up at the end while the rest dim.'},
    {name: 'wordGap', type: 'number', default: '0.11', description: 'Seconds between typed words.'},
    {name: 'branchGap', type: 'number', default: '0.4', description: 'Seconds between branches. Match it to the speech.'},
  ],
  sources: [
    {creator: 'Ali Abdaal', videoId: 'Y0-xv7bNVvU', t: '5:46', seconds: 346, note: 'Statement card types in word by word, last words turn orange; thin curved connectors branch out to four icon pills, 0.35 s stagger.'},
    {creator: 'Ali Abdaal', videoId: 'vghv2DLGvVg', t: '15:26', seconds: 926, note: 'Avatar chip feeds an outlined bracket of stacked skill cards; outcome pills fan out on dotted lines; decoy chips crumble into falling fragments. Also 15:38, 15:46.'},
  ],
};

const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}%$]/gu, '');

export default function CauseBranches({
  theme: th = 'studio', title = '', statement = '', accentWords = '', stack = [], source = '',
  branches = [], decoys = [], highlightIndex = null, wordGap = 0.11, branchGap = 0.4,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(8);
  const glowy = theme.glow(c.accent) !== 'none';
  const tints = c.tints && c.tints.length ? c.tints : [c.surface2];
  const wire = c.accent2;

  const words = statement.trim() ? statement.trim().split(/\s+/) : [];
  const acc = accentWords.trim() ? accentWords.trim().split(/\s+/).map(norm) : [];
  let accStart = -1;
  if (acc.length) {
    for (let j = 0; j + acc.length <= words.length; j += 1) {
      if (acc.every((a, k) => norm(words[j + k]) === a)) { accStart = j; break; }
    }
  }
  const isAcc = (i) => accStart >= 0 && i >= accStart && i < accStart + acc.length;
  const stackMode = stack && stack.length > 0;
  const tiles = stackMode ? stack.slice(0, 4) : [];
  const outs = branches.slice(0, 5);
  const dec = decoys.slice(0, 3).map((d) => (typeof d === 'string' ? {label: d} : d));

  // ---- Timeline (design seconds) ------------------------------------------
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const causeIn = springAt(t, s(0.15), {damping: 16, stiffness: 150, fps});
  const wordAt = (i) => s(0.45) + i * s(wordGap);
  const wordsEnd = words.length && !stackMode ? wordAt(words.length - 1) + s(0.2) : s(0.45);
  const accentAt = wordsEnd + s(0.12);
  const tileAt = (i) => s(0.45) + i * s(0.28);
  const tilesEnd = stackMode ? tileAt(tiles.length - 1) + s(0.3) : 0;
  const causeDone = Math.max(stackMode ? tilesEnd : accentAt + s(0.25), s(0.6));
  const decoyAt = causeDone;
  const strikeAt = decoyAt + s(0.35) + dec.length * s(0.15) + s(0.35);
  const shatterAt = strikeAt + s(0.32);
  const branchStart = dec.length ? shatterAt + s(0.45) : causeDone;
  const drawAt = (i) => branchStart + i * s(branchGap);
  const pillAt = (i) => drawAt(i) + s(0.22);
  const lastPill = outs.length ? pillAt(outs.length - 1) : branchStart;
  const hasHl = highlightIndex != null && highlightIndex >= 0 && highlightIndex < outs.length;
  const hlAt = lastPill + s(0.7);
  const hl = hasHl ? ramp(t, hlAt, s(0.4), easeInOut) : 0;
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // ---- Layout (1920x1080) ---------------------------------------------------
  const top = title ? 230 : 150;
  const bottom = 830; // keeps the lower-right corner clear for a face cam
  const midY = (top + bottom) / 2;
  const srcW = source ? 170 : 0;
  const causeX = 150 + srcW;
  const causeW = stackMode ? 540 : 720;
  const originX = causeX + causeW;
  const pillX = Math.max(originX + 220, 1090);
  const pillW = 1720 - pillX;

  // Statement font: shrink until the estimated line count fits.
  const fsOptions = [92, 84, 76, 68, 60, 54, 48, 42];
  const est = (fs) => {
    const perLine = (causeW - 104) / (fs * 0.55);
    let lines = 1, cur = 0;
    for (const w of words) {
      const len = w.length + 1;
      if (cur + len > perLine && cur > 0) { lines += 1; cur = len; } else cur += len;
    }
    return lines;
  };
  const stFs = fsOptions.find((f) => est(f) <= 5) || 40;

  // Stack tiles.
  const tileGap = 18;
  const tileH = Math.min(150, (bottom - top - 120 - tileGap * (tiles.length - 1)) / Math.max(1, tiles.length));
  const bracketPad = 22;
  const bracketH = tiles.length * tileH + (tiles.length - 1) * tileGap + bracketPad * 2;

  // Pills.
  const n = outs.length;
  const avail = bottom - top;
  const pillH = Math.min(128, (avail - 20 * (n - 1)) / Math.max(1, n));
  const pGap = n > 1 ? Math.max(20, Math.min(56, (avail - n * pillH) / (n - 1))) : 0;
  const blockH = n * pillH + (n - 1) * pGap;
  const pillY = (i) => midY - blockH / 2 + i * (pillH + pGap);
  const pFs = Math.min(46, pillH * 0.36);
  const disc = pillH * 0.6;

  // Decoys sit where the pills will be.
  const dH = Math.min(112, pillH * 0.92);
  const dGap = 28;
  const dBlock = dec.length * dH + (dec.length - 1) * dGap;
  const decoyY = (i) => midY - dBlock / 2 + i * (dH + dGap);

  const round = theme.radius.pill > 10;
  const pillRadius = round ? pillH / 2 : theme.radius.pill;

  const decoyPill = (d, i, strike) => (
    <div style={{
      position: 'absolute', inset: 0, borderRadius: round ? dH / 2 : theme.radius.pill,
      background: c.surface, border: `${theme.hairline * 2}px dashed ${c.textDim}`,
      display: 'flex', alignItems: 'center', gap: 20, padding: '0 30px', overflow: 'hidden',
    }}>
      <div style={{width: dH * 0.5, height: dH * 0.5, borderRadius: round ? '50%' : theme.radius.small, background: c.surface2, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Icon name="x" size={dH * 0.3} color={c.textMuted} stroke={2.6} />
      </div>
      <div style={font(theme, 'body', {fontSize: dH * 0.38, fontWeight: 700, color: c.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', position: 'relative'})}>
        {d.label}
        <div style={{position: 'absolute', left: -6, right: -6, top: '52%', height: 5, background: c.negative, transformOrigin: 'left center', transform: `scaleX(${strike})`, borderRadius: 3}} />
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: 150, top: 86, maxWidth: 1500, fontSize: 64, lineHeight: 1.05, color: c.text,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`,
        })}>{title}</div>
      )}

      {/* Source chip feeding the cause */}
      {source && (() => {
        const k = springAt(t, s(0.05), {damping: 14, stiffness: 170, fps});
        const line = ramp(t, s(0.3), s(0.3));
        return (
          <>
            <div style={{position: 'absolute', left: 150, top: midY, transform: `translate(0,-50%) scale(${Math.max(0, k)})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, width: 110}}>
              <div style={{width: 96, height: 96, borderRadius: round ? '50%' : theme.radius.small, background: tints[0], display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: theme.shadow}}>
                <Icon name="user" size={50} color={c.bg} stroke={2.2} />
              </div>
              <div style={font(theme, 'label', {fontSize: 22, color: c.textMuted, whiteSpace: 'nowrap', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis'})}>{source}</div>
            </div>
            <div style={{position: 'absolute', left: 254, top: midY - 18, width: (causeX - 268) * line, height: theme.hairline * 3, background: wire, transform: 'translateY(0)', borderRadius: 2}} />
          </>
        );
      })()}

      {/* Cause: typed statement card */}
      {!stackMode && (
        <div style={{
          position: 'absolute', left: causeX, top: midY, width: causeW, transform: `translateY(-50%) scale(${0.94 + 0.06 * Math.min(1, causeIn)})`,
          transformOrigin: 'left center', opacity: Math.min(1, causeIn * 1.5),
          background: c.surface, border: `${theme.hairline}px solid ${c.line}`, borderRadius: theme.radius.card,
          boxShadow: theme.shadow, padding: '48px 52px',
        }}>
          <div style={font(theme, 'display', {fontSize: stFs, lineHeight: 1.1, color: c.text})}>
            {words.map((w, i) => {
              const k = ramp(t, wordAt(i), s(0.2));
              const a = isAcc(i) ? ramp(t, accentAt, s(0.35), easeInOut) : 0;
              return (
                <span key={i} style={{position: 'relative', display: 'inline-block', marginRight: '0.26em', opacity: k, transform: `translateY(${(1 - k) * 10}px)`}}>
                  <span style={{opacity: 1 - a}}>{w}</span>
                  {a > 0 && <span style={{position: 'absolute', left: 0, top: 0, color: c.accent, opacity: a, textShadow: theme.glow(c.accent)}}>{w}</span>}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Cause: bracket stack */}
      {stackMode && (() => {
        const grow = ramp(t, s(0.2), s(0.45), easeOut);
        return (
          <>
            {statement && (
              <div style={font(theme, 'label', {
                position: 'absolute', left: causeX, width: causeW, top: midY - bracketH / 2 - 52, fontSize: 24, color: c.textMuted, textAlign: 'center',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: ramp(t, s(0.2), s(0.4)),
              })}>{statement}</div>
            )}
            <div style={{
              position: 'absolute', left: causeX, top: midY - bracketH / 2, width: causeW, height: bracketH,
              border: `${theme.hairline * 2.5}px solid ${c.accent}`, borderRadius: theme.radius.card + 6,
              background: c.surface, opacity: Math.min(1, grow * 1.4),
              clipPath: `inset(0 0 ${(1 - grow) * 100}% 0 round ${theme.radius.card + 6}px)`,
              boxShadow: glowy ? `0 0 26px ${c.accent}55` : 'none',
            }} />
            {tiles.map((tile, i) => {
              const k = springAt(t, tileAt(i), {damping: 13, stiffness: 190, fps});
              const tint = tints[(i + 1) % tints.length];
              return (
                <div key={i} style={{
                  position: 'absolute', left: causeX + bracketPad, top: midY - bracketH / 2 + bracketPad + i * (tileH + tileGap),
                  width: causeW - bracketPad * 2, height: tileH, borderRadius: theme.radius.small + 4, background: tint,
                  opacity: Math.min(1, k * 1.6), transform: `scale(${0.85 + 0.15 * k})`,
                  display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px', overflow: 'hidden',
                }}>
                  <div style={{width: tileH * 0.5, height: tileH * 0.5, borderRadius: theme.radius.small, background: 'rgba(0,0,0,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                    <Icon name={tile.icon || 'sparkle'} size={tileH * 0.3} color={c.bg} stroke={2.3} />
                  </div>
                  <div style={font(theme, 'body', {fontSize: Math.min(42, tileH * 0.3), fontWeight: 800, color: c.bg, lineHeight: 1.1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'})}>{tile.label}</div>
                </div>
              );
            })}
          </>
        );
      })()}

      {/* Decoys: appear, get struck, shatter */}
      {dec.map((d, i) => {
        const inK = springAt(t, decoyAt + s(0.15) * i, {damping: 14, stiffness: 170, fps});
        const strike = ramp(t, strikeAt + i * s(0.08), s(0.3), easeInOut);
        const u = clamp01((t - shatterAt - i * s(0.06)) / s(0.75));
        if (inK <= 0) return null;
        const dw = Math.min(pillW - 60, dH * 1.3 + d.label.length * dH * 0.24);
        const box = {position: 'absolute', left: pillX + 30, top: decoyY(i), width: dw, height: dH};
        if (u <= 0) {
          return (
            <div key={i} style={{...box, opacity: Math.min(1, inK * 1.5), transform: `translateX(${(1 - Math.min(1, inK)) * 30}px)`}}>
              {decoyPill(d, i, strike)}
            </div>
          );
        }
        // Shatter: the pill is cut into a 4x2 grid of fragments that fall away.
        const r = prng(31 + i * 7);
        const cols = 4, rows = 2;
        return (
          <React.Fragment key={i}>
            {Array.from({length: cols * rows}, (_, f) => {
              const cx = f % cols, cy = Math.floor(f / cols);
              const vx = (cx - (cols - 1) / 2) * 150 + (r() - 0.5) * 90;
              const vy = -200 - r() * 220 + cy * 80;
              const rot = (r() - 0.5) * 90;
              const dx = vx * u;
              const dy = vy * u + 1500 * u * u;
              return (
                <div key={f} style={{
                  ...box, opacity: 1 - easeIn(u),
                  clipPath: `inset(${(cy / rows) * 100}% ${(1 - (cx + 1) / cols) * 100}% ${(1 - (cy + 1) / rows) * 100}% ${(cx / cols) * 100}%)`,
                  transform: `translate(${dx}px, ${dy}px) rotate(${rot * u}deg) scale(${1 - 0.25 * u})`,
                  transformOrigin: `${((cx + 0.5) / cols) * 100}% ${((cy + 0.5) / rows) * 100}%`,
                }}>
                  {decoyPill(d, i, 1)}
                </div>
              );
            })}
          </React.Fragment>
        );
      })}

      {/* Connectors */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {outs.map((_, i) => {
          const k = ramp(t, drawAt(i), s(0.45), easeInOut);
          if (k <= 0) return null;
          const y1 = pillY(i) + pillH / 2;
          const x1 = pillX - 6;
          const mx = (originX + x1) / 2;
          const on = hasHl && i === highlightIndex ? hl : 0;
          const dim = hasHl && i !== highlightIndex ? hl * 0.6 : 0;
          return (
            <path key={i} d={`M ${originX + 4} ${midY} C ${mx} ${midY}, ${mx} ${y1}, ${x1} ${y1}`} pathLength={1}
              fill="none" stroke={on > 0.5 ? c.accent : wire} strokeWidth={theme.hairline * 3 + on * 2} strokeLinecap="round"
              strokeDasharray="1 1" strokeDashoffset={1 - k} opacity={1 - dim}
              style={{filter: glowy ? `drop-shadow(0 0 6px ${on > 0.5 ? c.accent : wire})` : 'none'}} />
          );
        })}
      </svg>
      {outs.length > 0 && (() => {
        const k = springAt(t, drawAt(0) - s(0.05), {damping: 12, stiffness: 220, fps});
        return <div style={{position: 'absolute', left: originX + 4, top: midY, width: 18, height: 18, borderRadius: round ? 9 : 2, background: wire, transform: `translate(-50%,-50%) scale(${Math.max(0, k)})`, boxShadow: glowy ? `0 0 12px ${wire}` : 'none'}} />;
      })()}

      {/* Outcome pills */}
      {outs.map((b, i) => {
        const k = springAt(t, pillAt(i), {damping: 15, stiffness: 170, fps});
        if (k <= 0) return null;
        const on = hasHl && i === highlightIndex ? hl : 0;
        const dim = hasHl && i !== highlightIndex ? hl * 0.45 : 0;
        const tint = tints[i % tints.length];
        return (
          <div key={i} style={{
            position: 'absolute', left: pillX, top: pillY(i), height: pillH, maxWidth: pillW,
            opacity: Math.min(1, k * 1.6) * (1 - dim),
            transform: `translateX(${(1 - Math.min(1, k)) * -50}px) scale(${(0.9 + 0.1 * k) * (1 + on * 0.04)})`, transformOrigin: 'left center',
            borderRadius: pillRadius, background: c.surface, border: `${theme.hairline * (on > 0.5 ? 2.5 : 1)}px solid ${on > 0.5 ? c.accent : c.line}`,
            boxShadow: on > 0.5 && glowy ? `0 0 28px ${c.accent}88` : theme.shadow,
            display: 'flex', alignItems: 'center', gap: pillH * 0.22, padding: `0 ${pillH * 0.42}px 0 ${(pillH - disc) / 2}px`,
          }}>
            <div style={{width: disc, height: disc, borderRadius: round ? '50%' : theme.radius.small, background: on > 0.5 ? c.accent : tint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
              <Icon name={b.icon || 'check'} size={disc * 0.52} color={on > 0.5 ? c.onAccent : c.bg} stroke={2.3} />
            </div>
            <div style={font(theme, 'body', {fontSize: pFs, fontWeight: 700, color: on > 0.5 ? c.accent : c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{b.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <CauseBranches
      theme={theme}
      statement="If your listings update themselves"
      accentWords="update themselves"
      decoys={['More tools', 'Another VA']}
      branches={[
        {label: 'Fewer stockouts', icon: 'box'},
        {label: 'Higher conversion', icon: 'chart'},
        {label: 'Cleaner ad spend', icon: 'dollar'},
        {label: '10 hours back', icon: 'clock'},
      ]}
      highlightIndex={3}
    />
  );
}
