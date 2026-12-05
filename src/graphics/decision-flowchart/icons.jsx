// Private line-icon set for this graphic (48x48 grid, stroke only).
// Every glyph is plain paths so it can stroke itself on (draw 0..1).
import React from 'react';

const circle = (cx, cy, r) => `M${cx - r},${cy} a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 ${-r * 2},0`;

export const ICONS = {
  bolt: ['M27 5 L11 27 H23 L20 43 L37 20 H25 Z'],
  cart: ['M5 8 H11 L16 32 H37 L41 15 H13', circle(19, 39, 2.6), circle(34, 39, 2.6)],
  mail: ['M6 12 H42 V36 H6 Z', 'M6 13 L24 27 L42 13'],
  bot: ['M10 16 H38 V40 H10 Z', 'M24 16 V9', circle(24, 7, 2.2), 'M18 26 V29', 'M30 26 V29', 'M18 34 H30'],
  check: [circle(24, 24, 18), 'M15 24 L21.5 30.5 L33 18'],
  sheet: ['M8 8 H40 V40 H8 Z', 'M8 18 H40', 'M8 29 H40', 'M20 8 V40'],
  chat: ['M7 9 H41 V32 H22 L13 40 V32 H7 Z', 'M15 19 H33', 'M15 25 H27'],
  clock: [circle(24, 24, 18), 'M24 13 V24 L31 29'],
  webhook: ['M19 30 A8 8 0 1 1 25 17', 'M29 18 A8 8 0 1 1 29 34', 'M24 36 H14 A8 8 0 1 1 10 23'],
  package: ['M24 5 L41 14 V34 L24 43 L7 34 V14 Z', 'M7 14 L24 23 L41 14', 'M24 23 V43', 'M15.5 9.5 L32.5 18.5'],
  dollar: [circle(24, 24, 18), 'M30 17 C28 15 25 14.5 22 15 C18 15.8 17.5 21 22 22.5 L26 24 C31 25.5 30 31.5 25.5 32.5 C22 33.3 19 32 17.5 30', 'M24 11 V15', 'M24 33 V37'],
  user: [circle(24, 16, 8), 'M8 42 C9 32 16 28 24 28 C32 28 39 32 40 42'],
  doc: ['M11 5 H29 L38 14 V43 H11 Z', 'M29 5 V14 H38', 'M17 23 H32', 'M17 30 H32', 'M17 37 H26'],
  search: [circle(21, 21, 13), 'M30.5 30.5 L42 42'],
  bell: ['M12 34 V22 A12 12 0 0 1 36 22 V34 L40 38 H8 Z', 'M20 42 H28'],
  truck: ['M4 12 H29 V34 H4 Z', 'M29 20 H37 L44 27 V34 H29', circle(13, 37, 4), circle(36, 37, 4)],
  store: ['M6 18 L10 7 H38 L42 18', 'M6 18 H42', 'M9 18 V42 H39 V18', 'M19 42 V30 H29 V42'],
  code: ['M16 14 L6 24 L16 34', 'M32 14 L42 24 L32 34', 'M27 10 L21 38'],
  refresh: ['M38 18 A16 16 0 0 0 9 20', 'M10 30 A16 16 0 0 0 39 28', 'M38 9 V18 H29', 'M10 39 V30 H19'],
  star: ['M24 5 L29.5 17.5 L43 19 L33 28.5 L36 42 L24 35 L12 42 L15 28.5 L5 19 L18.5 17.5 Z'],
  tag: ['M6 6 H24 L43 25 L25 43 L6 24 Z', circle(15, 15, 3)],
  chart: ['M6 42 H42', 'M12 36 V26', 'M22 36 V16', 'M32 36 V21', 'M42 8 L30 12'],
};

export const iconNames = Object.keys(ICONS);

// draw: 0..1 stroke-on progress. Unknown names fall back to a dot.
export function Icon({name, size = 48, color = 'currentColor', draw = 1, stroke = 3, style = {}}) {
  const paths = ICONS[name] || [circle(24, 24, 6)];
  const n = paths.length;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" style={{display: 'block', overflow: 'visible', ...style}}>
      {paths.map((d, i) => {
        // Paths draw one after another inside the overall progress.
        const local = Math.max(0, Math.min(1, draw * n - i * 0.75));
        if (local <= 0) return null;
        return (
          <path key={i} d={d} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
            pathLength={1} strokeDasharray={local < 1 ? '1 1' : undefined} strokeDashoffset={local < 1 ? 1 - local : undefined} />
        );
      })}
    </svg>
  );
}
