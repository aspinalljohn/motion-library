import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeOut, easeOutExpo, easeIn, lerp, clamp01, useTimeScale} from '../../core/motion.js';
import {resolveTheme, SceneBackground, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'browser-search-bar',
  name: 'Browser Search Bar',
  category: 'Cards & proof',
  kind: 'scene',
  purpose: 'Shows a search query typing into a clean omnibox, a subtle Enter button pulse, and a result preview card unfolding beneath with highlighted match keywords.',
  whenToUse: 'When demonstrating how a user searches for a product, doc, or workflow ("when someone searches for X, here is what comes up").',
  avoid: 'Long multi-sentence queries or dense result lists. Keep it to one crisp query and one high-signal result card.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'query', type: 'string', default: "'automated weekly report workflow'", description: 'Search query typed character by character.'},
    {name: 'placeholder', type: 'string', default: "'Search workflows or docs...'", description: 'Muted placeholder before typing starts.'},
    {name: 'resultTitle', type: 'string', default: "'Automated Weekly Report Workflow'", description: 'Headline of the unfolded result card.'},
    {name: 'resultUrl', type: 'string', default: "'docs.workspace.io/workflows/weekly-report'", description: 'Compact URL breadcrumb above the result title.'},
    {name: 'resultSnippet', type: 'string', default: "'Runs every Monday at 7:00 AM...'", description: 'Short 1–2 line description inside the result card.'},
    {name: 'highlights', type: 'string[]', default: "['weekly report', 'automated']", description: 'Case-insensitive substrings highlighted inside the result snippet.'},
    {name: 'badge', type: 'string', default: "'Top match'", description: 'Small status pill beside the URL breadcrumb.'},
    {name: 'metaLine', type: 'string', default: "'Updated 2h ago · 4 steps · Verified'", description: 'Compact footer metadata line.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-screen-demo', t: '0:00', seconds: 0, note: 'Modern browser omnibox with character-by-character query typing, subtle search button pulse, and an unfolding result preview card with highlighted keywords.'},
  ],
};

