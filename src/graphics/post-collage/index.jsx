import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOutExpo, easeInOut, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo, samplePosts} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'post-collage',
  name: 'Post Collage',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Shows demand at a glance: a scatter of tilted posts around one central object, drifting in depth, so the viewer feels "lots of people are asking for this".',
  whenToUse: 'When you say everyone is asking for something, a launch blew up, or the comments are full of the same request. Put the product or tool logo in hero.',
  avoid: 'Reading a single post out loud (use post-card), or fewer than 4 posts. Cards are partly off frame on purpose, so do not rely on any one card being fully readable.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'posts', type: '{name, handle, verified, text, avatarColor, featured}[]', default: 'samplePosts', description: 'Posts to scatter (6 to 8 used; fewer repeat to fill 6). featured: true gives one card an accent edge (e.g. the official reply).'},
    {name: 'hero', type: 'ReactNode | src', default: 'PlaceholderLogo', description: 'Central object the posts orbit: product logo, mascot, app icon.'},
    {name: 'seed', type: 'number', default: '4', description: 'Changes tilts and drift directions.'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'd9DXwtHdqgw', t: '0:14', seconds: 14, note: 'About 8 tilted reply cards scattered around a central mascot, cut off by the frame edges, drifting slowly; one dark official-reply card.'},
  ],
};

const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();

