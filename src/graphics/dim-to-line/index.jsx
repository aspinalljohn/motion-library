import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeInOut, easeOut, useTimeScale} from '../../core/motion.js';
import {resolveTheme} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'dim-to-line',
  name: 'Dim to Line',
  category: 'Annotations',
  kind: 'wrapper',
  purpose: 'Scrolls a long page (press release, policy, changelog) to the part that matters, then fades every other line to grey so one sentence is left standing. No boxes or arrows: the page itself points at the line.',
  whenToUse: 'When you quote one sentence from a long official document ("buried in paragraph four, they admit..."). Start it as you introduce the source; the dim lands as you read the line.',
  avoid: 'Short pages that fit on screen without scrolling (use highlighter-sweep), or marking more than two bands at once.',
  durationInFrames: 210,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin (colours the optional margin bar).'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'The page. Rendered at frame width and pageHeight tall, top aligned; scale your screenshot to frame width and set pageHeight to match.'},
    {name: 'pageHeight', type: 'number', default: '2200', description: 'Page height in px at frame width.'},
    {name: 'scrollFrom', type: 'number', default: '0', description: 'Page y at the top of the frame when it starts.'},
    {name: 'scrollTo', type: 'number', default: 'centres the focus band', description: 'Page y at the top of the frame when the scroll lands.'},
    {name: 'focus', type: '{x, y, w, h} | Array<{x, y, w, h}>', default: '{x: 300, y: 1000, w: 1320, h: 52}', description: 'Band(s) that stay bright, in page px.'},
    {name: 'tone', type: "'light' | 'dark'", default: "'light'", description: 'Page background. Light pages fade toward white, dark pages toward black.'},
    {name: 'dim', type: 'number', default: '0.8', description: 'How far the rest fades (0 to 1).'},
    {name: 'zoom', type: 'number', default: '1.1', description: 'Slow push-in toward the band over the whole shot.'},
    {name: 'bar', type: 'boolean', default: 'true', description: 'Thin accent bar in the margin beside the band as it lands.'},
  ],
  sources: [
    {creator: 'ColdFusion', videoId: 'UWvObtGg6Rk', t: '4:38', seconds: 278, note: 'Press release scrolls up with a slight zoom, then every line fades to light grey except one clause that stays black; no box or marker.'},
  ],
};

