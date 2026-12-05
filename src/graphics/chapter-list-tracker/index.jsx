import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, clamp01, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'chapter-list-tracker',
  name: 'Chapter List Tracker',
  category: 'Chapters & structure',
  kind: 'scene',
  purpose: 'Numbered agenda card. The current chapter lights up while a marker slides down a rail, so the viewer knows where they are and how much is left.',
  whenToUse: 'Between sections of a list-style video ("6 things...", "5 reasons..."). Show it once after the intro with activeIndex 0, then again before each new section with fromIndex set to the previous one.',
  avoid: 'More than 9 items, or videos without a numbered structure. Keep labels to a few words.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: '', description: 'Card heading, top-left.'},
    {name: 'accentWord', type: 'string', default: '', description: 'Word inside the title to colour with the accent.'},
    {name: 'subtitle', type: 'string', default: '', description: 'Small line under the title.'},
    {name: 'items', type: 'string[]', default: '[]', description: 'Chapter labels in order.'},
    {name: 'activeIndex', type: 'number', default: '0', description: 'Chapter being introduced.'},
    {name: 'fromIndex', type: 'number | null', default: 'null', description: 'Previous chapter. When set, the marker slides from it instead of the intro build.'},
    {name: 'hideUpcoming', type: 'boolean', default: 'true', description: 'Blur the labels of chapters not reached yet (tease).'},
    {name: 'marker', type: 'ReactNode', default: 'accent dot', description: 'Custom marker (e.g. your logo) riding the rail.'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'XQfbNtp67OE', t: '0:42', seconds: 42, note: 'Numbered chapter list with active row and a mascot on a dotted rail; also the canvas chapter map in zU0jqYKTgMs.'}],
};

export default function ChapterListTracker({
  theme: th = 'studio', title = '', accentWord = '', subtitle = '', items = [], activeIndex = 0,
  fromIndex = null, hideUpcoming = true, marker = null,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const n = Math.max(1, items.length);
  const advancing = fromIndex != null && fromIndex !== activeIndex;

  // Timeline (seconds). Intro builds the card; advance moves the marker.
  const bgIn = ramp(t, 0, 0.35);
  const titleIn = ramp(t, 0.1, 0.45);
  const rowsAt = advancing ? 0 : 0.3;
  const moveAt = advancing ? 0.45 : 0.75;
  const exitAt = dur - 0.4;
  const exit = ramp(t, exitAt, 0.4, easeInOut);

  // Layout.
  const top = subtitle ? 330 : 290;
  const avail = 1080 - top - 110;
  const gap = n > 6 ? 12 : 18;
  const rowH = Math.min(92, (avail - gap * (n - 1)) / n);
  const listX = 560;
  const listW = 1000;
  const railX = listX - 70;
  const rowY = (i) => top + i * (rowH + gap);
  const fs = Math.min(36, rowH * 0.42);

  const move = springAt(t, moveAt, {damping: 18, stiffness: 120, fps});
  const fromI = advancing ? fromIndex : -0.6;
  const markerI = lerp(fromI, activeIndex, clamp01(move) + (move > 1 ? (move - 1) * 0.6 : 0));
  const markerY = rowY(markerI) + rowH / 2;
  const markerIn = advancing ? 1 : ramp(t, moveAt - 0.15, 0.25);

  const titleParts = accentWord && title.includes(accentWord) ? title.split(accentWord) : [title];

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), transform: `scale(${1 - exit * 0.03})`}}>
      <SceneBackground theme={theme} />
      <div style={{position: 'absolute', left: 160, top: 120, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`}}>
        <div style={font(theme, 'display', {fontSize: 76, color: c.text, lineHeight: 1.05})}>
          {titleParts.length > 1 ? (
            <>{titleParts[0]}<span style={{color: c.accent, textShadow: theme.glow(c.accent)}}>{accentWord}</span>{titleParts.slice(1).join(accentWord)}</>
          ) : title}
        </div>
        {subtitle && <div style={font(theme, 'body', {fontSize: 30, color: c.textMuted, marginTop: 14})}>{subtitle}</div>}
      </div>

      {/* Rail */}
      <svg style={{position: 'absolute', left: railX - 2, top: rowY(0), overflow: 'visible'}} width={4} height={rowY(n - 1) + rowH - rowY(0)}>
        <line x1={2} y1={0} x2={2} y2={(rowY(n - 1) + rowH - rowY(0)) * ramp(t, rowsAt, 0.6)} stroke={c.line} strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
      </svg>

      {items.map((label, i) => {
        const appear = advancing ? 1 : ramp(t, rowsAt + i * 0.05, 0.4);
        const isActive = i === activeIndex;
        const wasActive = advancing && i === fromIndex;
        const on = isActive ? clamp01(ramp(t, moveAt + 0.12, 0.3)) : wasActive ? 1 - ramp(t, moveAt, 0.25) : 0;
        const pop = isActive ? springAt(t, moveAt + 0.12, {damping: 11, stiffness: 180, fps}) : 0;
        const scale = 1 + (pop > 1 ? (pop - 1) * 0.35 : 0);
        const reached = i <= activeIndex;
        const ghost = hideUpcoming && !reached;
        return (
          <div key={i} style={{
            position: 'absolute', left: listX, top: rowY(i), width: listW, height: rowH,
            opacity: appear * (reached || !hideUpcoming ? 1 : 0.55),
            transform: `translateY(${(1 - appear) * 16}px) scale(${scale})`, transformOrigin: 'left center',
            borderRadius: theme.radius.small, overflow: 'hidden',
            background: c.surface, border: `${theme.hairline}px solid ${c.line}`,
            boxShadow: on > 0.5 ? theme.shadow : 'none',
            display: 'flex', alignItems: 'center', gap: 26, padding: '0 30px',
          }}>
            <div style={{position: 'absolute', inset: 0, background: c.accent, opacity: on}} />
            <div style={font(theme, 'label', {position: 'relative', fontSize: fs * 0.62, color: on > 0.5 ? c.onAccent : c.textMuted, width: 44, letterSpacing: '0.04em', textTransform: 'none'})}>
              {String(i + 1).padStart(2, '0')}
            </div>
            <div style={font(theme, 'body', {
              position: 'relative', fontSize: fs, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              color: on > 0.5 ? c.onAccent : reached ? c.text : c.textMuted,
              filter: ghost ? 'blur(9px)' : 'none',
            })}>{label}</div>
          </div>
        );
      })}

      {/* Marker */}
      <div style={{
        position: 'absolute', left: railX, top: markerY, transform: `translate(-50%,-50%) scale(${markerIn})`,
        width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {marker || <div style={{width: 26, height: 26, borderRadius: theme.radius.pill > 10 ? 13 : 2, background: c.accent, boxShadow: theme.glow(c.accent) === 'none' ? `0 0 0 6px ${c.bg}` : `0 0 18px ${c.accent}`}} />}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ChapterListTracker
      theme={theme}
      title="6 things it can do now"
      accentWord="6 things"
      subtitle="From one prompt to a finished project"
      items={['3D scenes from a sentence', 'Video editing', 'Playable games', 'Full apps, deployed', 'Interactive documents that explain themselves', 'Hardware projects']}
      activeIndex={2}
      fromIndex={1}
    />
  );
}
