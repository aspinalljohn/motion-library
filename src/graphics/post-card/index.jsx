import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeOutExpo, easeInOut, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderPhone, samplePosts} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'post-card',
  name: 'Post Card',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Puts a social post on screen as the source of a claim. The card floats in lit up, settles, and can sweep a marker under the one phrase that matters.',
  whenToUse: 'When you cite what someone posted: an announcement, a customer quote, a viral take. Set highlight to the words you read out loud; add companion when the post points at a product screen or poster.',
  avoid: 'Posts longer than about four lines (they clamp), real people without permission, or several posts at once (use post-collage).',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'post', type: '{name, handle, verified, text, avatarColor}', default: 'samplePosts[0]', description: 'The post. text clamps to 4 lines; @mentions are tinted. avatarColor fills the initials circle.'},
    {name: 'highlight', type: 'string', default: "''", description: 'Phrase inside post.text (case-insensitive) that gets an accent marker sweep after the card lands.'},
    {name: 'companion', type: 'ReactNode | src', default: 'none', description: 'Optional media shown as a tall card to the right (phone screen, poster, product shot).'},
  ],
  sources: [
    {creator: 'Riley Brown', videoId: 'zU0jqYKTgMs', t: '0:11', seconds: 11, note: 'Announcement post over a dark starfield, starts in a grey highlighted state and settles; tall poster card to its right; slow drift.'},
    {creator: 'Riley Brown', videoId: 'XQfbNtp67OE', t: '0:02', seconds: 2, note: 'Dark quote card with avatar, verified handle and two-line announcement over footage.'},
    {creator: 'Riley Brown', videoId: 'bkPkPmwCaU0', t: '28:34', seconds: 1714, note: 'Accent highlight sweeping behind the key line of a post.'},
  ],
};

const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();

const withMentions = (s, color, key) =>
  s.split(/(@\w+)/g).map((part, i) => (/^@\w+$/.test(part) ? <span key={`${key}${i}`} style={{color}}>{part}</span> : part));

