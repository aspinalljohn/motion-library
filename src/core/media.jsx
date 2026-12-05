import React from 'react';
import {Img, OffthreadVideo, AbsoluteFill} from 'remotion';

const isVideo = (s) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(s);

// Renders whatever footage a graphic is given: a URL / staticFile path
// (image or video) or any React node (placeholder, <OffthreadVideo>, etc.).
export function Media({src, fit = 'cover', position = 'center', style = {}, muted = true}) {
  if (src == null) return null;
  if (typeof src === 'string') {
    const s = {width: '100%', height: '100%', objectFit: fit, objectPosition: position, ...style};
    return isVideo(src) ? <OffthreadVideo src={src} muted={muted} style={s} /> : <Img src={src} style={s} />;
  }
  return <AbsoluteFill style={style}>{src}</AbsoluteFill>;
}
