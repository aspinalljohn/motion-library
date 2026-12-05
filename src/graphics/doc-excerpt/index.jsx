import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeOut, easeOutExpo, easeInOut, easeIn, clamp01, lerp, prng, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';

export const meta = {
  slug: 'doc-excerpt',
  name: 'Doc Excerpt',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Shows a dense document page landing on a desk, then lifts one passage out of it into a large readable strip with the key phrase marked. The viewer sees it comes from a real document and can still read the one sentence that matters.',
  whenToUse: 'When you quote a report, filing, contract, policy or changelog ("buried on page 14 it says..."). Put the sentence you read out in excerpt and the words you stress in highlight. Use page to show a screenshot of the real document behind the strip.',
  avoid: 'Excerpts longer than about five lines at 1080p (they clamp), or several highlights: one sentence, one phrase. For a headline use headline-clipping; for marking text that is already readable use highlighter-sweep.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'excerpt', type: 'string', default: "''", description: 'The passage lifted out of the page. Clamps to 5 lines and scales down when long.'},
    {name: 'highlight', type: 'string', default: "''", description: 'Phrase inside excerpt (case-insensitive) that gets the marker sweep after the strip lands.'},
    {name: 'source', type: 'string', default: "''", description: 'Small chip above the strip naming the document and page (1 to 4 words).'},
    {name: 'title', type: 'string', default: "''", description: 'Title printed at the top of the faux page.'},
    {name: 'page', type: 'ReactNode | src', default: 'none', description: 'Optional screenshot of the real page. Replaces the faux page content (portrait, roughly 3:4).'},
    {name: 'focus', type: 'number', default: '0.46', description: 'Vertical position (0..1 of the page height) of the passage the strip lifts out of; the camera drifts toward it.'},
    {name: 'whip', type: "'left' | 'right' | 'none'", default: "'left'", description: 'How the strip leaves: a motion-blurred whip to one side, or a plain fade.'},
  ],
  sources: [
    {creator: 'How Money Works', videoId: 'FhVbxweMaWM', t: '1:22', seconds: 82, note: 'Overhead filing on a desk; one passage lifts out as a wide white strip with large serif text and a yellow marker, the page dims behind it, then the strip blurs and whips away and the page comes back sharp.'},
    {creator: 'Wendover Productions', videoId: '2hx9r7JE6mg', t: '1:50', seconds: 110, note: 'White page slides in at a skew onto a grey-blue grid desk with a vignette and settles with a soft shadow; the camera drifts closer to one paragraph.'},
  ],
};

// Split text around one phrase (case-insensitive).
function split(text, phrase) {
  const i = phrase ? text.toLowerCase().indexOf(phrase.toLowerCase()) : -1;
  if (i < 0) return [text, '', ''];
  return [text.slice(0, i), text.slice(i, i + phrase.length), text.slice(i + phrase.length)];
}

// Grey text lines standing in for dense print.
function Lines({x, y, w, n, seed, ink, mark = null, markP = 0, markColor}) {
  const r = prng(seed);
  return Array.from({length: n}, (_, i) => {
    const lw = i === n - 1 ? 0.35 + r() * 0.35 : 0.9 + r() * 0.1;
    const marked = mark && i >= mark[0] && i <= mark[1];
    const k = marked ? clamp01(markP * (mark[1] - mark[0] + 1) - (i - mark[0])) : 0;
    return (
      <React.Fragment key={i}>
        {marked && <div style={{position: 'absolute', left: x - 4, top: y + i * 22 - 5, width: (w * lw + 8) * k, height: 20, background: markColor}} />}
        <div style={{position: 'absolute', left: x, top: y + i * 22, width: w * lw, height: 10, borderRadius: 2, background: ink, opacity: marked ? 0.55 : 0.26}} />
      </React.Fragment>
    );
  });
}

const PAGE_W = 900;
const PAGE_H = 1240;