function Tick({theme, size}) {
  const c = theme.colors;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: 'none'}}>
      <path d="M12 1.6l2.5 1.8 3.1-.1 1 2.9 2.5 1.8-.9 3 .9 3-2.5 1.8-1 2.9-3.1-.1L12 22.4l-2.5-1.8-3.1.1-1-2.9-2.5-1.8.9-3-.9-3 2.5-1.8 1-2.9 3.1.1z" fill={c.accent} />
      <path d="M7.7 12.2l2.9 2.9 5.7-6" fill="none" stroke={c.onAccent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The card itself. wash = 0..1 lightening (highlighted state), sweep = 0..1 marker progress.
function Card({theme, post, width, u, wash = 0, highlight = '', sweep = 0}) {
  const c = theme.colors;
  const text = post.text || '';
  const fs = 38 * u * (text.length > 170 ? 0.84 : text.length > 120 ? 0.92 : 1);
  const avatar = 76 * u;
  const avatarColor = post.avatarColor || post.color || c.accent;
  const idx = highlight ? text.toLowerCase().indexOf(highlight.toLowerCase()) : -1;
  const mark = `color-mix(in srgb, ${c.accent} 44%, transparent)`;
  const body = idx < 0 ? withMentions(text, c.accent2, 'a') : (
    <>
      {withMentions(text.slice(0, idx), c.accent2, 'b')}
      <span style={{
        backgroundImage: `linear-gradient(${mark}, ${mark})`, backgroundRepeat: 'no-repeat',
        backgroundSize: `${sweep * 100}% 80%`, backgroundPosition: '0 75%', color: c.text, fontWeight: 700,
      }}>{text.slice(idx, idx + highlight.length)}</span>
      {withMentions(text.slice(idx + highlight.length), c.accent2, 'c')}
    </>
  );
  return (
    <div style={{
      position: 'relative', width, overflow: 'hidden', boxSizing: 'border-box',
      padding: `${36 * u}px ${42 * u}px ${40 * u}px`, borderRadius: theme.radius.card,
      background: c.surface, border: `${theme.hairline}px solid ${c.line}`, boxShadow: theme.shadow,
    }}>
      <div style={{position: 'absolute', inset: 0, background: c.text, opacity: wash * 0.17}} />
      <div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 20 * u}}>
        <div style={{
          width: avatar, height: avatar, flex: 'none', borderRadius: theme.radius.pill > 10 ? '50%' : theme.radius.pill,
          background: avatarColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
          ...font(theme, 'body', {fontSize: avatar * 0.38, fontWeight: 800, color: c.bg, letterSpacing: '0.02em'}),
        }}>{initials(post.name)}</div>
        <div style={{minWidth: 0, flex: 1}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 10 * u}}>
            <div style={font(theme, 'body', {fontSize: 32 * u, fontWeight: 700, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{post.name}</div>
            {post.verified && <Tick theme={theme} size={30 * u} />}
          </div>
          {post.handle && <div style={font(theme, 'body', {fontSize: 26 * u, fontWeight: 500, color: c.textMuted, marginTop: 4 * u, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{post.handle}</div>}
        </div>
        <div style={{display: 'flex', gap: 6 * u, alignSelf: 'flex-start', marginTop: 12 * u}}>
          {[0, 1, 2].map((i) => <div key={i} style={{width: 7 * u, height: 7 * u, borderRadius: '50%', background: c.textDim}} />)}
        </div>
      </div>
      <div style={font(theme, 'body', {
        position: 'relative', fontSize: fs, lineHeight: 1.38, color: c.text, marginTop: 26 * u,
        display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden',
      })}>{body}</div>
    </div>
  );
}

// Sparse twinkling star dust over the themed ground.
function Stars({theme, t, count = 110, seed = 5}) {
  const {width: W, height: H} = useVideoConfig();
  const r = prng(seed);
  return (
    <AbsoluteFill>
      {Array.from({length: count}, (_, i) => {
        const x = r() * W, y = r() * H, s = 1 + r() * 2.2, base = 0.12 + r() * 0.45, ph = r() * 6.28;
        const o = base * (0.55 + 0.45 * Math.sin(t * (0.8 + r()) + ph));
        return <div key={i} style={{position: 'absolute', left: x, top: y - t * 3, width: s, height: s, borderRadius: '50%', background: theme.colors.text, opacity: o}} />;
      })}
    </AbsoluteFill>
  );
}

export default function PostCard({theme: th = 'studio', post = samplePosts[0], highlight = '', companion = null}) {
  const theme = resolveTheme(th);
  const t = useT();
  const dur = useDur();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const p = post || samplePosts[0];

  const cardIn = ramp(t, ts(0.05), ts(0.65), easeOutExpo);
  const wash = 1 - ramp(t, ts(0.55), ts(0.8), easeInOut);
  const compIn = ramp(t, ts(0.3), ts(0.7), easeOutExpo);
  const sweep = ramp(t, ts(1.35), ts(0.7), easeInOut);
  const out = ramp(t, dur - 0.45, 0.45, easeInOut);
  const drift = t / Math.max(dur, 0.1);

  const hasComp = companion != null;
  const cardW = (hasComp ? 900 : 1040) * u;
  const compW = 400 * u;
  const compH = 660 * u;
  const gap = 80 * u;
  const groupW = hasComp ? cardW + gap + compW : cardW;
  const left = (W - groupW) / 2;
  const cy = H * 0.47;

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <Stars theme={theme} t={t} />
      <AbsoluteFill style={{
        opacity: 1 - out,
        transform: `translateY(${-10 * drift * u - out * 16 * u}px) scale(${1 + 0.035 * drift - out * 0.02})`,
      }}>
        <div style={{
          position: 'absolute', left, top: cy, opacity: cardIn,
          transform: `translateY(calc(-50% + ${(1 - cardIn) * 46 * u}px)) scale(${0.96 + 0.04 * cardIn})`,
          filter: cardIn < 1 ? `blur(${(1 - cardIn) * 8}px)` : 'none', transformOrigin: 'center',
        }}>
          <Card theme={theme} post={p} width={cardW} u={u} wash={wash} highlight={highlight} sweep={sweep} />
        </div>
        {hasComp && (
          <div style={{
            position: 'absolute', left: left + cardW + gap, top: cy - compH / 2 - 8 * drift * u, width: compW, height: compH,
            opacity: compIn, transform: `translateX(${(1 - compIn) * 70 * u}px) scale(${0.96 + 0.04 * compIn})`,
            borderRadius: theme.radius.card, overflow: 'hidden', background: theme.colors.surface2,
            border: `${theme.hairline}px solid ${theme.colors.line}`, boxShadow: theme.shadow,
          }}>
            <Media src={companion} />
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <PostCard
      theme={theme}
      post={{
        name: samplePosts[1].name, handle: samplePosts[1].handle, verified: true, avatarColor: samplePosts[1].color,
        text: 'Is anyone else running their agents overnight now? Woke up to 14 merged PRs, a fixed billing bug and a changelog I never wrote. cc @mayabuilds',
      }}
      highlight="14 merged PRs"
      companion={<PlaceholderPhone mode="light" />}
    />
  );
}
