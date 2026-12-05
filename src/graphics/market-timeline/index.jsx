import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, useTimeScale, ramp, springAt, easeOut, easeInOut, easeIn, lerp, prng} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'market-timeline',
  name: 'Market Timeline',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'Who entered a market and who is left. A marker steps down a year rail while logo chips pile up beside it as players enter; at the end the dropouts fall away, the survivors regroup in the middle and light up.',
  whenToUse: 'When you tell the history of a category: AI tools that launched and died, marketplaces sellers tried, competitors in a niche. One step per year you name; put the shake-out in the last step with drop.',
  avoid: 'More than about 15 chips or 7 years. Years with nothing happening (skip them). Use race-bars or rank-table when the point is size, not who is still standing.',
  durationInFrames: 270,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading above the chips.'},
    {name: 'years', type: '{label: string, add?: (string | {name: string, logo?: src | ReactNode})[], drop?: string[]}[]', default: '[]', description: 'Steps in order. add puts new chips on the pile; drop (names) makes chips fall away. Chips without a logo get a placeholder mark.'},
    {name: 'countLabel', type: 'string', default: "''", description: 'Noun for the live count under the year (e.g. "tools" shows "9 tools").'},
    {name: 'highlightSurvivors', type: 'boolean', default: 'true', description: 'After the last step, the remaining chips move to the centre, grow and light up.'},
    {name: 'stepGap', type: 'number', default: '1.1', description: 'Seconds per year step.'},
  ],
  sources: [{creator: 'Wendover Productions', videoId: '2hx9r7JE6mg', t: '1:26', seconds: 86, note: 'Glowing vertical year rail with a dot at the current year; glass logo chips fade up from below (80 ms stagger) and pile into rows as years advance; by the last year old chips dissolve down leaving two. Also 1:39, 2:36, 2:46.'}],
};

const RAIL_X = 330;
const RAIL_TOP = 150;
const RAIL_BOT = 940;
const AX = 520;
const AW = 1230;
const GAP = 28;

function fit(count, aw, ah, cap) {
  let best = {cols: 1, size: 0};
  for (let cols = 1; cols <= Math.max(1, count); cols += 1) {
    const rows = Math.ceil(count / cols);
    const size = Math.min((aw - (cols - 1) * GAP) / cols, (ah - (rows - 1) * GAP) / rows, cap);
    if (size > best.size) best = {cols, size};
  }
  return best;
}