function FauxPage({theme, title, source, markP}) {
  const c = theme.colors;
  const ink = c.bg;
  const mark = `color-mix(in srgb, ${c.accent} 55%, transparent)`;
  const x = 84;
  const w = PAGE_W - 168;
  const r = prng(31);
  return (
    <>
      <div style={font(theme, 'label', {position: 'absolute', left: x, top: 58, fontSize: 15, color: ink, opacity: 0.5, width: w, display: 'flex', justifyContent: 'space-between'})}>
        <span style={{whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: w * 0.8}}>{source}</span><span>14</span>
      </div>
      <div style={font(theme, 'display', {position: 'absolute', left: x, top: 96, width: w, fontSize: 40, lineHeight: 1.1, color: ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{title}</div>
      <div style={{position: 'absolute', left: x, top: 160, width: w, height: 2, background: ink, opacity: 0.25}} />
      <Lines x={x} y={196} w={w} n={6} seed={3} ink={ink} />
      {/* small table */}
      {Array.from({length: 5}, (_, row) => (
        <React.Fragment key={row}>
          <div style={{position: 'absolute', left: x, top: 350 + row * 30, width: w, height: 1, background: ink, opacity: row === 0 ? 0.4 : 0.14}} />
          {[0, 1, 2, 3].map((col) => (
            <div key={col} style={{position: 'absolute', left: x + col * (w / 4) + 6, top: 360 + row * 30, width: (w / 4) * (col === 0 ? 0.7 : 0.35 + r() * 0.25), height: 9, borderRadius: 2, background: ink, opacity: row === 0 ? 0.45 : 0.22}} />
          ))}
        </React.Fragment>
      ))}
      <Lines x={x} y={500} w={w} n={9} seed={7} ink={ink} mark={[2, 5]} markP={markP} markColor={mark} />
      <Lines x={x} y={730} w={w} n={8} seed={11} ink={ink} />
      <Lines x={x} y={930} w={w} n={9} seed={19} ink={ink} />
    </>
  );
}

export default function DocExcerpt({
  theme: th = 'studio', excerpt = '', highlight = '', source = '', title = '', page = null, focus = 0.46, whip = 'left',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const ts = useTimeScale(6);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);

  // Timeline.
  const pageIn = ramp(t, ts(0.05), ts(0.8), easeOutExpo);
  const markP = ramp(t, ts(0.75), ts(0.45), easeInOut);
  const liftAt = ts(1.3);
  const lift = ramp(t, liftAt, ts(0.6), easeOutExpo);
  const sweep = ramp(t, liftAt + ts(0.85), ts(0.9), easeInOut);
  const whipAt = Math.max(liftAt + ts(1.4), dur - 0.95);
  const gone = whip === 'none' ? ramp(t, whipAt, 0.3, easeIn) : ramp(t, whipAt, 0.28, easeIn);
  const refocus = ramp(t, whipAt + 0.12, 0.35, easeOut);
  const fade = ramp(t, dur - 0.3, 0.3, easeIn);
  const focusOn = clamp01(lift - refocus);

  // Page placement: settles centred, camera drifts toward the passage.
  const pageLeft = (1920 - PAGE_W) / 2;
  const pageTop = 40;
  const fy = pageTop + (page != null ? focus * PAGE_H : 590);
  const stripY = 560;
  const dolly = 1 + 0.07 * easeInOut(clamp01(t / Math.max(0.1, liftAt + 0.3))) + 0.04 * (t / Math.max(dur, 0.1));

  // Strip: starts at the passage's spot on the page, lands centred.
  const stripW = 1600;
  const startScale = 0.48;
  const sx = lerp(0, 0, lift);
  const sy = lerp(fy - stripY, 0, lift);
  const ss = lerp(startScale, 1, lift);
  const dir = whip === 'right' ? 1 : -1;
  const whipX = whip === 'none' ? 0 : dir * gone * 2300;
  const blurX = whip === 'none' ? 0 : gone * 70;

  const len = excerpt.length;
  const fs = len > 300 ? 42 : len > 220 ? 48 : 54;
  const [pre, hit, post] = split(excerpt, highlight);
  const markColor = `color-mix(in srgb, ${c.accent} 48%, transparent)`;
  const filterId = 'dx-whip';

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden', opacity: 1 - fade}}>
      <SceneBackground theme={theme} />
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <filter id={filterId} x="-60%" y="-10%" width="220%" height="120%">
          <feGaussianBlur stdDeviation={`${blurX.toFixed(2)} 0`} />
        </filter>
      </svg>
      <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
        {/* Desk + page under a gentle camera */}
        <div style={{
          position: 'absolute', inset: 0, transformOrigin: `960px ${fy}px`,
          transform: `perspective(2400px) rotateX(${8 * (1 - focusOn * 0.5)}deg) scale(${dolly})`,
          filter: focusOn > 0.01 ? `blur(${focusOn * 6}px) brightness(${1 - focusOn * 0.5})` : 'none',
        }}>
          {/* cutting-mat grid */}
          <div style={{
            position: 'absolute', left: -300, top: -300, width: 2520, height: 1680, opacity: 0.9,
            backgroundImage: `linear-gradient(${c.line} ${theme.hairline}px, transparent ${theme.hairline}px), linear-gradient(90deg, ${c.line} ${theme.hairline}px, transparent ${theme.hairline}px)`,
            backgroundSize: '60px 60px',
            maskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 30%, transparent 85%)',
            WebkitMaskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 30%, transparent 85%)',
          }} />
          {/* sheet underneath, for a stack */}
          <div style={{
            position: 'absolute', left: pageLeft, top: pageTop, width: PAGE_W, height: PAGE_H,
            opacity: clamp01(pageIn * 3),
            transform: `translate(${(1 - pageIn) * 520 + 26}px, ${(1 - pageIn) * 700 + 18}px) rotate(${lerp(10, 2.4, pageIn)}deg)`,
            background: `color-mix(in srgb, ${c.text} 86%, ${c.bg})`, boxShadow: theme.shadow, borderRadius: Math.min(theme.radius.small, 4),
          }} />
          {/* page */}
          <div style={{
            position: 'absolute', left: pageLeft, top: pageTop, width: PAGE_W, height: PAGE_H,
            opacity: clamp01(pageIn * 3),
            transform: `translate(${(1 - pageIn) * 620}px, ${(1 - pageIn) * 760}px) rotate(${lerp(16, -1.6, pageIn)}deg)`,
            background: c.text, boxShadow: theme.shadow, borderRadius: Math.min(theme.radius.small, 4), overflow: 'hidden',
          }}>
            {page != null ? <Media src={page} fit="cover" position="top" /> : <FauxPage theme={theme} title={title} source={source} markP={markP} />}
          </div>
        </div>

        {/* Lifted strip */}
        {lift > 0 && gone < 1 && (
          <div style={{
            position: 'absolute', left: 960, top: stripY, width: stripW,
            opacity: clamp01(lift * 4) * (whip === 'none' ? 1 - gone : 1),
            transform: `translate(-50%,-50%) translate(${sx + whipX}px, ${sy}px) scale(${ss})`,
            filter: blurX > 0.3 ? `url(#${filterId})` : lift < 0.98 ? `blur(${(1 - lift) * 10}px)` : 'none',
          }}>
            {source && (
              <div style={{display: 'flex', marginBottom: 18}}>
                <div style={font(theme, 'label', {
                  fontSize: 20, color: c.onAccent, background: c.accent, padding: '9px 18px', borderRadius: theme.radius.pill,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 900,
                })}>{source}</div>
              </div>
            )}
            <div style={{
              boxSizing: 'border-box', padding: '46px 62px', background: c.text, color: c.bg,
              borderRadius: theme.radius.small, boxShadow: theme.shadow,
            }}>
              <div style={font(theme, 'body', {
                fontSize: fs, lineHeight: 1.42,
                display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              })}>
                <span style={{opacity: 0.72}}>{pre}</span>
                {hit && (
                  <span style={{
                    backgroundImage: `linear-gradient(${markColor}, ${markColor})`, backgroundRepeat: 'no-repeat',
                    backgroundSize: `${sweep * 100}% 86%`, backgroundPosition: '0 65%',
                    WebkitTextStroke: `${(sweep * 0.035).toFixed(3)}em ${c.bg}`,
                  }}>{hit}</span>
                )}
                <span style={{opacity: 0.72}}>{post}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <DocExcerpt
      theme={theme}
      title="Quarterly operations review"
      source="Ops review · page 14"
      excerpt="Across the quarter the support team handled 41% more tickets with the same headcount, and nearly all of the gain came from routing and first drafts written by the agent. Median response time fell from nine hours to forty minutes."
      highlight="nearly all of the gain came from routing and first drafts written by the agent"
    />
  );
}
