import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeIn, easeInOut, clamp01, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'end-screen',
  name: 'End Screen',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'The last 10-20 seconds of a video: one or two 16:9 video slots and a subscribe circle, each with a pointer tag, and a slow ray burst on the one you most want clicked. Tells the viewer exactly where to go next.',
  whenToUse: 'Under the outro line ("watch this one next", "if you want the full build, it is right here"). Place YouTube end-screen elements over the slots: video boxes sit on the 16:9 frames, the subscribe element on the circle.',
  avoid: 'Moving the slots after upload (the YouTube elements are fixed), real channel names or logos baked into the frame, or more than one ray burst.',
  durationInFrames: 300,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'headline', type: 'string', default: "''", description: 'Short line across the top.'},
    {name: 'strikeWord', type: 'string', default: "''", description: 'Word or phrase in the headline that gets struck through.'},
    {name: 'replaceWord', type: 'string', default: "''", description: 'Word written above the struck one.'},
    {name: 'videos', type: '1 | 2', default: '2', description: 'Number of video slots. 1 = one large slot with the subscribe circle on the right.'},
    {name: 'labels', type: 'string[]', default: "['Watch next', 'Best of']", description: 'Pointer tags over each video slot.'},
    {name: 'subscribeLabel', type: 'string', default: "'Subscribe'", description: 'Pointer tag for the subscribe circle. Empty hides the circle.'},
    {name: 'primary', type: "number | 'subscribe'", default: '0', description: 'Which target gets the ray burst and pulse (video index or subscribe).'},
    {name: 'thumbs', type: '(ReactNode | src)[]', default: '[]', description: 'Optional preview inside each video slot. YouTube covers the slot anyway, so empty is fine.'},
    {name: 'avatar', type: 'ReactNode | src', default: 'generic glyph', description: 'Optional picture inside the subscribe circle.'},
  ],
  sources: [
    {creator: 'Kurzgesagt', videoId: '_Jm620Z6wyo', t: '6:22', seconds: 382, note: 'Glow-slot end screen: dark starfield, centred headline with a struck word replaced, slots with ring halos and pointer tags; the active slot gets a rotating ray burst and sparkles.'},
    {creator: 'Fireship', videoId: '_uakNjlJ718', t: '5:06', seconds: 306, note: 'CTA slate: a tag curls in over the brand mark and a "link below" line rises from the bottom; the explicit call to action.'},
  ],
};

// Fixed geometry (1920x1080) so YouTube end-screen elements line up every time.
// Video slots are exact 16:9 boxes; the subscribe element is a circle. Nothing
// sits in the lower-right corner.
const LAYOUTS = {
  2: {
    slots: [{x: 150, y: 352, w: 704, h: 396}, {x: 1066, y: 352, w: 704, h: 396}],
    sub: {cx: 960, cy: 894, d: 196},
  },
  1: {
    slots: [{x: 150, y: 300, w: 896, h: 504}],
    sub: {cx: 1430, cy: 560, d: 260},
  },
};

function Star({x, y, s, color}) {
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width: s, height: s, transform: 'translate(-50%,-50%)', background: color,
      clipPath: 'polygon(50% 0%, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0% 50%, 40% 40%)',
    }} />
  );
}

