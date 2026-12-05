import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, ramp, easeOut, easeInOut, lerp} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';

export const meta = {
  slug: 'canvas-glide',
  name: 'Canvas Glide',
  category: 'Transitions',
  kind: 'scene',
  purpose: 'An infinite dark whiteboard holding several notes. The camera glides from one note to the next and settles with a slow drift, so moving to the next idea feels like panning across one connected map.',
  whenToUse: 'Talking through a plan, an outline or a set of options: "first...", "then...", "and the last piece". Return to it between sections as a you-are-here map, ending on an overview stop.',
  avoid: 'More than 6 notes or long paragraphs in a note; keep each note to a title and a few short lines. Not for screen footage.',
  durationInFrames: 180,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'notes', type: 'Array<{x, y, title, lines[]}>', default: '[]', description: 'Notes placed in canvas px (top-left corner). Title is one line; up to 6 lines each, long text is cut with an ellipsis.'},
    {name: 'stops', type: 'Array<{at, noteIndex, zoom}>', default: '[{at:0,noteIndex:0}]', description: 'Camera stops. The glide to a stop starts at `at` seconds. noteIndex null = overview of all notes. zoom defaults to 1.15 (overview: fit).'},
    {name: 'glide', type: 'number', default: '1', description: 'Seconds each glide takes.'},
    {name: 'arc', type: 'number', default: '0.15', description: 'How much the camera pulls back mid-glide (0 = flat pan).'},
    {name: 'drift', type: 'number', default: '16', description: 'Px the camera keeps drifting after it lands (settle).'},
    {name: 'connect', type: 'boolean', default: 'true', description: 'Draw faint dashed links between consecutive notes.'},
    {name: 'noteWidth', type: 'number', default: '620', description: 'Note width in canvas px.'},
  ],
  sources: [
    {creator: 'Alex Finn', videoId: 'QmOVQ-xOwXw', t: '0:47', seconds: 47, note: 'Whiteboard viewport pans ~one canvas width in ~0.5 s to a new outlined note, eases out, then drifts a few px after landing.'},
    {creator: 'Riley Brown', videoId: 'zU0jqYKTgMs', t: '0:22', seconds: 22, note: 'Dark canvas chapter map revisited between sections with a ~1 s ease-in-out camera glide.'},
  ],
};

const PAD = 40;
const TITLE = 42;
const LINE = 29;
const LINE_H = 42;
const MAX_LINES = 6;
const noteH = (n) => PAD * 2 + TITLE * 1.2 + 22 + Math.min(MAX_LINES, (n.lines || []).length) * LINE_H;

