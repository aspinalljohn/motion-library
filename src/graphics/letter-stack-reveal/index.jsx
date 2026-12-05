import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeInOut, clamp01} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderLogo} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'letter-stack-reveal',
  name: 'Letter Stack Reveal',
  category: 'Logos & icons',
  kind: 'scene',
  purpose: 'Spells out an acronym or coined term. An icon scales in, the letters stack in top to bottom, then each letter grows into its full word, so the viewer reads the name and what it stands for in one beat.',
  whenToUse: 'The first time you say a coined term, acronym or framework name ("I call this the SOP loop..."). Time the word expansion to you saying each word.',
  avoid: 'Ordinary words that are not an acronym, more than 6 letters, or reusing it every time the term comes up. Once per video is enough.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'icon', type: 'ReactNode | src', default: '<PlaceholderLogo/>', description: 'Icon or logo on the left. Pass null to hide it.'},
    {name: 'words', type: 'string[]', default: "['Self','Operating','Pipeline']", description: 'Words in order. Their first letters form the acronym.'},
    {name: 'expand', type: 'boolean', default: 'true', description: 'Grow each letter into its full word. false = letters only.'},
    {name: 'letterGap', type: 'number', default: '0.18', description: 'Seconds between letters.'},
    {name: 'wordGap', type: 'number', default: '0.42', description: 'Seconds between word expansions (match your speech).'},
  ],
  sources: [{creator: 'Riley Brown', videoId: 'XQfbNtp67OE', t: '0:14', seconds: 14, note: 'Icon fades in small and scales up, acronym letters stack in one by one, then each letter expands into its word in white.'}],
};

export default function LetterStackReveal({
  theme: th = 'studio', icon, words = ['Self', 'Operating', 'Pipeline'], expand = true, letterGap = 0.18, wordGap = 0.42,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const list = (words.length ? words : ['A']).slice(0, 8).map((w) => String(w).trim() || '?');
  const n = list.length;
  const showIcon = icon !== null;
  // Compress the build so it always finishes ~0.6 s before the exit, however
  // short the Sequence or long the word list.
  const buildEnd = (showIcon ? 0.5 : 0.15) + n * letterGap + 0.3 + (expand ? (n - 1) * wordGap + 0.38 : 0);
  const k = Math.max(0.2, Math.min(1, (dur - 0.45 - 0.6) / buildEnd));
  const S = (x) => x * k;

  // Timeline (design seconds, compressed for short Sequences).
  const iconFade = ramp(t, 0, S(0.18));
  const iconGrow = springAt(t, S(0.2), {damping: 15, stiffness: 150, fps});
  const lettersAt = S(showIcon ? 0.5 : 0.15);
  const wordsAt = lettersAt + S(n * letterGap + 0.3);
  const exit = ramp(t, dur - 0.45, 0.45, easeInOut);

  // Type size: fit the stack vertically and the longest word horizontally.
  const iconSize = showIcon ? Math.min(300, 980 / Math.max(3, n)) * 1.35 : 0;
  const gap = showIcon ? iconSize * 0.32 : 0;
  const maxRowW = 1920 - 2 * 150 - iconSize - gap;
  const longest = expand ? Math.max(...list.map((w) => w.length)) : 1;
  const fs = Math.min(150, 760 / (n * 1.08), maxRowW / (longest * 0.6));
  const lineH = fs * 1.08;

  const iconNode = icon === undefined ? <PlaceholderLogo index={0} size="100%" radius={theme.radius.card === 0 ? 0.04 : 0.26} /> : icon;

  return (
    <AbsoluteFill style={{opacity: 1 - exit}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - exit * 0.04})`}}>
        <div style={{display: 'flex', alignItems: 'center', gap}}>
          {showIcon && (
            <div style={{
              position: 'relative', width: iconSize, height: iconSize, flexShrink: 0,
              opacity: iconFade, transform: `scale(${0.55 + 0.45 * iconGrow})`,
            }}>
              <Media src={iconNode} fit="contain" />
            </div>
          )}
          <div style={{display: 'flex', flexDirection: 'column', maxWidth: maxRowW}}>
            {list.map((w, i) => {
              const la = lettersAt + S(i * letterGap);
              const lIn = ramp(t, la, S(0.22), easeOut);
              const wa = wordsAt + S(i * wordGap);
              const wIn = expand ? ramp(t, wa, S(0.38), easeOut) : 0;
              return (
                <div key={i} style={{display: 'flex', alignItems: 'baseline', height: lineH, whiteSpace: 'nowrap', minWidth: 0}}>
                  <span style={font(theme, 'display', {
                    fontSize: fs, lineHeight: 1, color: c.accent, textShadow: theme.glow(c.accent), textTransform: 'uppercase',
                    opacity: lIn, display: 'inline-block',
                    transform: `translateY(${(1 - lIn) * -fs * 0.18}px)`,
                    filter: lIn < 1 ? `blur(${(1 - lIn) * 8}px)` : 'none',
                  })}>{w[0]}</span>
                  {expand && w.length > 1 && (
                    <span style={font(theme, 'display', {
                      fontSize: fs, lineHeight: 1, color: c.text, display: 'inline-block',
                      overflow: 'hidden', textOverflow: 'ellipsis',
                      opacity: clamp01(wIn * 1.4),
                      clipPath: `inset(-20% ${(1 - wIn) * 100}% -20% 0)`,
                      transform: `translateX(${(1 - wIn) * -fs * 0.25}px)`,
                      filter: wIn > 0 && wIn < 1 ? `blur(${(1 - wIn) * 6}px)` : 'none',
                    })}>{w.slice(1)}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return <LetterStackReveal theme={theme} words={['Self', 'Orchestrating', 'Pipeline']} />;
}