export default function EndScreen({
  theme: th = 'studio', headline = '', strikeWord = '', replaceWord = '', videos = 2, labels = ['Watch next', 'Best of'],
  subscribeLabel = 'Subscribe', primary = 0, thumbs = [], avatar = null,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const s = useTimeScale(6);
  const L = LAYOUTS[videos === 1 ? 1 : 2];
  const neon = theme.glow(c.accent) !== 'none';
  const plain = theme.shadow === 'none';
  const tints = c.tints || [c.text];
  const rayColor = plain ? c.textMuted : c.accent2;

  const bgIn = ramp(t, 0, s(0.4));
  const headIn = ramp(t, s(0.12), s(0.5));
  const exit = ramp(t, dur - 0.35, 0.35, easeIn);
  const actAt = s(1.0);
  const act = ramp(t, actAt, s(0.6), easeOut);

  const targets = [
    ...L.slots.map((r, i) => ({kind: 'video', i, cx: r.x + r.w / 2, cy: r.y + r.h / 2, ...r})),
    ...(subscribeLabel ? [{kind: 'sub', cx: L.sub.cx, cy: L.sub.cy, w: L.sub.d, h: L.sub.d}] : []),
  ];
  const showSub = targets.some((x) => x.kind === 'sub');
  const pIdx = primary === 'subscribe' ? targets.findIndex((x) => x.kind === 'sub') : Math.min(Number(primary) || 0, L.slots.length - 1);
  const P = targets[Math.max(0, pIdx)];

  // Starfield.
  const stars = React.useMemo(() => {
    const r = prng(77);
    return Array.from({length: 60}, () => ({x: r() * 1920, y: r() * 1080, s: 1.5 + r() * 2.5, ph: r() * 6.28, sp: 0.6 + r() * 1.4}));
  }, []);

  // Headline with an optional struck word.
  const parts = strikeWord && headline.includes(strikeWord) ? headline.split(strikeWord) : null;
  const strikeK = ramp(t, s(1.25), s(0.35), easeInOut);
  const replK = springAt(t, s(1.5), {damping: 12, stiffness: 190, fps});
  const hfs = Math.max(48, Math.min(84, 1500 / Math.max(1, headline.length * 0.56)));

  const tagStyle = (i) => font(theme, 'label', {
    background: tints[i % tints.length], color: c.bg, fontSize: 26, padding: '12px 22px', whiteSpace: 'nowrap',
    borderRadius: theme.radius.small, maxWidth: 520, overflow: 'hidden', textOverflow: 'ellipsis',
  });
  const Notch = ({i, dir = 'down'}) => (
    <div style={{
      width: 0, height: 0,
      ...(dir === 'down'
        ? {borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: `12px solid ${tints[i % tints.length]}`}
        : {borderTop: '12px solid transparent', borderBottom: '12px solid transparent', borderLeft: `12px solid ${tints[i % tints.length]}`}),
    }} />
  );

  // Rays + soft bloom behind the primary target.
  const rayR = Math.max(P.w, P.h) * (P.kind === 'sub' ? 1.45 : 0.74);
  const rot = t * 9;
  const sparkles = React.useMemo(() => {
    const r = prng(19);
    return Array.from({length: 16}, () => ({a: r() * Math.PI * 2, ph: r(), sp: 1.3 + r() * 0.9, sz: 10 + r() * 14}));
  }, []);

  return (
    <AbsoluteFill style={{opacity: bgIn * (1 - exit), overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      {stars.map((st, i) => (
        <div key={i} style={{position: 'absolute', left: st.x, top: st.y, width: st.s, height: st.s, borderRadius: '50%', background: c.text, opacity: 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * st.sp + st.ph))}} />
      ))}

      {/* Ray burst on the primary target. */}
      <div style={{
        position: 'absolute', left: P.cx - rayR, top: P.cy - rayR, width: rayR * 2, height: rayR * 2, opacity: act * (plain ? 0.2 : 0.42),
        background: `repeating-conic-gradient(from ${rot}deg, ${rayColor} 0deg 3.5deg, transparent 3.5deg 15deg)`,
        WebkitMaskImage: 'radial-gradient(closest-side, #000 25%, rgba(0,0,0,.5) 60%, transparent 100%)', maskImage: 'radial-gradient(closest-side, #000 25%, rgba(0,0,0,.5) 60%, transparent 100%)',
        transform: `scale(${0.6 + 0.4 * act})`,
      }} />
      {!plain && (
        <div style={{position: 'absolute', left: P.cx - rayR * 0.7, top: P.cy - rayR * 0.7, width: rayR * 1.4, height: rayR * 1.4, borderRadius: '50%', opacity: act * 0.35, background: `radial-gradient(closest-side, ${rayColor}, transparent)`}} />
      )}

      {/* Headline. */}
      {headline && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 128, display: 'flex', justifyContent: 'center', opacity: headIn, transform: `translateY(${(1 - headIn) * 16}px)`, filter: headIn < 1 ? `blur(${(1 - headIn) * 10}px)` : 'none'}}>
          <div style={font(theme, 'display', {fontSize: hfs, color: c.text, whiteSpace: 'nowrap', lineHeight: 1.1})}>
            {parts ? (
              <>
                {parts[0]}
                <span style={{position: 'relative', display: 'inline-block', color: strikeK > 0.5 ? c.textMuted : c.text}}>
                  {strikeWord}
                  <span style={{position: 'absolute', left: '-4%', top: '54%', height: 8, width: `${108 * strikeK}%`, background: c.accent, transform: 'rotate(-4deg)', transformOrigin: 'left center', borderRadius: theme.radius.pill > 10 ? 4 : 0, boxShadow: neon ? `0 0 14px ${c.accent}` : 'none'}} />
                  {replaceWord && (
                    <span style={font(theme, 'display', {
                      position: 'absolute', left: '50%', bottom: '90%', fontSize: hfs * 0.66, color: c.accent, whiteSpace: 'nowrap',
                      transform: `translateX(-50%) rotate(-5deg) scale(${Math.max(0, replK)})`, transformOrigin: '50% 100%', textShadow: theme.glow(c.accent),
                    })}>{replaceWord}</span>
                  )}
                </span>
                {parts.slice(1).join(strikeWord)}
              </>
            ) : headline}
          </div>
        </div>
      )}

      {/* Video slots. */}
      {L.slots.map((r, i) => {
        const k = springAt(t, s(0.3 + i * 0.12), {damping: 15, stiffness: 170, fps});
        const isP = targets[pIdx]?.kind === 'video' && pIdx === i;
        const lift = isP ? 1 + 0.035 * act : 1;
        const tagK = springAt(t, s(0.7 + i * 0.12), {damping: 13, stiffness: 200, fps});
        const pulse = isP && t > actAt ? ((t - actAt) % 1.8) / 1.8 : -1;
        return (
          <React.Fragment key={i}>
            {pulse >= 0 && (
              <div style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: theme.radius.card, border: `3px solid ${c.accent}`, opacity: (1 - pulse) * 0.7, transform: `scale(${1 + pulse * 0.12})`}} />
            )}
            <div style={{
              position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, transform: `scale(${(0.85 + 0.15 * k) * lift})`, opacity: clamp01(k * 1.5),
              borderRadius: theme.radius.card, overflow: 'hidden', background: c.bg2,
              boxShadow: `0 0 0 ${isP ? 4 : 2}px ${isP ? c.accent : c.line}, 0 0 0 ${isP ? 16 : 14}px ${c.bg}, 0 0 0 ${isP ? 18 : 16}px ${c.line}${plain ? '' : `, ${theme.shadow}`}${isP && neon ? `, 0 0 40px ${c.accent}` : ''}`,
            }}>
              {thumbs[i] ? <Media src={thumbs[i]} /> : (
                <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `linear-gradient(135deg, ${c.surface2}, ${c.bg2})`}}>
                  <div style={{width: 0, height: 0, marginLeft: 12, borderTop: '34px solid transparent', borderBottom: '34px solid transparent', borderLeft: `56px solid ${c.textDim}`}} />
                </AbsoluteFill>
              )}
            </div>
            {labels[i] && (
              <div style={{position: 'absolute', left: r.x, top: r.y - 30, transform: `translateY(-100%) scale(${Math.max(0, tagK)})`, transformOrigin: '30px 100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
                <div style={tagStyle(i)}>{labels[i]}</div>
                <div style={{marginLeft: 26}}><Notch i={i} /></div>
              </div>
            )}
          </React.Fragment>
        );
      })}

      {/* Subscribe circle. */}
      {showSub && (() => {
        const {cx, cy, d} = L.sub;
        const k = springAt(t, s(0.55), {damping: 12, stiffness: 190, fps});
        const isP = targets[pIdx]?.kind === 'sub';
        const lift = isP ? 1 + 0.05 * act : 1;
        const tagK = springAt(t, s(0.9), {damping: 13, stiffness: 200, fps});
        const pulse = isP && t > actAt ? ((t - actAt) % 1.8) / 1.8 : -1;
        const ti = L.slots.length;
        const side = videos === 1 ? 'top' : 'left';
        return (
          <>
            {[1.22, 1.44].map((m, i) => (
              <div key={i} style={{position: 'absolute', left: cx - (d * m) / 2, top: cy - (d * m) / 2, width: d * m, height: d * m, borderRadius: '50%', border: `${theme.hairline * 1.5}px solid ${c.line}`, opacity: clamp01(k) * (0.9 - i * 0.35)}} />
            ))}
            {pulse >= 0 && (
              <div style={{position: 'absolute', left: cx - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: '50%', border: `3px solid ${c.accent}`, opacity: (1 - pulse) * 0.8, transform: `scale(${1 + pulse * 0.4})`}} />
            )}
            <div style={{
              position: 'absolute', left: cx - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: '50%', overflow: 'hidden',
              transform: `scale(${Math.max(0, k) * lift})`, background: c.surface2,
              boxShadow: `0 0 0 ${isP ? 5 : 3}px ${isP ? c.accent : c.text}${isP && neon ? `, 0 0 40px ${c.accent}` : ''}`,
            }}>
              {avatar ? <Media src={avatar} /> : (
                <AbsoluteFill>
                  <div style={{position: 'absolute', left: '50%', top: '22%', width: '34%', height: '34%', transform: 'translateX(-50%)', borderRadius: '50%', background: c.textDim}} />
                  <div style={{position: 'absolute', left: '50%', top: '62%', width: '64%', height: '60%', transform: 'translateX(-50%)', borderRadius: '50% 50% 0 0', background: c.textDim}} />
                </AbsoluteFill>
              )}
            </div>
            {subscribeLabel && (
              side === 'left' ? (
                <div style={{position: 'absolute', left: cx - d * 0.72 - 30, top: cy, transform: `translate(-100%,-50%) scale(${Math.max(0, tagK)})`, transformOrigin: '100% 50%', display: 'flex', alignItems: 'center'}}>
                  <div style={tagStyle(ti)}>{subscribeLabel}</div>
                  <Notch i={ti} dir="right" />
                </div>
              ) : (
                <div style={{position: 'absolute', left: cx, top: cy - d * 0.72 - 26, transform: `translate(-50%,-100%) scale(${Math.max(0, tagK)})`, transformOrigin: '50% 100%', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                  <div style={tagStyle(ti)}>{subscribeLabel}</div>
                  <Notch i={ti} />
                </div>
              )
            )}
          </>
        );
      })()}

      {/* Sparkles around the primary target. */}
      {act > 0 && sparkles.map((sp, i) => {
        const age = ((t - actAt) * (1 / sp.sp) + sp.ph) % 1;
        const base = (P.kind === 'sub' ? P.w * 0.55 : Math.max(P.w, P.h) * 0.42);
        const dist = base + age * 150;
        const x = P.cx + Math.cos(sp.a) * dist * (P.kind === 'sub' ? 1 : 1.15);
        const y = P.cy + Math.sin(sp.a) * dist * (P.kind === 'sub' ? 1 : 0.62);
        return <div key={i} style={{opacity: act * Math.sin(age * Math.PI) * 0.9}}><Star x={x} y={y} s={sp.sz * (1 - age * 0.6)} color={plain ? c.textMuted : c.text} /></div>;
      })}
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <EndScreen
      theme={theme}
      headline="Build it by hand"
      strikeWord="by hand"
      replaceWord="with agents"
      labels={['Watch next', 'Full build']}
      subscribeLabel="Subscribe"
      thumbs={[<Thumb variant="dashboard" />, <Thumb variant="app" seed={9} />]}
    />
  );
}

// A full-size screen recording shrunk into a slot, as a stand-in video thumbnail.
function Thumb({variant, seed}) {
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: 'scale(0.3667)', transformOrigin: '0 0'}}>
        <PlaceholderScreen variant={variant} mode="dark" seed={seed} />
      </div>
    </AbsoluteFill>
  );
}