export default function CanvasGlide({
  theme: th = 'studio', notes = [], stops = [{at: 0, noteIndex: 0}], glide = 1, arc = 0.15, drift = 16, connect = true, noteWidth = 620,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t0 = useT();
  const dur = useDur();
  const {width: W, height: H} = useVideoConfig();

  const list = (stops && stops.length ? stops : [{at: 0, noteIndex: 0}]).slice().sort((p, q) => p.at - q.at);
  // Compress the whole timeline when placed in a shorter Sequence.
  const designDur = list[list.length - 1].at + glide + 0.8;
  const k = Math.min(1, dur / designDur);
  const t = t0 / k;
  const gl = glide;

  const rects = notes.map((n) => ({x: n.x, y: n.y, w: noteWidth, h: noteH(n)}));
  // Hold point a bit up and left of centre, keeping the lower-right corner clear.
  const fx = W * 0.46;
  const fy = H * 0.47;

  const target = (s) => {
    if (s.noteIndex == null || !rects[s.noteIndex]) {
      if (!rects.length) return {x: 0, y: 0, z: s.zoom || 1};
      const x0 = Math.min(...rects.map((r) => r.x));
      const y0 = Math.min(...rects.map((r) => r.y));
      const x1 = Math.max(...rects.map((r) => r.x + r.w));
      const y1 = Math.max(...rects.map((r) => r.y + r.h));
      const z = s.zoom || Math.min((W * 0.78) / (x1 - x0), (H * 0.74) / (y1 - y0));
      return {x: (x0 + x1) / 2 + (W / 2 - fx) / z, y: (y0 + y1) / 2 + (H / 2 - fy) / z, z};
    }
    const r = rects[s.noteIndex];
    return {x: r.x + r.w / 2, y: r.y + r.h / 2, z: s.zoom || 1.15};
  };

  // Walk the stops: glide from the (drifted) previous pose to each target,
  // then keep drifting slowly along the travel direction while holding.
  let cam = {...target(list[0])};
  let dir = {x: 0.25, y: -1};
  let arrive = list[0].at;
  let active = 0;
  let glideP = 1;
  const drifted = (pose, d, since) => {
    const m = Math.hypot(d.x, d.y) || 1;
    const e = easeOut(since / 2.4);
    return {x: pose.x + (d.x / m) * (drift / pose.z) * e, y: pose.y + (d.y / m) * (drift / pose.z) * e, z: pose.z * (1 + 0.018 * e)};
  };
  let pose = drifted(cam, dir, Math.max(0, t - arrive));
  for (let i = 1; i < list.length; i++) {
    const s = list[i];
    if (t < s.at) break;
    const startPose = drifted(cam, dir, s.at - arrive);
    const tgt = target(s);
    const p = ramp(t, s.at, gl, easeInOut);
    const dip = 1 - arc * Math.sin(Math.PI * p);
    const z = Math.exp(lerp(Math.log(startPose.z), Math.log(tgt.z), p)) * dip;
    dir = {x: tgt.x - startPose.x, y: tgt.y - startPose.y};
    cam = tgt;
    arrive = s.at + gl;
    active = i;
    glideP = p;
    pose = p < 1 ? {x: lerp(startPose.x, tgt.x, p), y: lerp(startPose.y, tgt.y, p), z} : drifted(tgt, dir, t - arrive);
  }

  const activeIdx = list[active].noteIndex;
  const prevIdx = active > 0 ? list[active - 1].noteIndex : undefined;
  // Note brightness at a stop: the focused note (or every note on an overview) is lit, the rest dim.
  const litAt = (si, i) => {
    const s = list[Math.max(0, si)];
    return s.noteIndex == null || !rects[s.noteIndex] || s.noteIndex === i ? 1 : 0.5;
  };
  const focusOn = ramp(glideP, 0.6, 0.4);
  const fadeIn = ramp(t0, 0, 0.3);
  const fadeOut = ramp(t0, dur - 0.35, 0.35, easeInOut);

  const grid = 48 * pose.z;
  const gx = fx - pose.x * pose.z;
  const gy = fy - pose.y * pose.z;

  return (
    <AbsoluteFill style={{backgroundColor: c.bg, overflow: 'hidden', opacity: fadeIn * (1 - fadeOut)}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 70% at 46% 45%, ${c.bg2} 0%, ${c.bg} 75%)`}} />
      {/* Dot grid moves with the camera so the pan reads. */}
      <AbsoluteFill style={{
        opacity: 0.9,
        backgroundImage: `radial-gradient(circle, ${c.line} ${Math.max(1, 1.6 * pose.z).toFixed(2)}px, transparent ${Math.max(1.2, 1.9 * pose.z).toFixed(2)}px)`,
        backgroundSize: `${grid}px ${grid}px`,
        backgroundPosition: `${gx % grid}px ${gy % grid}px`,
      }} />

      <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${fx}px, ${fy}px) scale(${pose.z}) translate(${-pose.x}px, ${-pose.y}px)`}}>
        {connect && rects.length > 1 && (
          <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={1} height={1}>
            {rects.slice(1).map((r, i) => {
              const q = rects[i];
              return (
                <line key={i} x1={q.x + q.w / 2} y1={q.y + q.h / 2} x2={r.x + r.w / 2} y2={r.y + r.h / 2}
                  stroke={c.line} strokeWidth={2.5 / pose.z * 1.4} strokeDasharray={`${6} ${12}`} strokeLinecap="round" />
              );
            })}
          </svg>
        )}
        {notes.map((n, i) => {
          const r = rects[i];
          const isActive = activeIdx === i;
          const on = isActive ? focusOn : i === prevIdx ? 1 - ramp(glideP, 0, 0.35) : 0;
          const lines = (n.lines || []).slice(0, MAX_LINES);
          return (
            <div key={i} style={{
              position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, boxSizing: 'border-box',
              padding: PAD, borderRadius: theme.radius.card, overflow: 'hidden',
              background: c.surface, border: `${theme.hairline * 1.5}px solid ${on > 0.5 ? c.accent : c.line}`,
              boxShadow: on > 0.5 ? theme.shadow : 'none',
              opacity: lerp(litAt(active - 1, i), litAt(active, i), glideP),
            }}>
              <div style={{position: 'absolute', left: 0, top: 0, right: 0, height: 5, background: c.accent, opacity: on, transformOrigin: 'left center', transform: `scaleX(${on})`}} />
              <div style={font(theme, 'display', {fontSize: TITLE, lineHeight: 1.2, color: c.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'})}>{n.title}</div>
              <div style={{marginTop: 22, display: 'flex', flexDirection: 'column'}}>
                {lines.map((l, j) => (
                  <div key={j} style={font(theme, 'body', {fontSize: LINE, lineHeight: `${LINE_H}px`, height: LINE_H, color: c.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: 14})}>
                    <span style={{flex: 'none', width: 8, height: 8, borderRadius: theme.radius.pill > 10 ? 4 : 0, background: isActive ? c.accent : c.textDim}} />
                    <span style={{overflow: 'hidden', textOverflow: 'ellipsis'}}>{l}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 80% at 50% 50%, transparent 60%, rgba(0,0,0,.35) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <CanvasGlide
      theme={theme}
      notes={[
        {x: 0, y: 0, title: 'Inbox triage', lines: ['Agent reads every new email', 'Drafts replies in your voice', 'Flags anything about money']},
        {x: 1180, y: -340, title: 'Morning brief', lines: ['Calendar, tasks and news', 'One page, ready at 7:00']},
        {x: 980, y: 560, title: 'Weekly report', lines: ['Pulls the numbers from the sheet', 'Writes the summary and top changes', 'Posts it to the team channel', 'Asks before sending externally']},
        {x: -120, y: 640, title: 'Follow-ups', lines: ['Chases unanswered threads', 'After 3 days, not 3 weeks']},
      ]}
      stops={[
        {at: 0, noteIndex: 0},
        {at: 1.1, noteIndex: 1},
        {at: 2.5, noteIndex: 2},
        {at: 4.0, noteIndex: null},
      ]}
    />
  );
}