export default function DimToLine({
  theme: th = 'studio', children, pageHeight = 2200, scrollFrom = 0, scrollTo, focus = {x: 300, y: 1000, w: 1320, h: 52},
  tone = 'light', dim = 0.8, zoom = 1.1, bar = true,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const ts = useTimeScale(7);
  const {width: W, height: H} = useVideoConfig();
  const bands = (Array.isArray(focus) ? focus : [focus]).filter(Boolean);
  const f0 = bands[0] || {x: 0, y: H / 2, w: W, h: 50};
  const fx = f0.x + f0.w / 2;
  const fy = f0.y + f0.h / 2;
  const target = scrollTo ?? Math.max(0, Math.min(pageHeight - H, fy - H * 0.47));

  const scroll = scrollFrom + (target - scrollFrom) * ramp(t, ts(0.15), ts(2.7), easeInOut);
  const z = 1 + (zoom - 1) * ramp(t, 0, dur, (x) => x);
  const k = ramp(t, ts(3.0), ts(0.75), easeInOut);
  const barK = ramp(t, ts(3.35), ts(0.45), easeOut);

  const fade = tone === 'dark' ? '#000' : '#fff';
  const pad = 8;
  const page = children ? <Media src={children} position="top" /> : <AbsoluteFill style={{background: c.bg2}} />;

  return (
    <AbsoluteFill style={{backgroundColor: tone === 'dark' ? '#000' : '#fff', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', left: 0, top: 0, width: W, height: pageHeight,
        transformOrigin: `${fx}px ${fy}px`, transform: `translateY(${-scroll}px) scale(${z})`,
      }}>
        {/* Everything, faded and desaturated as k rises. */}
        <div style={{position: 'absolute', inset: 0, isolation: 'isolate', filter: k > 0.001 ? `grayscale(${k})` : 'none'}}>
          {page}
          <div style={{position: 'absolute', inset: 0, background: fade, opacity: k * dim, mixBlendMode: tone === 'dark' ? 'multiply' : 'screen'}} />
        </div>
        {/* The bands, untouched. */}
        {k > 0.001 && bands.map((b, i) => (
          <div key={i} style={{
            position: 'absolute', inset: 0,
            clipPath: `inset(${b.y - pad}px ${W - b.x - b.w - pad}px ${pageHeight - b.y - b.h - pad}px ${b.x - pad}px)`,
          }}>{page}</div>
        ))}
        {bar && bands.map((b, i) => (
          <div key={`b${i}`} style={{
            position: 'absolute', left: b.x - 30, top: b.y + b.h * (1 - barK) / 2, width: 6, height: b.h * barK,
            background: c.accent, borderRadius: theme.radius.pill > 10 ? 3 : 0,
            boxShadow: theme.glow(c.accent) === 'none' ? 'none' : `0 0 14px ${c.accent}`,
          }} />
        ))}
      </div>
    </AbsoluteFill>
  );
}

// ---- Example footage: a generic light press-release page (stand-in for a screenshot). ----
const PAGE = {
  col: 290, line: 56, fs: 32,
  title: ['Halden Labs moves its entire back office', 'to AI agents after six-month pilot'],
  paras: [
    {y: 560, lines: [
      'SAN DIEGO: Halden Labs today announced that every finance and operations',
      'workflow in the company now runs through a fleet of AI agents, following a pilot',
      'across invoicing, vendor payments, payroll checks and month-end reporting. The',
      'pilot began with a single reconciliation task and expanded once error rates fell',
      'below those of the manual process it replaced.',
    ]},
    {y: 900, lines: [
      '"We did not set out to remove people from the process," said Dana Ruiz, head of',
      'operations. "We set out to remove the waiting." Staff now review exceptions only,',
      'and the agents escalate anything they cannot verify against the source records.',
      'The company says agents now close the books in four hours instead of nine days.',
      'Halden Labs plans to publish the workflow templates it built during the pilot so',
      'other small teams can run the same playbook without writing custom code.',
    ]},
    {y: 1290, lines: [
      'The rollout covered 41 recurring tasks. Each one was documented as a checklist',
      'first, then handed to an agent with read-only access for two weeks before it was',
      'allowed to act. Tasks that failed review twice went back to a person by default.',
      'The company did not disclose what the pilot cost.',
    ]},
    {y: 1570, lines: [
      'About Halden Labs',
      'Halden Labs builds scheduling and billing software for independent clinics. The',
      'company employs 38 people across three offices.',
    ]},
  ],
};
const SAMPLE_FOCUS = {x: PAGE.col, y: 900 + 3 * PAGE.line, w: 1330, h: PAGE.line};

function SamplePage() {
  const ff = '"ML Inter", Inter, sans-serif';
  const L = (txt, y, extra = {}) => (
    <div style={{position: 'absolute', left: PAGE.col, top: y, height: PAGE.line, lineHeight: `${PAGE.line}px`, fontSize: PAGE.fs, whiteSpace: 'nowrap', color: '#24262b', ...extra}}>{txt}</div>
  );
  return (
    <AbsoluteFill style={{background: '#ffffff', fontFamily: ff}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 104, background: '#17181b', display: 'flex', alignItems: 'center', gap: 44, padding: `0 ${PAGE.col}px`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
          <div style={{width: 30, height: 30, borderRadius: 8, background: '#4f7cff'}} />
          <div style={{color: '#fff', fontSize: 34, fontWeight: 800, letterSpacing: '-0.02em'}}>Newsroom</div>
        </div>
        {['Company', 'Press Kit', 'Leadership', 'Contacts'].map((n) => <div key={n} style={{color: '#b8bbc4', fontSize: 22, fontWeight: 500}}>{n}</div>)}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 104, height: 62, background: '#2a2c31', display: 'flex', alignItems: 'center', padding: `0 ${PAGE.col}px`, color: '#fff', fontSize: 22, fontWeight: 700}}>Press Release</div>
      {PAGE.title.map((s, i) => L(s, 250 + i * 74, {fontSize: 60, fontWeight: 800, color: '#111214', letterSpacing: '-0.02em', height: 74, lineHeight: '74px'}))}
      {L('November 24, 2026', 420, {fontSize: 24, color: '#7a7e88'})}
      {PAGE.paras.flatMap((p, pi) => p.lines.map((s, i) => (
        <React.Fragment key={`${pi}-${i}`}>{L(s, p.y + i * PAGE.line, pi === 3 && i === 0 ? {fontWeight: 800, color: '#111214'} : {})}</React.Fragment>
      )))}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <DimToLine theme={theme} pageHeight={2200} scrollFrom={60} focus={SAMPLE_FOCUS}>
      <SamplePage />
    </DimToLine>
  );
}
