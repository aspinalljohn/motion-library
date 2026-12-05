import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, ramp, easeOutExpo, lerp} from '../../core/motion.js';
import {resolveTheme, SceneBackground} from '../../themes/index.jsx';
import {Media} from '../../core/media.jsx';
import {PlaceholderScreen, PlaceholderFace} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'screen-sidebar',
  name: 'Screen + Face Sidebar',
  category: 'Layouts',
  kind: 'wrapper',
  purpose: 'The default demo layout: the screen recording fills the left of the frame and the presenter sits in a tall portrait panel on the right, both on a branded ground with matching top and bottom edges.',
  whenToUse: 'Any long screen walkthrough where your reactions matter: building in a tool, reading results, reviewing a canvas. Hold it for whole sections; turn on animateIn only for the first shot of a demo block.',
  avoid: 'Screens with tiny text that need the full width (use a full-frame screen or punch-in-pip instead), or very short beats where the layout change itself becomes noise.',
  durationInFrames: 150,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'screen', type: 'ReactNode | src', default: 'none', description: 'Screen recording for the left panel (cropped to fill).'},
    {name: 'face', type: 'ReactNode | src', default: 'none', description: 'Face cam for the right portrait panel (cropped to fill).'},
    {name: 'split', type: 'number', default: '0.7', description: 'Share of the frame width given to the screen side (0.55 to 0.8).'},
    {name: 'gap', type: 'number', default: '24', description: 'Pixels between the two panels.'},
    {name: 'margin', type: 'number', default: '28', description: 'Pixels of branded ground around the panels.'},
    {name: 'faceSide', type: "'right' | 'left'", default: "'right'", description: 'Which side the face panel sits on.'},
    {name: 'screenPosition', type: 'string', default: "'center'", description: 'object-position for a src screen (e.g. "left top" to keep a sidebar in view).'},
    {name: 'animateIn', type: 'boolean', default: 'false', description: 'Panels slide in from their own sides at the start (first shot of a demo block).'},
  ],
  sources: [
    {creator: 'Alex Finn', videoId: 'QmOVQ-xOwXw', t: '0:02', seconds: 2, note: 'Vertical face cam beside a canvas demo: screen ~70% left, tall portrait cam right, thin dark margin. Static for the whole video.'},
    {creator: 'Alex Finn', videoId: 'OtcBaPBcCJA', t: '0:02', seconds: 2, note: 'Same split: inset screen recording left, portrait face cam right with matching top and bottom margins.'},
  ],
};

export default function ScreenSidebar({
  theme: th = 'studio', screen, face, split = 0.7, gap = 24, margin = 28, faceSide = 'right',
  screenPosition = 'center', animateIn = false,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const {width: W, height: H} = useVideoConfig();

  const sp = Math.max(0.5, Math.min(0.85, split));
  const panelH = H - margin * 2;
  const screenW = W * sp - margin - gap / 2;
  const faceW = W - margin * 2 - gap - screenW;
  const left = faceSide === 'left';
  const screenX = left ? margin + faceW + gap : margin;
  const faceX = left ? margin : margin + screenW + gap;

  // Entrance: each panel slides in from its own edge. Expo ease, no overshoot.
  const sIn = animateIn ? ramp(t, 0, 0.7, easeOutExpo) : 1;
  const fIn = animateIn ? ramp(t, 0.1, 0.7, easeOutExpo) : 1;
  const sDir = left ? 1 : -1;
  const screenShift = (1 - sIn) * sDir * (screenW + margin + 40);
  const faceShift = (1 - fIn) * -sDir * (faceW + margin + 40);

  const panel = {
    position: 'absolute', top: margin, height: panelH, overflow: 'hidden',
    borderRadius: theme.radius.card, boxShadow: theme.shadow, background: c.bg2,
  };
  const edge = {position: 'absolute', inset: 0, borderRadius: theme.radius.card, border: `${theme.hairline}px solid ${c.line}`, pointerEvents: 'none'};

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <SceneBackground theme={theme} />
      <div style={{...panel, left: screenX, width: screenW, transform: `translateX(${screenShift}px)`, opacity: lerp(0.4, 1, sIn)}}>
        {screen ? <Media src={screen} position={screenPosition} /> : null}
        <div style={edge} />
      </div>
      <div style={{...panel, left: faceX, width: faceW, transform: `translateX(${faceShift}px)`, opacity: lerp(0.4, 1, fIn)}}>
        {face ? <Media src={face} /> : null}
        <div style={edge} />
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <ScreenSidebar theme={theme} animateIn screen={<PlaceholderScreen variant="app" />} face={<PlaceholderFace />} />
  );
}
