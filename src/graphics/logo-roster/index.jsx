import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo, LOGO_NAMES} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'logo-roster',
  name: 'Logo Roster',
  category: 'Logos & icons',
  kind: 'scene',
  purpose: 'Introduces the cast: each tool, agent or app gets a row (logo, name, one-line role) that staggers in, so the viewer can match names to logos before you use them.',
  whenToUse: 'When you introduce the set of tools or agents the video uses ("here is my stack", "these are my four agents"), or to compare a handful of options. Use layout "row" for 3 to 5 side-by-side picks; set activeIndex to point at the one you are about to talk about.',
  avoid: 'More than 8 rows or 5 columns, paragraphs as sublabels, and listing tools you never mention again.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'items', type: '{logo?, name, sublabel?}[]', default: '[]', description: 'Rows in order. logo is a src or node; missing logos get a monogram tile.'},
    {name: 'layout', type: "'column' | 'row'", default: "'column'", description: 'Stacked list, or a horizontal row of 3 to 5 cards.'},
    {name: 'title', type: 'string', default: "''", description: 'Optional heading above the list.'},
    {name: 'activeIndex', type: 'number | null', default: 'null', description: 'After the build, dims the others and lifts this one.'},
    {name: 'stagger', type: 'number', default: '0.14', description: 'Seconds between rows.'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'zU0jqYKTgMs', t: '0:51', seconds: 51, note: 'Canvas roster: four agent icons, each with its name beside it, centred and evenly spaced.'},
    {creator: 'Alex Finn', videoId: 'OtcBaPBcCJA', t: '11:16', seconds: 676, note: 'Four app logos in a row with captions underneath to compare them; captions there are too small, ours are legible.'},
  ],
};

const DESIGN = 5;

