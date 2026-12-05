import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, life, prng} from '../../core/motion.js';
import {resolveTheme, SceneBackground} from '../../themes/index.jsx';

export const meta = {
  slug: 'ambient-grid-drift',
  name: 'Ambient Grid Drift',
  category: 'Ambient',
  kind: 'overlay',
  purpose: 'Subtle drifting architectural dot-matrix and hairline grid with a soft radial mask and occasional gentle node glints. Adds quiet motion behind or over static slides without distracting from copy.',
  whenToUse: 'Behind diagrams, title cards, or long static explanation beats where the canvas would otherwise feel frozen.',
  avoid: 'Dense spreadsheet or code captures where extra grid lines could clash with fine UI borders.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin (sets grid and glint colors).'},
    {name: 'spacing', type: 'number', default: '80', description: 'Grid cell size in 1080p pixels.'},
    {name: 'speed', type: 'number', default: '1', description: 'Drift speed multiplier.'},
    {name: 'opacity', type: 'number', default: '0.78', description: 'Master opacity of the overlay (0 to 1).'},
    {name: 'showLines', type: 'boolean', default: 'true', description: 'Draw hairline grid lines.'},
    {name: 'showDots', type: 'boolean', default: 'true', description: 'Draw intersection dots.'},
    {name: 'glints', type: 'number', default: '14', description: 'Approximate number of gentle node glints cycling at once.'},
    {name: 'seed', type: 'number', default: '7', description: 'Deterministic seed for node glint positions and timing.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-polish', t: '0:00', seconds: 0, note: 'Architectural dot-matrix and hairline grid with slow diagonal drift, radial falloff mask, and deterministic accent node glints.'},
  ],
};

export default function AmbientGridDrift({
  theme: th = 'studio',
  spacing = 80,
  speed = 1,
  opacity = 0.78,
  showLines = true,
  showDots = true,
  glints = 14,
  seed = 7,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const cell = Math.max(32, spacing);
  const cols = Math.ceil(1920 / cell) + 2;
  const rows = Math.ceil(1080 / cell) + 2;

  const ox = ((t * 16 * speed) % cell + cell) % cell;
  const oy = ((t * 10 * speed) % cell + cell) % cell;
  const master = life(t, 0, 0.45, Math.max(0.5, dur - 0.45), 0.45) * opacity;

  const patternId = `agd-${theme.id}-${seed}-${Math.round(cell)}`;
  const base = prng(seed);
  const nodes = [];
  const count = Math.max(0, Math.round(glints));

  for (let i = 0; i < count; i++) {
    const lifetime = 1.6 + base() * 1.8;
    const phase = base() * lifetime;
    const cycle = Math.floor((t + phase) / lifetime);
    const f = (t + phase) / lifetime - cycle;
    const r = prng(seed * 6151 + i * 97813 + cycle * 104729);
    const col = 1 + Math.floor(r() * (cols - 3));
    const row = 1 + Math.floor(r() * (rows - 3));
    const gx = col * cell + ox;
    const gy = row * cell + oy;
    const env = Math.pow(Math.sin(Math.PI * f), 1.4);
    const useAccent2 = r() > 0.72 && c.accent2;
    const colHex = useAccent2 ? c.accent2 : c.accent;
    const cross = 10 + r() * 8;

    nodes.push(
      <g key={i} opacity={env * 0.92}>
        <circle cx={gx} cy={gy} r={22} fill={colHex} opacity={0.22} />
        <line x1={gx - cross} y1={gy} x2={gx + cross} y2={gy} stroke={colHex} strokeWidth={1.5} opacity={0.85} />
        <line x1={gx} y1={gy - cross} x2={gx} y2={gy + cross} stroke={colHex} strokeWidth={1.5} opacity={0.85} />
        <circle cx={gx} cy={gy} r={3.2} fill={colHex} />
      </g>,
    );
  }

  return (
    <AbsoluteFill style={{
      pointerEvents: 'none',
      overflow: 'hidden',
      opacity: master,
      maskImage: 'radial-gradient(ellipse 78% 74% at 50% 48%, #000 34%, rgba(0,0,0,0.4) 70%, transparent 100%)',
      WebkitMaskImage: 'radial-gradient(ellipse 78% 74% at 50% 48%, #000 34%, rgba(0,0,0,0.4) 70%, transparent 100%)',
    }}>
      <div style={{
        position: 'absolute',
        left: (W - 1920 * u) / 2,
        top: (H - 1080 * u) / 2,
        width: 1920,
        height: 1080,
        transform: `scale(${u})`,
        transformOrigin: '0 0',
      }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{display: 'block'}}>
          <defs>
            <pattern id={patternId} width={cell} height={cell} patternUnits="userSpaceOnUse" patternTransform={`translate(${ox} ${oy})`}>
              {showLines && (
                <path
                  d={`M ${cell} 0 L 0 0 0 ${cell}`}
                  fill="none"
                  stroke={c.text}
                  strokeWidth={theme.hairline}
                  strokeOpacity={0.18}
                />
              )}
              {showDots && (
                <circle cx={0} cy={0} r={2.2} fill={c.text} fillOpacity={0.48} />
              )}
            </pattern>
          </defs>
          <rect x={0} y={0} width={1920} height={1080} fill={`url(#${patternId})`} />
          {nodes}
        </svg>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <SceneBackground theme={theme} />
      <AmbientGridDrift theme={theme} />
    </AbsoluteFill>
  );
}
