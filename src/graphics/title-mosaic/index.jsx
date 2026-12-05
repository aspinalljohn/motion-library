import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useTimeScale, ramp, easeInOut, easeOutExpo, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderClip, PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'title-mosaic',
  name: 'Title Mosaic',
  category: 'Chapters & structure',
  kind: 'scene',
  purpose: 'A title card that turns into a preview wall: the title blurs in word by word, then a grid of clips from the rest of the video pops in tile by tile and covers it.',
  whenToUse: 'Right after the cold open of a list video ("here are 9 things..."), to promise everything coming up in one look. The tilted version works as a montage beat ("and it can do all of this").',
  avoid: 'Tiles that are near-identical screenshots; the wall only works when every tile looks different. Titles longer than a short line.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'title', type: 'string', default: "''", description: 'Big title (a number and a word or two).'},
    {name: 'subtitle', type: 'string', default: "''", description: 'Smaller line under the title.'},
    {name: 'tiles', type: '(src | ReactNode)[]', default: '9 placeholder clips', description: 'Clips or images for the wall, in pop order. Each renders on a 16:9 stage scaled to cover its tile.'},
    {name: 'columns', type: 'number', default: '3', description: 'Grid columns; rows follow from the tile count.'},
    {name: 'tilt', type: 'boolean | number', default: 'false', description: 'Tilt the wall in 3D and let it drift slowly. A number sets the tilt angle in degrees (true = 12).'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '0:26', seconds: 26, note: '"9 Things" title blurs in word by word, then nine clip tiles pop in one by one with a quick flash and cover it.'},
    {creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '4:31', seconds: 271, note: 'Same wall on a tilted, drifting plane.'},
  ],
};

// One footage tile: a full-size 16:9 stage scaled to cover the cell, so any
// node (placeholder, <OffthreadVideo>, <Img>) lays out as it would full-frame.
function Tile({src, w, h, W, H}) {
  const k = Math.max(w / W, h / H);
  return (
    <div style={{position: 'absolute', left: (w - W * k) / 2, top: (h - H * k) / 2, width: W, height: H, transform: `scale(${k})`, transformOrigin: '0 0'}}>
      <AbsoluteFill><Media src={src} /></AbsoluteFill>
    </div>
  );
}

// Words blur and rise in, one after another.
function BlurWords({text, t, start, gap, style}) {
  return (
    <div style={style}>
      {text.split(/\s+/).filter(Boolean).map((w, i) => {
        const p = ramp(t, start + i * gap, 0.45, easeOutExpo);
        return (
          <span key={i} style={{display: 'inline-block', marginRight: '0.26em', opacity: Math.min(1, p * 1.6), filter: p < 1 ? `blur(${(1 - p) * 14}px)` : 'none', transform: `translateY(${(1 - p) * 0.18}em) scale(${1 + (1 - p) * 0.08})`}}>{w}</span>
        );
      })}
    </div>
  );
}

