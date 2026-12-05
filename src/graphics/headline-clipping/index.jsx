import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeInOut, easeIn, clamp01, lerp, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'headline-clipping',
  name: 'Headline Clipping',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Puts a news headline on screen as a torn paper clipping that unrolls over a dimmed background, so a claim reads as reported fact. Pile mode slaps several tilted clippings on top of each other to show the weight of coverage.',
  whenToUse: 'When you cite coverage: "this made the news", "every outlet is writing about it", "a new report says". Use unfurl with one or two clippings for a single story (the second can be a dark card with the follow-up); use pile when you say "and it is not just one source".',
  avoid: 'Real publication names, logos or screenshots you do not have rights to. More than two clippings in unfurl mode or five in pile mode; long body text (headline + one deck line is the point).',
  durationInFrames: 165,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'clippings', type: 'Array<{source, headline, deck, byline, tone}>', default: '[]', description: 'The clippings in order. source = masthead line, headline clamps to 3 lines, deck to 2, byline is a small line. tone: light (paper, default) or dark (ink card).'},
    {name: 'mode', type: "'unfurl' | 'pile'", default: "'unfurl'", description: 'unfurl: up to 2 clippings curl open one after the other. pile: up to 5 clippings slap in from off-frame and stack at different tilts.'},
    {name: 'dim', type: 'number', default: '0.45', description: 'How much the background darkens (0..1) as the clippings arrive.'},
    {name: 'edge', type: "'torn' | 'clean'", default: "'torn'", description: 'Ragged torn top and bottom edges, or clean cut paper.'},
    {name: 'children', type: 'ReactNode | src', default: 'none', description: 'Backdrop footage (screen, page, b-roll). Blurred and dimmed behind the clippings. Omit for the skin ground.'},
  ],
  sources: [
    {creator: 'Fireship', videoId: 'sPGzM3ktJVE', t: '2:54', seconds: 174, note: 'White headline plate curls open over a website screenshot, then a dark ink article card peels in under it about 0.3 s later; both settle with a slight tilt and hold.'},
    {creator: 'ColdFusion', videoId: 'UWvObtGg6Rk', t: '7:30', seconds: 450, note: 'Grey-gradient paper strip with a ragged torn bottom edge, masthead, serif headline, deck and tiny byline, dissolving in over footage.'},
    {creator: 'PolyMatter', videoId: 't9PF8V132Y4', t: '6:22', seconds: 382, note: 'Article headline card held in a sharp centre band with the edges vignetted and a slow push-in.'},
    {creator: 'How Money Works', videoId: 'FhVbxweMaWM', t: '4:06', seconds: 246, note: 'Torn headline strips from different outlets slap onto the desk at different tilts, each covering the last; the pile pushes out at the end.'},
  ],
};

// Polygon for a strip of paper with ragged top and bottom edges.
function tornPath(seed, torn) {
  if (!torn) return 'none';
  const r = prng(seed);
  const n = 34;
  const top = Array.from({length: n + 1}, (_, i) => `${((i / n) * 100).toFixed(2)}% ${(r() * 9).toFixed(1)}px`);
  const bot = Array.from({length: n + 1}, (_, i) => `${(100 - (i / n) * 100).toFixed(2)}% calc(100% - ${(r() * 14).toFixed(1)}px)`);
  return `polygon(${[...top, ...bot].join(',')})`;
}

// Static paper grain, grey noise multiplied over the paper.
function Grain({seed, opacity}) {
  const id = `hc-grain-${seed}`;
  return (
    <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity, mixBlendMode: 'multiply', pointerEvents: 'none'}}>
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}