function Logo({theme, logo, name, size}) {
  const c = theme.colors;
  if (logo != null) {
    return (
      <div style={{position: 'relative', width: size, height: size, flexShrink: 0}}>
        <Media src={logo} fit="contain" />
      </div>
    );
  }
  return (
    <div style={{
      width: size, height: size, flexShrink: 0, borderRadius: theme.radius.small, background: c.surface2,
      border: `${theme.hairline}px solid ${c.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      ...font(theme, 'display', {fontSize: size * 0.48, color: c.text, textTransform: 'uppercase'}),
    }}>{(name || '?').trim()[0]}</div>
  );
}

const ellipsis = {whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'};

export default function LogoRoster({theme: th = 'studio', items = [], layout = 'column', title = '', activeIndex = null, stagger = 0.14}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const S = useTimeScale(DESIGN);
  const isRow = layout === 'row';
  const list = items.slice(0, isRow ? 5 : 8);
  const n = Math.max(1, list.length);

  const bgIn = ramp(t, 0, S(0.3));
  const titleIn = ramp(t, S(0.08), S(0.45));
  const rowsAt = S(title ? 0.35 : 0.2);
  const focusAt = rowsAt + S(n * stagger + 0.9);
  const focus = activeIndex == null ? 0 : ramp(t, focusAt, S(0.35), easeInOut);
  const exit = ramp(t, dur - 0.4, 0.4, easeInOut);

  const top = title ? 250 : 110;
  const bottom = 90;

  const renderColumn = () => {
    const avail = 1080 - top - bottom;
    const rowH = Math.min(168, avail / n);
    const logo = rowH * 0.66;
    const hasSub = list.some((it) => it.sublabel);
    const nameFs = Math.min(68, rowH * (hasSub ? 0.38 : 0.46));
    const subFs = Math.min(32, rowH * 0.2);
    const pad = rowH * 0.22;
    return (
      <div style={{position: 'absolute', left: 0, right: 0, top, bottom, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{display: 'flex', flexDirection: 'column', maxWidth: 1400}}>
          {list.map((it, i) => {
            const at = rowsAt + S(i * stagger);
            const a = ramp(t, at, S(0.45), easeOut);
            const pop = springAt(t, at, {damping: 14, stiffness: 170, fps});
            const isActive = i === activeIndex;
            const dim = isActive ? 1 : 1 - focus * 0.6;
            return (
              <div key={i} style={{
                position: 'relative', height: rowH, display: 'flex', alignItems: 'center', gap: rowH * 0.26, minWidth: 0,
                padding: `0 ${pad * 1.4}px 0 ${pad}px`,
                opacity: a * dim, transform: `translateX(${(1 - a) * -48}px)`,
              }}>
                {isActive && (
                  <div style={{
                    position: 'absolute', left: 0, right: 0, top: rowH * 0.07, bottom: rowH * 0.07,
                    background: c.surface, border: `${theme.hairline}px solid ${c.line}`, borderRadius: theme.radius.small,
                    boxShadow: theme.shadow, opacity: focus, transform: `scaleX(${0.96 + 0.04 * focus})`, transformOrigin: 'left center', overflow: 'hidden',
                  }}>
                    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: Math.max(4, rowH * 0.04), background: c.accent}} />
                  </div>
                )}
                <div style={{position: 'relative', transform: `scale(${0.6 + 0.4 * pop})`}}>
                  <Logo theme={theme} logo={it.logo} name={it.name} size={logo} />
                </div>
                <div style={{position: 'relative', display: 'flex', flexDirection: 'column', minWidth: 0, gap: rowH * 0.03}}>
                  <div style={font(theme, 'display', {fontSize: nameFs, lineHeight: 1.08, color: c.text, ...ellipsis})}>{it.name}</div>
                  {it.sublabel && <div style={font(theme, 'body', {fontSize: subFs, lineHeight: 1.2, color: c.textMuted, ...ellipsis})}>{it.sublabel}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderRow = () => {
    const gap = 36;
    const cardW = Math.min(380, (1920 - 160 - gap * (n - 1)) / n);
    const logo = cardW * 0.46;
    const nameFs = Math.min(48, cardW * 0.14);
    const subFs = Math.min(30, cardW * 0.088);
    const hasSub = list.some((it) => it.sublabel);
    const cardH = cardW * 0.28 + logo + cardW * 0.07 + nameFs * 1.1 + (hasSub ? cardW * 0.07 + subFs * 1.25 * 2 : 0);
    return (
      <div style={{position: 'absolute', left: 0, right: 0, top, bottom, display: 'flex', alignItems: 'center', justifyContent: 'center', gap}}>
        {list.map((it, i) => {
          const at = rowsAt + S(i * stagger);
          const a = ramp(t, at, S(0.45), easeOut);
          const pop = springAt(t, at, {damping: 13, stiffness: 170, fps});
          const isActive = i === activeIndex;
          const dim = isActive ? 1 : 1 - focus * 0.55;
          return (
            <div key={i} style={{
              width: cardW, height: cardH, padding: `${cardW * 0.14}px ${cardW * 0.08}px`, boxSizing: 'border-box',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: cardW * 0.07,
              background: c.surface, borderRadius: theme.radius.card,
              border: `${theme.hairline * (isActive && focus > 0.5 ? 2 : 1)}px solid ${isActive && focus > 0.5 ? c.accent : c.line}`,
              boxShadow: theme.shadow,
              opacity: a * dim, transform: `translateY(${(1 - a) * 40 - (isActive ? focus * 16 : 0)}px) scale(${0.94 + 0.06 * Math.min(1.04, pop)})`,
            }}>
              <Logo theme={theme} logo={it.logo} name={it.name} size={logo} />
              <div style={font(theme, 'display', {fontSize: nameFs, lineHeight: 1.1, color: c.text, maxWidth: '100%', ...ellipsis})}>{it.name}</div>
              {it.sublabel && (
                <div style={font(theme, 'body', {
                  fontSize: subFs, lineHeight: 1.25, color: c.textMuted, textAlign: 'center', maxWidth: '100%',
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                })}>{it.sublabel}</div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />
      {title && (
        <div style={{
          position: 'absolute', left: 160, right: 160, top: 110, textAlign: 'center',
          opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`,
          ...font(theme, 'display', {fontSize: 76, lineHeight: 1.05, color: c.text, ...ellipsis}),
        }}>{title}</div>
      )}
      {isRow ? renderRow() : renderColumn()}
    </AbsoluteFill>
  );
}

const SUBS = ['Inbox triage', 'Research and long-form briefs across every source', 'Scheduling', 'Code review'];

export function Example({theme}) {
  return (
    <LogoRoster
      theme={theme}
      title="Meet the agent team"
      items={[0, 1, 2, 3].map((i) => ({
        logo: <PlaceholderLogo index={i} size="100%" />,
        name: i === 1 ? `${LOGO_NAMES[i]} Deep Research Assistant` : LOGO_NAMES[i],
        sublabel: SUBS[i],
      }))}
      activeIndex={1}
    />
  );
}
