// Frame-driven motion helpers. Everything here is a pure function of time,
// so renders are deterministic. Times are in seconds, local to the Sequence.
import {useCurrentFrame, useVideoConfig, spring} from 'remotion';

export const useT = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps;
};

export const useDur = () => {
  const {durationInFrames, fps} = useVideoConfig();
  return durationInFrames / fps;
};

export const useFps = () => useVideoConfig().fps;

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, t) => a + (b - a) * t;

export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeIn = (x) => Math.pow(clamp01(x), 3);
export const easeInOut = (x) => {
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};
// Strong ease-out (expo), for snappy UI-style arrivals.
export const easeOutExpo = (x) => {
  const u = clamp01(x);
  return u === 1 ? 1 : 1 - Math.pow(2, -10 * u);
};

// 0 -> 1 over [start, start + dur] with an easing curve.
export const ramp = (t, start, dur, easing = easeOut) =>
  dur <= 0 ? (t >= start ? 1 : 0) : easing((t - start) / dur);

// Physical spring 0 -> 1 (may overshoot) starting at `start` seconds.
export const springAt = (t, start, {damping = 14, stiffness = 140, mass = 1, fps = 30} = {}) => {
  if (t < start) return 0;
  return spring({frame: (t - start) * fps, fps, config: {damping, stiffness, mass}});
};

// Fade-in, hold, fade-out envelope. Returns 0..1.
export const life = (t, inStart, inDur, outStart, outDur, easing = easeOut) =>
  Math.min(ramp(t, inStart, inDur, easing), 1 - ramp(t, outStart, outDur, easeIn));

// Seeded PRNG (mulberry32). Never use Math.random in a graphic.
export const prng = (seed = 1) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const stagger = (i, gap) => i * gap;

// Timing that scales when a graphic is placed in a Sequence shorter than its
// default duration: returns a function mapping "design seconds" to actual
// seconds, compressing only when the real duration is shorter.
export const useTimeScale = (designDur) => {
  const dur = useDur();
  const k = Math.min(1, dur / designDur);
  return (s) => s * k;
};

// Exit time helper: seconds before the end of the Sequence.
export const useExitAt = (lead = 0.5) => Math.max(0, useDur() - lead);

// Directional motion-blur approximation from velocity (px per second).
// Returns a CSS filter string. Use for whips, pushes and smears.
export const blurFromVelocity = (velocity, max = 24) => {
  const b = Math.min(max, Math.abs(velocity) / 220);
  return b > 0.2 ? `blur(${b.toFixed(2)}px)` : 'none';
};