export default function MarketTimeline({
  theme: th = 'studio', title = '', years = [], countLabel = '', highlightSurvivors = true, stepGap = 1.1,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(9);
  const glowy = theme.glow(c.accent) !== 'none';
  const round = theme.radius.pill > 10;
  const steps = years.slice(0, 8);
  const S = steps.length;
  const AY = title ? 330 : 240;
  const AH = 805 - AY; // pile stays above the face-cam corner

  // ---- Build the chip history ---------------------------------------------
  const chips = [];
  const byName = {};
  const alive = [];
  steps.forEach((st, si) => {
    const drops = new Set((st.drop || []).map(String));
    for (let i = alive.length - 1; i >= 0; i -= 1) {
      if (drops.has(alive[i].name)) { alive[i].dropAt = si; alive.splice(i, 1); }
    }
    (st.add || []).forEach((a, j) => {
      const o = typeof a === 'string' ? {name: a} : a;
      const chip = {name: o.name, logo: o.logo, enter: si, order: j, idx: chips.length, dropAt: null};
      chips.push(chip);
      byName[chip.name] = chip;
      alive.push(chip);
    });
    st.alive = alive.slice();
  });
  const lastStep = S - 1;
  const lastHasDrops = S > 0 && (steps[lastStep].drop || []).length > 0;
  const maxAlive = Math.max(1, ...steps.map((st) => st.alive.length));
  const base = fit(maxAlive, AW, AH, 240);
  const maxRows = Math.ceil(maxAlive / base.cols);
  const pileTop = AY + Math.max(0, (AH - (maxRows * base.size + (maxRows - 1) * GAP)) / 2);

  // Layout per step: a left-aligned pile; the final shake-out regroups centred.
  const layouts = steps.map((st, si) => {
    const list = st.alive;
    const finale = si === lastStep && lastHasDrops && highlightSurvivors;
    const g = finale ? fit(list.length, AW, AH, 360) : base;
    const cols = finale ? Math.min(g.cols, list.length) : base.cols;
    const rowsN = Math.ceil(list.length / Math.max(1, cols));
    const gridW = cols * g.size + (cols - 1) * GAP;
    const gridH = rowsN * g.size + (rowsN - 1) * GAP;
    const ox = finale ? AX + (AW - gridW) / 2 : AX;
    const oy = finale ? AY + (AH - gridH) / 2 : pileTop;
    const map = {};
    list.forEach((ch, i) => {
      map[ch.name] = {x: ox + (i % cols) * (g.size + GAP), y: oy + Math.floor(i / cols) * (g.size + GAP), size: g.size};
    });
    return map;
  });

  // ---- Timeline ---------------------------------------------------------------
  const bgIn = ramp(t, 0, s(0.35));
  const titleIn = ramp(t, s(0.1), s(0.45));
  const railIn = ramp(t, s(0.05), s(0.6), easeInOut);
  const stepAt = (i) => s(0.45) + i * s(stepGap);
  const hasDrops = (i) => (steps[i].drop || []).length > 0;
  const addDelay = (i) => (hasDrops(i) ? s(0.75) : s(0.12));
  const reflowAt = (i) => stepAt(i) + (hasDrops(i) ? s(0.35) : 0);
  let cur = -1;
  for (let i = 0; i < S; i += 1) if (t >= stepAt(i)) cur = i;
  const finaleAt = S ? reflowAt(lastStep) + s(0.75) : 0;
  const glowK = lastHasDrops && highlightSurvivors ? ramp(t, finaleAt, s(0.45), easeInOut) : 0;
  const exit = ramp(t, dur - 0.5, 0.45, easeIn);

  // Rail geometry.
  const tickY = (i) => (S <= 1 ? (RAIL_TOP + RAIL_BOT) / 2 : RAIL_TOP + 40 + (i / (S - 1)) * (RAIL_BOT - RAIL_TOP - 80));
  const moveK = cur >= 0 ? ramp(t, stepAt(cur), s(0.5), easeInOut) : 0;
  const markerY = cur <= 0 ? tickY(0) : lerp(tickY(cur - 1), tickY(cur), moveK);
  const markerIn = cur >= 0 ? springAt(t, stepAt(0), {damping: 12, stiffness: 200, fps}) : 0;
  const yearSwap = cur >= 0 ? ramp(t, stepAt(cur), s(0.4), easeInOut) : 0;
  const enterAt = (ch) => stepAt(ch.enter) + addDelay(ch.enter) + ch.order * s(0.08);
  const count = chips.filter((ch) => t >= enterAt(ch) && !(ch.dropAt != null && t >= stepAt(ch.dropAt) + s(0.3))).length;

  const railCol = c.accent2;

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), filter: exit > 0 ? `blur(${exit * 8}px)` : 'none'}}>
      <SceneBackground theme={theme} />

      {title && (
        <div style={font(theme, 'display', {
          position: 'absolute', left: AX, top: AY - 118, maxWidth: AW, fontSize: 64, lineHeight: 1.05, color: c.text,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: titleIn, transform: `translateY(${(1 - titleIn) * 16}px)`,
        })}>{title}</div>
      )}

      {/* Rail: faint track, bright progress down to the marker */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <line x1={RAIL_X} y1={RAIL_TOP} x2={RAIL_X} y2={lerp(RAIL_TOP, RAIL_BOT, railIn)} stroke={c.line} strokeWidth={4} strokeLinecap="round" />
        {cur >= 0 && (
          <line x1={RAIL_X} y1={RAIL_TOP} x2={RAIL_X} y2={markerY} stroke={railCol} strokeWidth={4} strokeLinecap="round"
            style={{filter: glowy ? `drop-shadow(0 0 8px ${railCol})` : 'none'}} />
        )}
        {steps.map((st, i) => (
          <line key={i} x1={RAIL_X - 10} x2={RAIL_X + 10} y1={tickY(i)} y2={tickY(i)} stroke={i <= cur ? railCol : c.textDim} strokeWidth={3} opacity={railIn} />
        ))}
      </svg>

      {/* Small year ticks to the right of the rail */}
      {steps.map((st, i) => {
        const here = i === cur ? yearSwap : i === cur - 1 ? 1 - yearSwap : 0;
        return (
          <div key={i} style={font(theme, 'label', {
            position: 'absolute', left: RAIL_X + 26, top: tickY(i), transform: 'translateY(-50%)', fontSize: 24, letterSpacing: '0.06em',
            color: i <= cur ? c.textMuted : c.textDim, opacity: railIn * (1 - here),
          })}>{st.label}</div>
        );
      })}

      {/* Marker + big current year */}
      {cur >= 0 && (
        <>
          <div style={{
            position: 'absolute', left: RAIL_X, top: markerY, width: 30, height: 30, borderRadius: round ? 15 : 2,
            transform: `translate(-50%,-50%) scale(${Math.max(0, markerIn)})`, background: c.text,
            boxShadow: `0 0 0 6px ${c.bg}, 0 0 0 9px ${railCol}${glowy ? `, 0 0 26px ${railCol}` : ''}`,
          }} />
          <div style={{position: 'absolute', right: 1920 - RAIL_X + 36, top: markerY, transform: 'translateY(-50%)', width: 240, height: 140}}>
            {[cur - 1, cur].map((i) => {
              if (i < 0) return null;
              const isCur = i === cur;
              const k = isCur ? yearSwap : 1 - yearSwap;
              if (k <= 0) return null;
              return (
                <div key={i} style={{position: 'absolute', right: 0, top: 0, textAlign: 'right', opacity: k, transform: `translateY(${(isCur ? 1 - k : -(1 - k)) * 26}px)`}}>
                  <div style={font(theme, 'display', {fontSize: 76, lineHeight: 1, color: c.text, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'})}>{steps[i].label}</div>
                </div>
              );
            })}
            {countLabel && (
              <div style={font(theme, 'label', {position: 'absolute', right: 0, top: 88, fontSize: 26, color: c.textMuted, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'})}>
                {Math.max(0, count)} {countLabel}
              </div>
            )}
          </div>
        </>
      )}

      {/* Chips */}
      {chips.map((ch) => {
        if (t < stepAt(ch.enter)) return null;
        const enterT = enterAt(ch);
        const kIn = ramp(t, enterT, s(0.4), easeOut);
        if (kIn <= 0) return null;
        // Falling away.
        let fall = 0;
        if (ch.dropAt != null && t >= stepAt(ch.dropAt)) {
          const order = steps[ch.dropAt - 1].alive.indexOf(ch);
          fall = ramp(t, stepAt(ch.dropAt) + Math.max(0, order) * s(0.05), s(0.6), easeIn);
          if (fall >= 1) return null;
        }
        // Position: reflow from the previous step's layout to the current one.
        const live = ch.dropAt != null && cur >= ch.dropAt ? ch.dropAt - 1 : cur;
        const now = layouts[live][ch.name];
        const prev = live > ch.enter ? layouts[live - 1][ch.name] : now;
        const rk = live > ch.enter ? ramp(t, reflowAt(live), s(0.55), easeInOut) : 1;
        const x = lerp(prev.x, now.x, rk);
        const y = lerp(prev.y, now.y, rk);
        const size = lerp(prev.size, now.size, rk);
        const r = prng(17 + ch.idx * 5);
        const isSurvivor = glowK > 0 && steps[lastStep].alive.includes(ch);
        const on = isSurvivor ? glowK : 0;
        const logo = size * 0.46;
        return (
          <div key={ch.name} style={{
            position: 'absolute', left: x, top: y, width: size, height: size,
            opacity: kIn * (1 - fall),
            transform: `translateY(${(1 - kIn) * 40 + fall * 190}px) scale(${(0.9 + 0.1 * kIn) * (1 - fall * 0.12)}) rotate(${(r() - 0.5) * 22 * fall}deg)`,
            filter: fall > 0 ? `grayscale(${Math.min(1, fall * 2)}) blur(${fall * 3}px)` : 'none',
            borderRadius: theme.radius.card, background: `linear-gradient(180deg, ${c.surface2} 0%, ${c.surface} 100%)`,
            border: `${theme.hairline * (on > 0.5 ? 3 : 1)}px solid ${on > 0.5 ? c.accent : c.line}`,
            boxShadow: on > 0.5 && glowy ? `0 0 36px ${c.accent}88` : theme.shadow,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: size * 0.07, overflow: 'hidden',
          }}>
            <div style={{width: logo, height: logo, position: 'relative', borderRadius: theme.radius.small, overflow: 'hidden', flexShrink: 0}}>
              {ch.logo ? <Media src={ch.logo} fit="contain" /> : <PlaceholderLogo index={ch.idx} size={logo} radius={round ? 0.26 : 0.04} />}
            </div>
            <div style={font(theme, 'body', {fontSize: size * 0.13, fontWeight: 700, color: on > 0.5 ? c.accent : c.text, maxWidth: size - 24, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.15})}>{ch.name}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <MarketTimeline
      theme={theme}
      title="Listing-optimizer tools"
      countLabel="tools"
      years={[
        {label: '2019', add: ['Relay', 'Prism']},
        {label: '2020', add: ['Orbit', 'Nova']},
        {label: '2022', add: ['Stack', 'Gem', 'Flow']},
        {label: '2023', add: ['Hive', 'Dot']},
        {label: '2025', drop: ['Relay', 'Prism', 'Orbit', 'Stack', 'Gem', 'Hive', 'Dot']},
      ]}
    />
  );
}