function Tick({theme, size}) {
  const c = theme.colors;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: 'none'}}>
      <path d="M12 1.6l2.5 1.8 3.1-.1 1 2.9 2.5 1.8-.9 3 .9 3-2.5 1.8-1 2.9-3.1-.1L12 22.4l-2.5-1.8-3.1.1-1-2.9-2.5-1.8.9-3-.9-3 2.5-1.8 1-2.9 3.1.1z" fill={c.accent} />
      <path d="M7.7 12.2l2.9 2.9 5.7-6" fill="none" stroke={c.onAccent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MiniCard({theme, post, width, u}) {
  const c = theme.colors;
  const av = 52 * u;
  return (
    <div style={{
      width, boxSizing: 'border-box', padding: `${24 * u}px ${28 * u}px ${28 * u}px`, borderRadius: theme.radius.card,
      background: post.featured ? c.surface2 : c.surface,
      border: post.featured ? `${Math.max(2, theme.hairline * 2)}px solid ${c.accent}` : `${theme.hairline}px solid ${c.line}`,
      boxShadow: theme.shadow,
    }}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14 * u}}>
        <div style={{
          width: av, height: av, flex: 'none', borderRadius: theme.radius.pill > 10 ? '50%' : theme.radius.pill,
          background: post.avatarColor || post.color || c.accent, display: 'flex', alignItems: 'center', justifyContent: 'center',
          ...font(theme, 'body', {fontSize: av * 0.38, fontWeight: 800, color: c.bg}),
        }}>{initials(post.name)}</div>
        <div style={{minWidth: 0, flex: 1}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 8 * u}}>
            <div style={font(theme, 'body', {fontSize: 24 * u, fontWeight: 700, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{post.name}</div>
            {post.verified && <Tick theme={theme} size={22 * u} />}
          </div>
          {post.handle && <div style={font(theme, 'body', {fontSize: 20 * u, fontWeight: 500, color: c.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{post.handle}</div>}
        </div>
      </div>
      <div style={font(theme, 'body', {
        fontSize: 26 * u, lineHeight: 1.36, color: c.text, marginTop: 16 * u,
        display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
      })}>{post.text}</div>
    </div>
  );
}

// Slots as fractions of the frame (card centre), plus depth 0 (far) .. 1 (near).
// Several sit across an edge on purpose. The lower-right corner stays clear.
const SLOTS = [
  {x: 0.17, y: 0.16, d: 0.55},
  {x: 0.53, y: 0.09, d: 0.25},
  {x: 0.86, y: 0.2, d: 0.85},
  {x: 0.12, y: 0.54, d: 0.95},
  {x: 0.85, y: 0.55, d: 0.4},
  {x: 0.22, y: 0.88, d: 0.6},
  {x: 0.55, y: 0.9, d: 0.75},
  {x: 0.72, y: 0.75, d: 0.2},
];

export default function PostCollage({theme: th = 'studio', posts = samplePosts, hero = null, seed = 4}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  const list = posts && posts.length ? posts : samplePosts;
  const n = Math.min(8, Math.max(6, list.length));
  const cards = Array.from({length: n}, (_, i) => list[i % list.length]);
  const r = prng(seed);
  const jit = SLOTS.map(() => ({rot: -6 + r() * 12, dx: (r() - 0.5) * 0.04, dy: (r() - 0.5) * 0.04, ang: r() * Math.PI * 2}));

  const out = ramp(t, dur - 0.45, 0.45, easeInOut);
  const heroPop = springAt(t, ts(0.05), {damping: 13, stiffness: 150, fps});
  const heroBob = Math.sin(t * 1.6) * 8 * u;
  const push = 1 + 0.03 * (t / Math.max(dur, 0.1));
  const heroSize = 300 * u;

  // Entrance order: far cards first, near cards land last (feels like depth).
  const order = SLOTS.slice(0, n).map((s, i) => ({i, d: s.d})).sort((a, b) => a.d - b.d).map((o) => o.i);

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `scale(${push + out * 0.03})`}}>
        {/* soft halo behind the hero */}
        <div style={{
          position: 'absolute', left: W / 2, top: H / 2, width: 760 * u, height: 760 * u, transform: 'translate(-50%,-50%)',
          borderRadius: '50%', background: `radial-gradient(circle, color-mix(in srgb, ${c.text} 9%, transparent) 0%, transparent 65%)`,
          opacity: Math.min(1, heroPop),
        }} />
        {cards.map((post, i) => {
          const s = SLOTS[i];
          const j = jit[i];
          const at = ts(0.15 + order.indexOf(i) * 0.08);
          const e = ramp(t, at, ts(0.7), easeOutExpo);
          const speed = (6 + 26 * s.d) * u; // px per second, nearer = faster
          const vx = Math.cos(j.ang) * speed + (s.x < 0.5 ? -1 : 1) * speed * 0.5;
          const vy = Math.sin(j.ang) * speed * 0.6;
          const cx = (s.x + j.dx) * W;
          const cy = (s.y + j.dy) * H;
          // fly out from the hero toward the slot
          const x = W / 2 + (cx - W / 2) * (0.62 + 0.38 * e) + vx * t;
          const y = H / 2 + (cy - H / 2) * (0.62 + 0.38 * e) + vy * t;
          const scale = (0.78 + 0.32 * s.d) * (0.9 + 0.1 * e);
          const blur = (1 - s.d) * 1.6 + (1 - e) * 6;
          return (
            <div key={i} style={{
              position: 'absolute', left: x, top: y, zIndex: Math.round(s.d * 10),
              transform: `translate(-50%,-50%) rotate(${j.rot}deg) scale(${scale})`,
              opacity: e * (0.7 + 0.3 * s.d), filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : 'none',
            }}>
              <MiniCard theme={theme} post={post} width={540 * u} u={u} />
            </div>
          );
        })}
        <div style={{
          position: 'absolute', left: W / 2, top: H / 2 + heroBob, width: heroSize, height: heroSize, zIndex: 20,
          transform: `translate(-50%,-50%) scale(${heroPop})`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {hero != null ? (
            <div style={{position: 'relative', width: '100%', height: '100%'}}><Media src={hero} fit="contain" /></div>
          ) : (
            <PlaceholderLogo index={2} size={heroSize} radius={theme.radius.card === 0 ? 0.04 : 0.26} />
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  const extra = [
    {name: 'Ari Novak', handle: '@arinovak', verified: false, text: 'Any update on the team plan? Our whole ops crew is waiting on this one.', avatarColor: '#ff5fa2'},
    {name: 'Product Team', handle: '@product', verified: true, featured: true, text: 'You asked, it shipped: agents now run on every plan, worldwide.', avatarColor: '#f5f5f5'},
  ];
  return <PostCollage theme={theme} posts={[extra[1], ...samplePosts, extra[0]]} />;
}
