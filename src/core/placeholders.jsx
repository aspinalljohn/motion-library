// Stand-in footage and assets so every graphic previews without binaries.
// Real footage replaces these through each graphic's media props.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {prng} from './motion.js';

const UI = {
  dark: {bg: '#16171b', panel: '#1e2026', side: '#121317', line: '#2b2e36', text: '#e6e7ea', dim: '#6d717c', bubble: '#2a2d35', accent: '#5b8cff'},
  light: {bg: '#f6f6f7', panel: '#ffffff', side: '#eceef1', line: '#dfe2e7', text: '#1b1d22', dim: '#8b909b', bubble: '#eef0f4', accent: '#3b6cf6'},
};

const Bar = ({w, h = 12, c, r = 6, style = {}}) => (
  <div style={{width: w, height: h, borderRadius: r, background: c, ...style}} />
);

// A fake desktop app window (sidebar + chat/document). variant: app | doc | dashboard
export function PlaceholderScreen({variant = 'app', mode = 'dark', seed = 3}) {
  const u = UI[mode];
  const r = prng(seed);
  const rows = Array.from({length: 14}, () => 0.35 + r() * 0.55);
  return (
    <AbsoluteFill style={{background: u.bg, fontFamily: '"ML Inter", Inter, sans-serif'}}>
      <div style={{height: 44, display: 'flex', alignItems: 'center', gap: 9, padding: '0 18px', borderBottom: `1px solid ${u.line}`}}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{width: 13, height: 13, borderRadius: 7, background: c}} />)}
        <Bar w={260} h={14} c={u.line} style={{marginLeft: 'auto', marginRight: 'auto'}} />
      </div>
      <div style={{position: 'absolute', top: 44, bottom: 0, left: 0, width: '19%', background: u.side, padding: 22, display: 'flex', flexDirection: 'column', gap: 16}}>
        {rows.slice(0, 11).map((w, i) => (
          <div key={i} style={{display: 'flex', gap: 10, alignItems: 'center'}}>
            <div style={{width: 18, height: 18, borderRadius: 5, background: i === 2 ? u.accent : u.line}} />
            <Bar w={`${w * 100}%`} c={i === 2 ? u.text : u.line} h={11} />
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', top: 44, bottom: 0, left: '19%', right: 0, padding: '48px 9%', display: 'flex', flexDirection: 'column', gap: 26}}>
        {variant === 'dashboard' ? (
          <>
            <div style={{display: 'flex', gap: 22}}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{flex: 1, height: 150, borderRadius: 14, background: u.panel, border: `1px solid ${u.line}`, padding: 22}}>
                  <Bar w="40%" c={u.dim} h={10} />
                  <div style={{fontSize: 46, fontWeight: 700, color: u.text, marginTop: 18}}>{['12.4K', '3.8%', '$41K'][i]}</div>
                </div>
              ))}
            </div>
            <div style={{flex: 1, borderRadius: 14, background: u.panel, border: `1px solid ${u.line}`, padding: 28, display: 'flex', alignItems: 'flex-end', gap: 14}}>
              {rows.map((h, i) => <div key={i} style={{flex: 1, height: `${h * 85}%`, borderRadius: 6, background: i === 9 ? u.accent : u.line}} />)}
            </div>
          </>
        ) : variant === 'doc' ? (
          <div style={{background: u.panel, borderRadius: 14, border: `1px solid ${u.line}`, padding: 48, display: 'flex', flexDirection: 'column', gap: 18}}>
            <Bar w="55%" h={30} c={u.text} r={8} />
            {rows.map((w, i) => <Bar key={i} w={`${w * 100}%`} c={i === 5 ? u.accent : u.line} />)}
          </div>
        ) : (
          rows.slice(0, 7).map((w, i) => (
            <div key={i} style={{alignSelf: i % 2 ? 'flex-end' : 'flex-start', width: `${30 + w * 35}%`, background: i % 2 ? u.accent : u.bubble, borderRadius: 18, padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 9}}>
              <Bar w="92%" c={i % 2 ? 'rgba(255,255,255,.75)' : u.dim} h={10} />
              <Bar w={`${w * 80}%`} c={i % 2 ? 'rgba(255,255,255,.55)' : u.line} h={10} />
            </div>
          ))
        )}
      </div>
    </AbsoluteFill>
  );
}

