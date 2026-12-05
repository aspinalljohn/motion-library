import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'file-tree-reveal',
  name: 'File Tree Reveal',
  category: 'Diagrams',
  kind: 'scene',
  purpose: 'Expands a folder and file tree branch by branch with crisp guide lines, then spotlights one target file with an accent row highlight and short callout pill.',
  whenToUse: 'When orienting viewers inside a repo, Obsidian vault, skill directory, or project structure ("everything lives in this one file inside the folder").',
  avoid: 'Deep trees over 10 rows or more than 4 levels of nesting: collapse unrelated folders so the target path reads at a glance.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "'Project structure'", description: 'Heading above the tree card.'},
    {name: 'rootName', type: 'string', default: "'workspace/'", description: 'Root folder label in the card header.'},
    {name: 'nodes', type: '{name, kind, depth, highlight?, callout?, meta?}[]', default: '[]', description: 'Ordered tree entries. kind: folder | file. depth starts at 1.'},
    {name: 'callout', type: 'string', default: "'Target file'", description: 'Default callout pill label for the highlighted row if node.callout is omitted.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-tech-ui', t: '0:00', seconds: 0, note: 'Animated directory tree expanding branch by branch with guide lines and spotlighting one target file with an accent row and callout pill.'},
  ],
};

const MONO = '"SF Mono", ui-monospace, "JetBrains Mono", Menlo, Monaco, Consolas, monospace';

function NodeIcon({kind, size, color}) {
  const p = {fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'};
  if (kind === 'folder') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...p} />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      <path d="M6 3h8l4 4v14H6z" {...p} />
      <path d="M14 3v4h4M9 13h6M9 17h4" {...p} />
    </svg>
  );
}