function SearchIcon({size = 30, color}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      <circle cx="11" cy="11" r="7" fill="none" stroke={color} strokeWidth="2.4" />
      <path d="M16.5 16.5 L21 21" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function ReturnIcon({size = 22, color}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      <path d="M19 7v5a2 2 0 0 1-2 2H6" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 10l-4 4 4 4" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HighlightedText({text, highlights = [], highlightBg, highlightFg, radius}) {
  const terms = (highlights || []).filter(Boolean);
  if (!terms.length) return text;
  const escaped = terms.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = String(text).split(re);
  return parts.map((part, i) => {
    const match = terms.some((term) => term.toLowerCase() === part.toLowerCase());
    if (!match) return <React.Fragment key={i}>{part}</React.Fragment>;
    return (
      <span key={i} style={{
        backgroundColor: highlightBg,
        color: highlightFg,
        padding: '2px 8px',
        borderRadius: radius,
        fontWeight: 700,
      }}>
        {part}
      </span>
    );
  });
}

export default function BrowserSearchBar({
  theme: th = 'studio',
  query = 'automated weekly report workflow',
  placeholder = 'Search workflows or docs...',
  resultTitle = 'Automated Weekly Report Workflow',
  resultUrl = 'docs.workspace.io/workflows/weekly-report',
  resultSnippet = 'Runs every Monday at 7:00 AM, pulls metrics from three sources, and delivers an automated weekly report to your team.',
  highlights = ['automated', 'weekly report'],
  badge = 'Top match',
  metaLine = 'Updated 2h ago · 4 steps · Verified',
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(5);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';
  const tints = c.tints && c.tints.length ? c.tints : [c.accent2];

  // Timeline (designDur = 5s).
  const barIn = springAt(t, ts(0.08), {damping: 19, stiffness: 135, fps});
  const typeStart = ts(0.35);
  const typeEnd = ts(2.05);
  const typedCount = Math.round(query.length * ramp(t, typeStart, typeEnd - typeStart, (x) => clamp01(x)));
  const doneTyping = t >= typeEnd;

  const pulseStart = typeEnd + ts(0.06);
  const pulseP = ramp(t, pulseStart, ts(0.52), easeOut);
  const btnPress = t >= pulseStart && t <= pulseStart + ts(0.24)
    ? Math.sin(clamp01((t - pulseStart) / ts(0.24)) * Math.PI)
    : 0;

  const cardReveal = springAt(t, pulseStart + ts(0.18), {damping: 18, stiffness: 130, fps});
  const cardClip = ramp(t, pulseStart + ts(0.16), ts(0.52), easeOutExpo);
  const out = ramp(t, dur - 0.42, 0.42, easeIn);

  const caretOn = !doneTyping || Math.floor(t * 2.4) % 2 === 0;
  const barW = 1320;
  const barX = (1920 - barW) / 2;
  const barY = 210;

  // Lift omnibox gently when result card unfolds to keep composition vertically centered.
  const liftY = lerp(110, 0, cardClip);

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${out * 18 * u}px)`}}>
        <div style={{
          position: 'absolute',
          left: (W - 1920 * u) / 2,
          top: (H - 1080 * u) / 2,
          width: 1920,
          height: 1080,
          transform: `scale(${u})`,
          transformOrigin: '0 0',
        }}>
          <div style={{
            position: 'absolute',
            left: barX,
            top: barY + liftY,
            width: barW,
          }}>
            {/* Omnibox */}
            <div style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              padding: '22px 26px 22px 32px',
              borderRadius: theme.radius.card,
              backgroundColor: c.surface,
              border: `${flat ? 1.5 : 2}px solid ${doneTyping ? c.accent : c.line}`,
              boxShadow: theme.shadow,
              opacity: clamp01(barIn * 1.8),
              transform: `translateY(${(1 - clamp01(barIn)) * 34}px) scale(${lerp(0.96, 1, clamp01(barIn))})`,
            }}>
              <SearchIcon size={34} color={doneTyping ? c.accent : c.textMuted} />

              <div style={font(theme, 'body', {
                flex: 1,
                fontSize: 40,
                fontWeight: 600,
                color: typedCount > 0 ? c.text : c.textDim,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                lineHeight: 1.25,
              })}>
                {typedCount === 0 ? (
                  <>
                    <span style={{display: 'inline-block', width: 3, height: 40, backgroundColor: c.accent, verticalAlign: 'text-bottom', marginRight: 6, opacity: caretOn ? 1 : 0}} />
                    {placeholder}
                  </>
                ) : (
                  <>
                    {query.slice(0, typedCount)}
                    <span style={{display: 'inline-block', width: 3, height: 40, backgroundColor: c.accent, verticalAlign: 'text-bottom', marginLeft: 4, opacity: caretOn ? 1 : 0}} />
                  </>
                )}
              </div>

              {/* Search / Enter button */}
              <div style={{position: 'relative', flex: 'none'}}>
                {pulseP > 0 && pulseP < 1 && (
                  <div style={{
                    position: 'absolute',
                    inset: -4,
                    borderRadius: theme.radius.pill,
                    border: `2.5px solid ${c.accent}`,
                    transform: `scale(${1 + pulseP * 0.28})`,
                    opacity: 1 - pulseP,
                  }} />
                )}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '14px 26px',
                  borderRadius: theme.radius.pill,
                  backgroundColor: doneTyping ? c.accent : c.surface2,
                  color: doneTyping ? c.onAccent : c.textMuted,
                  border: `${theme.hairline}px solid ${doneTyping ? c.accent : c.line}`,
                  transform: `scale(${1 - btnPress * 0.08})`,
                  ...font(theme, 'label', {fontSize: 22, whiteSpace: 'nowrap'}),
                }}>
                  <span>Search</span>
                  <ReturnIcon size={20} color={doneTyping ? c.onAccent : c.textMuted} />
                </div>
              </div>
            </div>

            {/* Unfolding result preview card */}
            {cardClip > 0.005 && (
              <div style={{
                marginTop: 26,
                clipPath: `inset(0 0 ${((1 - cardClip) * 100).toFixed(2)}% 0)`,
                opacity: clamp01(cardReveal * 1.4),
                transform: `translateY(${(1 - clamp01(cardReveal)) * -18}px)`,
              }}>
                <div style={{
                  borderRadius: theme.radius.card,
                  backgroundColor: c.surface,
                  border: `${theme.hairline * 1.5}px solid ${c.line}`,
                  boxShadow: theme.shadow,
                  padding: '38px 44px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                }}>
                  {/* Breadcrumb + Top match badge */}
                  <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
                    {badge && (
                      <div style={{
                        padding: '6px 16px',
                        borderRadius: theme.radius.pill,
                        backgroundColor: c.accent,
                        color: c.onAccent,
                        ...font(theme, 'label', {fontSize: 18, whiteSpace: 'nowrap'}),
                      }}>
                        {badge}
                      </div>
                    )}
                    <div style={font(theme, 'body', {
                      fontSize: 24,
                      color: c.textMuted,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    })}>
                      {resultUrl}
                    </div>
                  </div>

                  {/* Result headline */}
                  <div style={font(theme, 'display', {
                    fontSize: 52,
                    lineHeight: 1.12,
                    color: c.text,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  })}>
                    {resultTitle}
                  </div>

                  {/* Snippet with highlighted match keywords */}
                  <div style={font(theme, 'body', {
                    fontSize: 32,
                    lineHeight: 1.48,
                    color: c.textMuted,
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  })}>
                    <HighlightedText
                      text={resultSnippet}
                      highlights={highlights}
                      highlightBg={flat ? c.accent : tints[0]}
                      highlightFg={flat ? c.onAccent : c.bg}
                      radius={theme.radius.small > 0 ? Math.min(8, theme.radius.small) : 2}
                    />
                  </div>

                  {/* Subtle metadata footer */}
                  {metaLine && (
                    <div style={{
                      marginTop: 8,
                      paddingTop: 18,
                      borderTop: `${theme.hairline}px solid ${c.line}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      ...font(theme, 'label', {fontSize: 18, color: c.textDim}),
                    }}>
                      <span>{metaLine}</span>
                      <span style={{color: c.accent}}>Open result →</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <BrowserSearchBar
      theme={theme}
      query="automated weekly report workflow"
      resultTitle="Automated Weekly Report Workflow"
      resultUrl="docs.workspace.io/workflows/weekly-report"
      resultSnippet="Runs every Monday at 7:00 AM, pulls metrics from three sources, and delivers an automated weekly report to your team."
      highlights={['automated', 'weekly report']}
      badge="Top match"
      metaLine="Updated 2h ago · 4 steps · Verified"
    />
  );
}