// A presenter stand-in: warm room, soft bokeh, head-and-shoulders silhouette.
export function PlaceholderFace({tone = 0}) {
  const frame = useCurrentFrame();
  const sway = Math.sin(frame / 22) * 6;
  const skins = ['#d9a487', '#b98466', '#8d5d43'];
  return (
    <AbsoluteFill style={{background: 'linear-gradient(160deg,#4a3a33 0%,#2a211d 55%,#17120f 100%)', overflow: 'hidden'}}>
      {[[18, 22, 140, '#ffcf8a'], [80, 18, 110, '#8ad1ff'], [70, 70, 180, '#ff9ad5'], [12, 75, 90, '#ffe3a8']].map(([x, y, s, c], i) => (
        <div key={i} style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: s, height: s, borderRadius: '50%', background: c, opacity: 0.18, filter: 'blur(18px)', transform: 'translate(-50%,-50%)'}} />
      ))}
      <div style={{position: 'absolute', left: '50%', bottom: '-6%', width: '78%', height: '42%', transform: `translateX(calc(-50% + ${sway * 0.5}px))`, borderRadius: '48% 48% 0 0', background: 'linear-gradient(180deg,#3b4352,#232833)'}} />
      <div style={{position: 'absolute', left: '50%', top: '22%', width: '34%', aspectRatio: '0.82', transform: `translateX(calc(-50% + ${sway}px))`, borderRadius: '46% 46% 44% 44%', background: `radial-gradient(circle at 40% 35%, ${skins[tone % 3]}, #6e4936 120%)`}} />
      <div style={{position: 'absolute', left: '50%', top: '18%', width: '36%', height: '14%', transform: `translateX(calc(-50% + ${sway}px))`, borderRadius: '50% 50% 30% 30%', background: '#2b1d16'}} />
    </AbsoluteFill>
  );
}

// Phone screen content (no bezel: phone-stage draws the device).
export function PlaceholderPhone({mode = 'light', seed = 7}) {
  const u = UI[mode];
  const r = prng(seed);
  return (
    <AbsoluteFill style={{background: u.bg, padding: '120px 34px 40px', display: 'flex', flexDirection: 'column', gap: 22, fontFamily: '"ML Inter", Inter, sans-serif'}}>
      <Bar w="50%" h={26} c={u.text} r={8} />
      {Array.from({length: 7}, (_, i) => (
        <div key={i} style={{alignSelf: i % 2 ? 'flex-end' : 'flex-start', width: `${45 + r() * 35}%`, background: i % 2 ? u.accent : u.bubble, borderRadius: 22, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 8}}>
          <Bar w="90%" c={i % 2 ? 'rgba(255,255,255,.8)' : u.dim} h={11} />
          <Bar w={`${40 + r() * 50}%`} c={i % 2 ? 'rgba(255,255,255,.55)' : u.line} h={11} />
        </div>
      ))}
      <div style={{marginTop: 'auto', height: 64, borderRadius: 32, border: `2px solid ${u.line}`, background: u.panel}} />
    </AbsoluteFill>
  );
}

const LOGO_SET = [
  ['#ff7a59', '#ff3d6e', 'circle'], ['#5b8cff', '#7b5cff', 'triangle'], ['#2bd4a4', '#13a88a', 'ring'],
  ['#ffc24b', '#ff8a3d', 'star'], ['#9b6bff', '#d06bff', 'bars'], ['#3dd6ff', '#2a8cff', 'diamond'],
  ['#ff5fa2', '#ff9a6b', 'wave'], ['#6be675', '#2fb56a', 'hex'], ['#f5f5f5', '#bdbdbd', 'dot'],
];

