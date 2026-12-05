import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useT, useDur, useFps, ramp, springAt, easeIn, clamp01, lerp, useTimeScale} from '../../core/motion.js';
import {resolveTheme, font} from '../../themes/index.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';

export const meta = {
  slug: 'shortcut-hud',
  name: 'Shortcut HUD',
  category: 'Annotations',
  kind: 'overlay',
  purpose: 'Overlays a tactile floating keycap HUD in the left safe zone with a spring entrance, realistic key-depress animation, and short action label.',
  whenToUse: 'When calling out a keyboard shortcut during a screen recording ("hit Command K to open the menu") without covering the center workspace or lower-right PiP.',
  avoid: 'More than 3 keys at once or long sentence labels: keep the label to 1 to 3 words.',
  durationInFrames: 90,
  props: [
    {name: 'theme', type: 'theme | string', default: 'studio', description: 'Skin.'},
    {name: 'keys', type: 'string[]', default: "['⌘', 'K']", description: '1 to 3 keycap labels (e.g. ["⌘", "⇧", "P"]).'},
    {name: 'label', type: 'string', default: "'Command menu'", description: 'Short action label next to the keycaps (1 to 3 words).'},
    {name: 'position', type: "'bottom-left' | 'top-left'", default: "'bottom-left'", description: 'Left safe-zone corner (never lower-right).'},
    {name: 'pressAt', type: 'number', default: '0.85', description: 'Design-time second when the keys depress.'},
  ],
  sources: [
    {creator: 'Motion Library', videoId: 'round3-tech-ui', t: '0:00', seconds: 0, note: 'Floating tactile keycap HUD in the left safe zone with spring entrance, staggered key-depress motion, and clean exit.'},
  ],
};

export default function ShortcutHud({
  theme: th = 'studio',
  keys = ['⌘', 'K'],
  label = 'Command menu',
  position = 'bottom-left',
  pressAt = 0.85,
}) {
  const theme = resolveTheme(th);
  const c = theme.colors;
  const t = useT();
  const dur = useDur();
  const fps = useFps();
  const ts = useTimeScale(3);
  const {width: W, height: H} = useVideoConfig();
  const u = Math.min(W / 1920, H / 1080);
  const flat = theme.shadow === 'none';

  const keyList = (keys && keys.length ? keys : ['⌘', 'K']).slice(0, 3);
  const isTop = position === 'top-left';

  // Timeline
  const enter = springAt(t, ts(0.06), {damping: 16, stiffness: 175, fps});
  const out = ramp(t, dur - 0.35, 0.35, easeIn);
  const pressStart = ts(pressAt);
  const pressDur = ts(0.42);

  // Overall press intensity for label highlight
  const anyPress = Math.sin(clamp01((t - pressStart) / (pressDur + ts(0.1))) * Math.PI);

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: (W - 1920 * u) / 2, top: (H - 1080 * u) / 2, width: 1920, height: 1080, transform: `scale(${u})`, transformOrigin: '0 0'}}>
        <div style={{
          position: 'absolute',
          left: 72,
          ...(isTop ? {top: 72} : {bottom: 72}),
          opacity: clamp01(enter * 2) * (1 - out),
          transform: `translateY(${(1 - enter) * (isTop ? -26 : 26) + out * (isTop ? -14 : 14)}px) scale(${lerp(0.92, 1, clamp01(enter))})`,
          transformOrigin: isTop ? 'left top' : 'left bottom',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 18,
            padding: '18px 28px 18px 22px',
            borderRadius: theme.radius.card,
            background: `linear-gradient(${c.surface}, ${c.surface}), ${c.bg}`,
            border: `${theme.hairline}px solid ${anyPress > 0.25 ? c.accent : c.line}`,
            boxShadow: theme.shadow,
          }}>
            {/* Keycaps */}
            <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
              {keyList.map((k, i) => {
                const kStart = pressStart + i * ts(0.07);
                const p = Math.sin(clamp01((t - kStart) / pressDur) * Math.PI);
                const down = p * 5;
                const bevel = Math.max(1, Math.round(5 - down));
                const active = p > 0.22;
                const isWide = k.length > 2;

                return (
                  <React.Fragment key={i}>
                    {i > 0 && (
                      <span style={font(theme, 'body', {fontSize: 24, fontWeight: 700, color: c.textDim})}>+</span>
                    )}
                    <div style={{
                      position: 'relative', height: 68, display: 'flex', alignItems: 'center',
                    }}>
                      <div style={{
                        minWidth: isWide ? 96 : 68, height: 62, padding: '0 18px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: theme.radius.small,
                        background: active ? c.accent : c.surface2,
                        color: active ? c.onAccent : c.text,
                        border: `${theme.hairline}px solid ${active ? c.accent : c.line}`,
                        borderBottomWidth: flat ? Math.max(2, bevel) : bevel + 1,
                        borderBottomColor: active ? c.accent : c.line,
                        transform: `translateY(${down}px)`,
                        boxShadow: active && !flat ? theme.glow(c.accent) : 'none',
                        ...font(theme, 'body', {fontSize: k.length > 1 ? 24 : 30, fontWeight: 800, whiteSpace: 'nowrap'}),
                      }}>
                        {k}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Divider + action label */}
            {label && (
              <>
                <div style={{width: theme.hairline, height: 38, background: c.line}} />
                <div style={font(theme, 'body', {
                  fontSize: 28, fontWeight: 700,
                  color: anyPress > 0.35 ? c.text : c.textMuted,
                  whiteSpace: 'nowrap', maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis',
                })}>
                  {label}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Example({theme}) {
  return (
    <AbsoluteFill>
      <PlaceholderScreen variant="app" />
      <ShortcutHud theme={theme} keys={['⌘', 'K']} label="Command menu" position="bottom-left" />
    </AbsoluteFill>
  );
}
