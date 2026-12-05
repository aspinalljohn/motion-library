import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, life, prng} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'streak-particles',
  name: 'Streak Particles',
  category: 'Ambient',
  kind: 'overlay',
  purpose: 'Sparse thin light streaks that flick diagonally across the frame. Keeps a static screen or slide section feeling alive without pulling the eye.',
  whenToUse: 'Under long, still stretches: a slide you talk over, a paused screen recording, a split layout. Lay it over the whole section, not a single beat.',
  avoid: 'Dense or bright settings on busy footage, and moments where the viewer must read small text in the screen. Never as the main graphic.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin (sets the default streak colour).'},
    {name: 'density', type: 'number', default: '20', description: 'About how many streaks are visible at once (15 to 25 reads as sparse).'},
    {name: 'angle', type: 'number', default: '135', description: 'Travel direction in degrees, screen space (0 = right, 90 = down, 135 = down-left, 45 = down-right).'},
    {name: 'color', type: 'string', default: 'theme text', description: 'Streak colour; opacity is applied per streak (low).'},
    {name: 'seed', type: 'number', default: '11', description: 'Changes the streak pattern.'},
    {name: 'speed', type: 'number', default: '1', description: 'Travel speed multiplier.'},
  ],
  sources: [
    {creator: 'Alex Finn', videoId: 'OtcBaPBcCJA', t: '0:02', seconds: 2, note: 'Thin white diagonal dashes, 1-2 px, varied length and opacity, short-lived, over the whole layout incl. face cam.'},
    {creator: 'Alex Finn', videoId: 'QmOVQ-xOwXw', t: '0:02', seconds: 2, note: 'Same drifting white streak layer over a dark canvas and screen sections, 10-20 visible at a time.'},
  ],
};

export default function StreakParticles({theme: th = 'studio', density = 20, angle = 135, color, seed = 11, speed = 1}) {
  const theme = resolveTheme(th);
  const t = useT();
  const dur = useDur();
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const col = color || theme.colors.text;
  const a = (angle * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const n = Math.max(0, Math.round(density * 1.25)); // envelopes keep ~80% visible
  const master = life(t, 0, 0.35, dur - 0.35, 0.35);
  const base = prng(seed);

  const streaks = [];
  for (let i = 0; i < n; i++) {
    const L = 0.45 + base() * 0.8; // lifetime, seconds
    const phase = base() * L;
    const k = Math.floor((t + phase) / L);
    const f = (t + phase) / L - k;
    const r = prng(seed * 7919 + i * 104729 + k * 1299709);
    const v = (240 + r() * 420) * speed * u;
    const len = (14 + r() * 46) * u;
    const thick = (1.6 + r() * 1.6) * u;
    const op = (0.22 + r() * 0.5) * Math.pow(Math.sin(Math.PI * f), 0.8);
    const travel = v * L;
    const mx = r() * W;
    const my = r() * H;
    const x = mx + dx * travel * (f - 0.5);
    const y = my + dy * travel * (f - 0.5);
    streaks.push(
      <div key={i} style={{
        position: 'absolute', left: x, top: y, width: len, height: thick, borderRadius: thick,
        transformOrigin: '0 50%', transform: `rotate(${angle}deg) translateX(${-len}px)`,
        background: `linear-gradient(90deg, transparent, ${col})`, opacity: op,
      }} />,
    );
  }
  return <AbsoluteFill style={{pointerEvents: 'none', opacity: master, overflow: 'hidden'}}>{streaks}</AbsoluteFill>;
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="app" mode="dark" />
      <StreakParticles theme={theme} />
    </AbsoluteFill>
  );
}