// One clipping. reveal 0..1 unrolls it from the left with a paper roll at the edge.
function Clipping({theme, item, width, seed, reveal = 1, torn = true, scale = 1}) {
  const c = theme.colors;
  const dark = item.tone === 'dark';
  const paper = dark ? c.surface2 : c.text;
  const ink = dark ? c.text : c.bg;
  const shade = `color-mix(in srgb, ${paper} 82%, ${c.bg})`;
  const head = item.headline || '';
  const hs = (head.length > 90 ? 0.78 : head.length > 60 ? 0.88 : 1) * (dark ? 70 : 80) * scale;
  const pad = 48 * scale;
  const rollW = lerp(120, 0, easeOut(reveal)) * scale;
  const deep = `color-mix(in srgb, ${paper} 58%, ${c.bg})`;
  return (
    <div style={{position: 'relative', width}}>
      {/* soft shadow under the paper (theme shadow; none in flat skins) */}
      <div style={{position: 'absolute', left: 8, right: 8, top: 14, bottom: 14, boxShadow: theme.shadow, opacity: reveal}} />
      <div style={{position: 'relative', clipPath: `inset(-20px ${(1 - reveal) * 100}% -20px -20px)`}}>
        <div style={{
          position: 'relative', boxSizing: 'border-box', padding: `${pad + (torn ? 8 : 0)}px ${pad * 1.2}px ${pad + (torn ? 12 : 0)}px`,
          background: dark ? paper : `linear-gradient(180deg, ${paper} 0%, ${shade} 100%)`, color: ink,
          clipPath: tornPath(seed, torn), borderRadius: torn ? 0 : theme.radius.small,
          border: dark && !torn ? `${theme.hairline}px solid ${c.line}` : 'none',
          boxShadow: dark ? `inset 0 0 0 ${theme.hairline}px ${c.line}` : 'none',
        }}>
          <Grain seed={seed} opacity={dark ? 0.1 : 0.16} />
          {item.source && (
            <div style={{position: 'relative', marginBottom: 22 * scale}}>
              <div style={font(theme, 'display', {fontSize: 30 * scale, lineHeight: 1.1, textAlign: dark ? 'left' : 'center', opacity: 0.88, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{item.source}</div>
              {!dark && <div style={{height: Math.max(1, theme.hairline), background: ink, opacity: 0.3, marginTop: 16 * scale}} />}
            </div>
          )}
          <div style={font(theme, 'display', {
            position: 'relative', fontSize: hs, lineHeight: 1.06,
            display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          })}>{head}</div>
          {item.deck && (
            <div style={font(theme, 'body', {
              position: 'relative', fontSize: 30 * scale, lineHeight: 1.3, marginTop: 16 * scale, opacity: 0.74,
              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
            })}>{item.deck}</div>
          )}
          {item.byline && (
            <div style={font(theme, 'label', {position: 'relative', fontSize: 16 * scale, marginTop: 20 * scale, opacity: 0.55, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{item.byline}</div>
          )}
        </div>
      </div>
      {/* the paper roll riding the unrolling edge */}
      {reveal < 0.995 && rollW > 0.5 && (
        <div style={{
          position: 'absolute', top: -6 * scale, bottom: -6 * scale, left: `${reveal * 100}%`, width: rollW,
          background: `linear-gradient(90deg, ${deep} 0%, ${shade} 18%, ${paper} 42%, ${paper} 55%, ${shade} 80%, ${deep} 100%)`,
          boxShadow: theme.shadow, opacity: clamp01(reveal * 8),
        }} />
      )}
    </div>
  );
}

const PILE = [
  {x: -300, y: -215, rot: -4.2, from: [-1500, -300]},
  {x: 250, y: -120, rot: 3.1, from: [1500, -160]},
  {x: -250, y: 105, rot: -2.4, from: [-400, 1000]},
  {x: 190, y: 185, rot: 3.6, from: [1500, 460]},
  {x: -20, y: -15, rot: -1, from: [-200, -1100]},
];

export default function HeadlineClipping({theme: th = 'studio', clippings = [], mode = 'unfurl', dim = 0.45, edge = 'torn', children = null}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5.5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const pile = mode === 'pile';
  const list = (clippings || []).filter((x) => x && (x.headline || x.source)).slice(0, pile ? 5 : 2);
  const torn = edge !== 'clean';

  const bgIn = ramp(t, 0, ts(0.5), easeInOut);
  const outDur = Math.min(0.5, dur * 0.18);
  const out = ramp(t, dur - outDur, outDur, easeIn);
  const push = t / Math.max(dur, 0.1);

  const backdrop = children != null ? (
    <AbsoluteFill style={{filter: `blur(${bgIn * 9}px) brightness(${1 - bgIn * dim})`, transform: `scale(${1.02 + push * 0.04})`}}>
      <Media src={children} />
    </AbsoluteFill>
  ) : <SceneBackground theme={theme} dim={bgIn * dim * 0.4} />;

  // Vignette that keeps the eye on the centre band.
  const vignette = <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 62% at 46% 46%, transparent 45%, color-mix(in srgb, ${c.bg} ${Math.round(bgIn * 55)}%, transparent) 100%)`}} />;

  let cards;
  if (pile) {
    const gap = ts(Math.min(0.6, 3 / Math.max(1, list.length)));
    cards = list.map((item, i) => {
      const L = PILE[i % PILE.length];
      const at = ts(0.25) + i * gap;
      const s = springAt(t, at, {damping: 16, stiffness: 190, fps});
      const k = clamp01(s);
      const x = lerp(L.from[0], L.x, s);
      const y = lerp(L.from[1], L.y, s);
      const rot = L.rot + (1 - k) * (L.from[0] < 0 ? -16 : 16);
      // later cards darken the ones under them a little
      const covered = list.slice(i + 1).reduce((a, _, j) => a + ramp(t, ts(0.25) + (i + 1 + j) * gap, ts(0.2)), 0);
      return (
        <div key={i} style={{
          position: 'absolute', left: 860 + x, top: 470 + y, opacity: t < at ? 0 : 1,
          transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${1 + (1 - k) * 0.12})`,
          filter: covered > 0 ? `brightness(${1 - Math.min(0.3, covered * 0.1)})` : 'none',
        }}>
          <Clipping theme={theme} item={item} width={1000} seed={11 + i * 7} torn={torn} scale={0.9} />
        </div>
      );
    });
  } else {
    const two = list.length > 1;
    const slots = two
      ? [{left: 470, top: 96, w: 1320, rot: -1.5}, {left: 130, top: 560, w: 1120, rot: 1.3}]
      : [{left: 220, top: 300, w: 1480, rot: -1.2}];
    cards = list.map((item, i) => {
      const S = slots[i];
      const at = ts(0.3 + i * 0.5);
      const p = ramp(t, at, ts(0.75), easeOut);
      const settle = springAt(t, at, {damping: 12, stiffness: 120, fps});
      const rot = lerp(S.rot - 12, S.rot, settle);
      return (
        <div key={i} style={{
          position: 'absolute', left: S.left, top: S.top, opacity: ramp(t, at, ts(0.12)),
          transform: `perspective(1800px) rotateY(${(1 - p) * -40}deg) rotate(${rot}deg) skewX(${(1 - p) * -10}deg) scale(${lerp(0.8, 1, p)})`,
          transformOrigin: 'left center',
        }}>
          <Clipping theme={theme} item={item} width={S.w} seed={5 + i * 13} reveal={p} torn={torn} />
        </div>
      );
    });
  }

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      {backdrop}
      {vignette}
      <AbsoluteFill style={{
        opacity: 1 - out,
        transform: pile ? `translateY(${-out * 240 * u}px) scale(${1 + push * 0.03 + out * 0.04})` : `translateY(${out * 24 * u}px) scale(${1 + push * 0.025})`,
      }}>
        <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
          {cards}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <HeadlineClipping
      theme={theme}
      mode="unfurl"
      clippings={[
        {source: 'The Weekly Signal', headline: 'Small teams now let agents run the back office', deck: 'Most founders say reporting was the first job they automated.', byline: 'By Staff Writer · 4 min read'},
        {tone: 'dark', headline: 'Automation hires up 64% this year, survey finds', deck: 'Ops roles shift from doing the work to checking it.'},
      ]}
    >
      <PlaceholderScreen variant="dashboard" />
    </HeadlineClipping>
  );
}