export default function TitleMosaic({theme: th = 'studio', title = '', subtitle = '', tiles, columns = 3, tilt = false}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const s = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const list = tiles && tiles.length ? tiles : Array.from({length: 9}, (_, i) => <PlaceholderClip index={i} />);
  const cols = Math.max(1, columns);
  const rows = Math.max(1, Math.ceil(list.length / cols));
  const tiltDeg = tilt === true ? 12 : typeof tilt === 'number' ? tilt : 0;
  const tilted = tiltDeg !== 0;

  // Timeline.
  const exit = ramp(t, dur - 0.4, 0.4, easeInOut);
  const titleWords = title.split(/\s+/).filter(Boolean).length;
  const subAt = s(0.15 + titleWords * 0.09 + 0.1);
  const tilesAt = s(1.6);

  // Grid: flat fills the frame edge to edge; tilted adds a ring of repeated
  // tiles so the rotated plane still covers the corners.
  const ring = tilted ? 1 : 0;
  const gc = cols + ring * 2;
  const gr = rows + ring * 2;
  const gap = Math.round(W * 0.005);
  const tw = W / cols;
  const tH = H / rows;
  const cells = [];
  for (let r = 0; r < gr; r += 1) {
    for (let q = 0; q < gc; q += 1) {
      const ir = r - ring;
      const iq = q - ring;
      const inside = ir >= 0 && ir < rows && iq >= 0 && iq < cols;
      const raw = inside ? ir * cols + iq : null;
      if (inside && raw >= list.length) continue;
      const src = inside ? list[raw] : list[(((r * 7 + q * 3) % list.length) + list.length) % list.length];
      const d = Math.hypot(q - (gc - 1) / 2, r - (gr - 1) / 2);
      cells.push({r, q, src, order: tilted ? d : raw});
    }
  }
  const rank = [...cells].sort((a, b) => a.order - b.order);
  const step = tilted ? s(0.055) : s(Math.min(0.14, 1.3 / Math.max(1, cells.length)));

  // Tilted plane: slow drift across the run.
  const drift = tilted ? t / Math.max(1, dur) : 0;
  const plane = tilted
    ? `perspective(${W * 1.4}px) rotateX(${tiltDeg * 1.5}deg) rotateZ(${-tiltDeg + drift * 2}deg) scale(${1.12 + drift * 0.04}) translateX(${lerp(-W * 0.025, W * 0.025, drift)}px)`
    : `scale(${1 + 0.035 * ramp(t, tilesAt + cells.length * step, Math.max(0.5, dur - tilesAt - cells.length * step), easeInOut)})`;

  const fs = Math.max(64, Math.min(170, (W * 0.9) / Math.max(4, title.length) * 1.7));

  return (
    <AbsoluteFill style={{opacity: 1 - exit, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: `0 ${W * 0.08}px`, opacity: 1 - ramp(t, tilesAt + cells.length * step * 0.5, s(0.5), easeInOut)}}>
        <BlurWords text={title} t={t} start={s(0.15)} gap={s(0.09)} style={font(theme, 'display', {
          fontSize: fs, lineHeight: 1.02, color: c.text, textAlign: 'center', textShadow: theme.glow(c.accent),
          maxWidth: W * 0.84, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden', paddingBottom: '0.08em',
        })} />
        {subtitle && (
          <BlurWords text={subtitle} t={t} start={subAt} gap={s(0.07)} style={font(theme, 'body', {
            fontSize: Math.min(46, fs * 0.3), color: c.textMuted, marginTop: fs * 0.16, textAlign: 'center', maxWidth: W * 0.7,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          })} />
        )}
      </AbsoluteFill>

      <AbsoluteFill style={{transform: plane, transformOrigin: '50% 50%'}}>
        {cells.map((cell) => {
          const i = rank.indexOf(cell);
          const at = tilesAt + i * step;
          const p = ramp(t, at, s(0.35), easeOutExpo);
          if (p <= 0) return null;
          const flash = 1 - ramp(t, at + s(0.03), s(0.22));
          const x = (cell.q - ring) * tw + gap / 2;
          const y = (cell.r - ring) * tH + gap / 2;
          const w = tw - gap;
          const h = tH - gap;
          return (
            <div key={`${cell.r}-${cell.q}`} style={{
              position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', borderRadius: theme.radius.small,
              opacity: Math.min(1, p * 2.5), transform: `scale(${0.9 + 0.1 * p})`, background: c.surface,
            }}>
              <Tile src={cell.src} w={w} h={h} W={W} H={H} />
              <div style={{position: 'absolute', inset: 0, background: c.text, opacity: 0.85 * flash}} />
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  const tiles = [
    <PlaceholderClip index={0} />, <PlaceholderScreen variant="dashboard" mode="light" seed={2} />, <PlaceholderClip index={2} />,
    <PlaceholderScreen variant="app" seed={4} />, <PlaceholderClip index={4} />, <PlaceholderScreen variant="doc" mode="light" seed={6} />,
    <PlaceholderClip index={6} />, <PlaceholderClip index={7} />, <PlaceholderScreen variant="dashboard" seed={8} />,
  ];
  return <TitleMosaic theme={theme} title="9 things" subtitle="how smart teams will use AI next year" tiles={tiles} />;
}
