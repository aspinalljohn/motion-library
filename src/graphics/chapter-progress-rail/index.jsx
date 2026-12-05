import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, lerp, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'chapter-progress-rail',
  name: 'Chapter Progress Rail',
  category: 'Chapters & structure',
  kind: 'overlay',
  purpose: 'Persistent ultra-thin bottom progress bar divided into named chapter segments, with completed segments lit, the active segment filling continuously, and a compact chapter pill on the left.',
  whenToUse: 'Across multi-step tutorials or walkthroughs so the viewer always sees where they are in the workflow without taking up screen real estate.',
  avoid: 'Short single-topic clips under 60 seconds, or screens with essential bottom toolbars that the rail would cover.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'chapters', type: 'string[]', default: "['01 Setup', '02 Audit', '03 Prompts', '04 Ship']", description: 'Ordered chapter segment labels (2 to 6 items work best).'},
    {name: 'activeIndex', type: 'number', default: '1', description: 'Zero-based index of the currently active chapter.'},
    {name: 'startProgress', type: 'number', default: '0.12', description: 'Starting fill fraction (0 to 1) of the active segment.'},
    {name: 'endProgress', type: 'number', default: '0.94', description: 'Ending fill fraction (0 to 1) of the active segment.'},
    {name: 'showLabels', type: 'boolean', default: 'true', description: 'Show muted chapter labels directly above each rail segment.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-polish', t: '0:00', seconds: 0, note: 'Ultra-thin segmented chapter progress rail pinned to the bottom safe edge with a compact active chapter pill on the lower left.'},
  ],
};

export default function ChapterProgressRail({
  theme: th = 'studio',
  chapters = ['01 Setup', '02 Audit', '03 Prompts', '04 Ship'],
  activeIndex = 1,
  startProgress = 0.12,
  endProgress = 0.94,
  showLabels = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const list = chapters && chapters.length ? chapters.slice(0, 6) : ['01 Setup', '02 Audit', '03 Prompts', '04 Ship'];
  const active = Math.max(0, Math.min(list.length - 1, Math.floor(activeIndex)));

  const railIn = ramp(t, ts(0.05), ts(0.4), easeOutExpo);
  const pillIn = springAt(t, ts(0.14), {damping: 20, stiffness: 150, fps});
  const out = ramp(t, Math.max(ts(0.8), dur - 0.32), 0.32, easeIn);
  const master = clamp01(railIn * (1 - out));

  const progressFrac = clamp01(t / Math.max(0.01, dur));
  const activeFill = clamp01(lerp(startProgress, endProgress, progressFrac));

  const stepNum = String(active + 1).padStart(2, '0');
  const totalNum = String(list.length).padStart(2, '0');
  const activeLabel = list[active].replace(/^\d+\s+/, '');

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      {/* Subtle bottom scrim for legibility over light or dark screens */}
      <div style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 150 * u,
        background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.58) 100%)',
        opacity: master,
      }} />

      <div style={{
        position: 'absolute',
        left: (W - 1920 * u) / 2,
        top: (H - 1080 * u) / 2,
        width: 1920,
        height: 1080,
        transform: `scale(${u})`,
        transformOrigin: '0 0',
      }}>
        {/* Active chapter pill on the left above the rail */}
        <div style={{
          position: 'absolute',
          left: 48,
          bottom: showLabels ? 74 : 50,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 14,
          padding: '11px 22px',
          borderRadius: theme.radius.pill,
          background: c.surface,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: `${theme.hairline}px solid ${c.line}`,
          boxShadow: theme.shadow,
          opacity: clamp01(pillIn * 1.4) * (1 - out),
          transform: `translateY(${(1 - pillIn) * 18 + out * 14}px)`,
          maxWidth: 580,
        }}>
          <div style={{
            width: 9,
            height: 9,
            borderRadius: theme.radius.pill,
            background: c.accent,
            boxShadow: theme.glow(c.accent),
            flex: 'none',
          }} />
          <div style={font(theme, 'label', {
            fontSize: 16,
            lineHeight: 1,
            color: c.accent,
            whiteSpace: 'nowrap',
          })}>
            {stepNum} / {totalNum}
          </div>
          <div style={{width: theme.hairline, height: 18, background: c.line, flex: 'none'}} />
          <div style={font(theme, 'body', {
            fontSize: 22,
            fontWeight: 700,
            lineHeight: 1.1,
            color: c.text,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          })}>
            {activeLabel}
          </div>
        </div>

        {/* Full-width segmented bottom rail */}
        <div style={{
          position: 'absolute',
          left: 48,
          right: 48,
          bottom: 24,
          display: 'flex',
          gap: 12,
          alignItems: 'flex-end',
          opacity: master,
          transform: `translateY(${(1 - railIn) * 14 + out * 12}px)`,
        }}>
          {list.map((label, i) => {
            const done = i < active;
            const current = i === active;
            const fillPct = done ? 100 : current ? activeFill * 100 : 0;
            return (
              <div key={i} style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8}}>
                {showLabels && (
                  <div style={font(theme, 'label', {
                    fontSize: 15,
                    lineHeight: 1,
                    color: current ? c.text : done ? c.textMuted : c.textDim,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    paddingLeft: 2,
                  })}>
                    {label}
                  </div>
                )}
                <div style={{
                  position: 'relative',
                  height: 7,
                  borderRadius: theme.radius.pill,
                  background: c.line,
                  overflow: 'hidden',
                }}>
                  {fillPct > 0 && (
                    <div style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${fillPct}%`,
                      borderRadius: theme.radius.pill,
                      background: c.accent,
                      opacity: done ? 0.55 : 1,
                      boxShadow: current ? theme.glow(c.accent) : 'none',
                    }} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="app" />
      <ChapterProgressRail
        theme={theme}
        chapters={['01 Setup', '02 Audit', '03 Prompts', '04 Ship']}
        activeIndex={1}
      />
    </AbsoluteFill>
  );
}