// Generic geometric app logos (index picks one of 9). No real brands.
export function PlaceholderLogo({index = 0, size = 120, radius = 0.26}) {
  const [a, b, shape] = LOGO_SET[((index % LOGO_SET.length) + LOGO_SET.length) % LOGO_SET.length];
  const g = {
    circle: <circle cx="50" cy="50" r="20" fill="#fff" />,
    triangle: <polygon points="50,28 72,70 28,70" fill="#fff" />,
    ring: <circle cx="50" cy="50" r="19" fill="none" stroke="#fff" strokeWidth="9" />,
    star: <polygon points="50,26 56,43 74,43 60,54 65,72 50,61 35,72 40,54 26,43 44,43" fill="#fff" />,
    bars: <g fill="#fff"><rect x="30" y="44" width="9" height="26" rx="3" /><rect x="45" y="32" width="9" height="38" rx="3" /><rect x="60" y="38" width="9" height="32" rx="3" /></g>,
    diamond: <rect x="35" y="35" width="30" height="30" rx="5" transform="rotate(45 50 50)" fill="#fff" />,
    wave: <path d="M26 56 Q38 36 50 52 T74 46" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />,
    hex: <polygon points="50,28 69,39 69,61 50,72 31,61 31,39" fill="#fff" />,
    dot: <circle cx="50" cy="50" r="12" fill="#222" />,
  }[shape];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{display: 'block'}}>
      <defs>
        <linearGradient id={`lg${index}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="100" height="100" rx={radius * 100} fill={`url(#lg${index})`} />
      {g}
    </svg>
  );
}

export const LOGO_NAMES = ['Relay', 'Prism', 'Orbit', 'Nova', 'Stack', 'Gem', 'Flow', 'Hive', 'Dot'];

export const samplePosts = [
  {name: 'Maya Chen', handle: '@mayabuilds', verified: true, text: 'Shipped the whole onboarding flow in one afternoon. Two years ago this was a sprint.', color: '#ff7a59'},
  {name: 'Dev Patel', handle: '@devp', verified: false, text: 'Is anyone else running their agents overnight now? Woke up to 14 merged PRs.', color: '#5b8cff'},
  {name: 'Lena Ortiz', handle: '@lenao', verified: true, text: 'Hot take: the tool matters less than the workflow you wrap around it.', color: '#2bd4a4'},
  {name: 'Sam Okafor', handle: '@samok', verified: false, text: 'When is this rolling out in Europe?', color: '#ffc24b'},
  {name: 'Priya Rao', handle: '@priyarao', verified: true, text: 'Replaced three subscriptions with one prompt and a cron job.', color: '#9b6bff'},
  {name: 'Tom Becker', handle: '@tbecker', verified: false, text: 'Need this on mobile yesterday.', color: '#3dd6ff'},
];

// Abstract "footage" tiles for mosaics and montages; slow internal drift.
export function PlaceholderClip({index = 0}) {
  const frame = useCurrentFrame();
  const r = prng(index * 97 + 11);
  const hues = [r() * 360, r() * 360, r() * 360];
  const d = frame * (0.15 + r() * 0.2);
  return (
    <AbsoluteFill style={{background: `linear-gradient(${135 + d}deg, hsl(${hues[0]} 60% 38%), hsl(${hues[1]} 55% 18%))`, overflow: 'hidden'}}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{position: 'absolute', left: `${20 + r() * 60 + Math.sin((frame + i * 40) / 40) * 4}%`, top: `${20 + r() * 60}%`, width: `${18 + r() * 30}%`, aspectRatio: '1', borderRadius: i === 1 ? 18 : '50%', background: `hsl(${hues[2] + i * 30} 70% ${55 + i * 8}%)`, opacity: 0.55, filter: 'blur(2px)', transform: 'translate(-50%,-50%)'}} />
      ))}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, transparent 55%, rgba(0,0,0,.45))'}} />
    </AbsoluteFill>
  );
}