export default function FileTreeReveal({
  theme: th = 'studio',
  title = 'Project structure',
  rootName = 'workspace/',
  nodes = [],
  callout = 'Target file',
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

  const items = (nodes || []).slice(0, 10);

  // Timeline
  const titleIn = ramp(t, ts(0.05), ts(0.42), easeOutExpo);
  const cardIn = springAt(t, ts(0.1), {damping: 20, stiffness: 135, fps});
  const revealStart = ts(0.45);
  const rowGap = items.length > 0 ? Math.min(ts(0.22), ts(1.85) / items.length) : ts(0.2);
  const focusAt = Math.min(dur - ts(1.35), revealStart + items.length * rowGap + ts(0.22));
  const focus = ramp(t, focusAt, ts(0.45), easeOutExpo);
  const pillIn = springAt(t, focusAt + ts(0.08), {damping: 15, stiffness: 170, fps});
  const out = ramp(t, dur - 0.42, 0.42, easeIn);

  const cardW = 1400;
  const cardX = (1920 - cardW) / 2;
  const cardY = 205;
  const rowH = items.length > 8 ? 64 : 70;
  const indentStep = 52;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 18 * u}px)`}}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          {/* Title */}
          <div style={{
            position: 'absolute', left: cardX, top: 102, width: cardW,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={font(theme, 'display', {
              fontSize: 66, lineHeight: 1, color: c.text,
              opacity: titleIn, transform: `translateY(${(1 - titleIn) * 18}px)`,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            })}>
              {title}
            </div>
            <div style={{
              fontFamily: MONO, fontSize: 22, color: c.textMuted,
              padding: '8px 18px', borderRadius: theme.radius.pill,
              background: c.surface2, border: `${theme.hairline}px solid ${c.line}`,
              opacity: titleIn,
            }}>
              {items.length} items
            </div>
          </div>

          {/* Tree card */}
          <div style={{
            position: 'absolute', left: cardX, top: cardY, width: cardW,
            opacity: clamp01(cardIn * 2),
            transform: `translateY(${(1 - cardIn) * 40}px) scale(${lerp(0.96, 1, cardIn)})`,
            borderRadius: theme.radius.card,
            background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
            border: `${theme.hairline}px solid ${c.line}`,
            boxShadow: theme.shadow,
            overflow: 'hidden',
          }}>
            {/* Root folder bar */}
            <div style={{
              height: 66, padding: '0 32px', display: 'flex', alignItems: 'center', gap: 14,
              background: c.surface2, borderBottom: `${theme.hairline}px solid ${c.line}`,
            }}>
              <NodeIcon kind="folder" size={26} color={c.accent} />
              <span style={{fontFamily: MONO, fontSize: 24, fontWeight: 700, color: c.text}}>{rootName}</span>
            </div>

            {/* Tree rows */}
            <div style={{padding: '16px 24px 22px', display: 'flex', flexDirection: 'column', gap: 4}}>
              {items.map((node, i) => {
                const start = revealStart + i * rowGap;
                const k = ramp(t, start, ts(0.32), easeOutExpo);
                const depth = Math.max(1, node.depth || 1);
                const isTarget = Boolean(node.highlight);
                const rowDim = isTarget ? 1 : lerp(1, 0.5, focus);
                const iconCol = isTarget
                  ? c.accent
                  : node.kind === 'folder'
                    ? c.accent2
                    : c.textMuted;
                const pillText = node.callout || callout;

                return (
                  <div key={i} style={{
                    position: 'relative', height: rowH, display: 'flex', alignItems: 'center',
                    paddingLeft: 18 + (depth - 1) * indentStep, paddingRight: 22,
                    borderRadius: theme.radius.small,
                    opacity: k * rowDim,
                    transform: `translateX(${(1 - k) * -22}px)`,
                    overflow: 'hidden',
                  }}>
                    {/* Target highlight backdrop */}
                    {isTarget && focus > 0 && (
                      <>
                        <div style={{
                          position: 'absolute', inset: 0, background: c.accent,
                          opacity: (flat ? 0.14 : 0.16) * focus,
                        }} />
                        <div style={{
                          position: 'absolute', left: 0, top: 0, bottom: 0, width: 5,
                          background: c.accent, opacity: focus,
                        }} />
                      </>
                    )}

                    {/* Vertical ancestor guide lines */}
                    {Array.from({length: depth - 1}, (_, d) => (
                      <div key={d} style={{
                        position: 'absolute',
                        left: 30 + d * indentStep,
                        top: -6, bottom: -6, width: theme.hairline,
                        background: c.line,
                      }} />
                    ))}

                    {/* Branch elbow connector */}
                    {depth > 1 && (
                      <div style={{
                        position: 'absolute',
                        left: 30 + (depth - 2) * indentStep,
                        top: '50%', width: indentStep - 18, height: theme.hairline,
                        background: isTarget && focus > 0.3 ? c.accent : c.line,
                        transform: `scaleX(${k})`, transformOrigin: 'left center',
                      }} />
                    )}

                    {/* Icon + name */}
                    <div style={{display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1, position: 'relative'}}>
                      <NodeIcon kind={node.kind} size={26} color={iconCol} />
                      <span style={{
                        fontFamily: MONO, fontSize: 26,
                        fontWeight: node.kind === 'folder' || isTarget ? 700 : 500,
                        color: isTarget && focus > 0.3 ? c.text : node.kind === 'folder' ? c.text : c.textMuted,
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                      }}>
                        {node.name}
                      </span>
                      {node.meta && !isTarget && (
                        <span style={{fontFamily: MONO, fontSize: 19, color: c.textDim, marginLeft: 8, whiteSpace: 'nowrap'}}>
                          {node.meta}
                        </span>
                      )}
                    </div>

                    {/* Highlight callout pill */}
                    {isTarget && pillText && (
                      <div style={{
                        position: 'relative', marginLeft: 18, flex: 'none',
                        padding: '8px 20px', borderRadius: theme.radius.pill,
                        background: c.accent, color: c.onAccent,
                        opacity: clamp01(pillIn * 2),
                        transform: `translateX(${(1 - pillIn) * 20}px) scale(${lerp(0.9, 1, clamp01(pillIn))})`,
                        boxShadow: flat ? 'none' : theme.glow(c.accent),
                        ...font(theme, 'body', {fontSize: 22, fontWeight: 700, whiteSpace: 'nowrap'}),
                      }}>
                        {pillText}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <FileTreeReveal
      theme={theme}
      title="Where the skill lives"
      rootName="automation-kit/"
      nodes={[
        {name: 'config/', kind: 'folder', depth: 1},
        {name: 'schedule.yaml', kind: 'file', depth: 2, meta: 'cron 07:00'},
        {name: 'skills/', kind: 'folder', depth: 1},
        {name: 'daily-brief/', kind: 'folder', depth: 2},
        {name: 'SKILL.md', kind: 'file', depth: 3, highlight: true, callout: 'Edit this file'},
        {name: 'template.md', kind: 'file', depth: 3, meta: 'output layout'},
        {name: 'scripts/', kind: 'folder', depth: 1},
        {name: 'run-brief.mjs', kind: 'file', depth: 2, meta: '48 lines'},
      ]}
    />
  );
}
