// Private line-icon set for this graphic (24x24, stroke based). Pass a name
// from ICONS, or any React node to use your own glyph.
import React from 'react';

const P = (d) => <path d={d} />;
const C = (cx, cy, r) => <circle cx={cx} cy={cy} r={r} />;

export const ICONS = {
  bolt: P('M13 2 4 14h7l-1 8 9-12h-7l1-8z'),
  clock: <>{C(12, 12, 9)}{P('M12 7v5l3 2')}</>,
  chart: <>{P('M3 17l6-6 4 4 8-8')}{P('M14 7h7v7')}</>,
  box: <>{P('M21 8l-9-5-9 5v8l9 5 9-5V8z')}{P('M3 8l9 5 9-5')}{P('M12 13v8')}</>,
  dollar: <>{P('M12 2v20')}{P('M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6')}</>,
  cart: <>{C(9, 20, 1.5)}{C(18, 20, 1.5)}{P('M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6')}</>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" />{P('M3 7l9 6 9-6')}</>,
  bot: <><rect x="4" y="8" width="16" height="12" rx="3" />{P('M12 4v4')}{C(12, 3, 1)}{C(9, 14, 1.2)}{C(15, 14, 1.2)}</>,
  user: <>{C(12, 8, 4)}{P('M4 21a8 8 0 0 1 16 0')}</>,
  users: <>{C(9, 8, 3.5)}{P('M2 20a7 7 0 0 1 14 0')}{C(17, 9, 2.5)}{P('M17 14a5 5 0 0 1 5 5')}</>,
  store: <>{P('M4 10v10h16V10')}{P('M2 10l2-6h16l2 6z')}{P('M10 20v-6h4v6')}</>,
  truck: <>{P('M1 6h13v10H1z')}{P('M14 9h4l4 4v3h-8z')}{C(5.5, 18.5, 2)}{C(17.5, 18.5, 2)}</>,
  tag: <>{P('M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z')}{C(7.5, 7.5, 1.5)}</>,
  star: P('M12 2l3 7 7 .3-5.5 4.7 2 7-6.5-4-6.5 4 2-7L2 9.3 9 9z'),
  check: P('M5 12l5 5 9-10'),
  x: P('M6 6l12 12M18 6 6 18'),
  globe: <>{C(12, 12, 9)}{P('M3 12h18')}{P('M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18')}</>,
  refresh: <>{P('M20 11a8 8 0 0 0-14.9-3.9L3 9')}{P('M3 4v5h5')}{P('M4 13a8 8 0 0 0 14.9 3.9L21 15')}{P('M21 20v-5h-5')}</>,
  sparkle: P('M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z'),
  doc: <>{P('M14 3H6v18h12V7z')}{P('M14 3v4h4')}{P('M9 13h6M9 17h6')}</>,
  search: <>{C(11, 11, 7)}{P('M20 20l-4-4')}</>,
  inbox: <>{P('M3 13l3-8h12l3 8v6H3z')}{P('M3 13h5l1 3h6l1-3h5')}</>,
  layers: <>{P('M12 3 2 8l10 5 10-5z')}{P('M2 16l10 5 10-5')}{P('M2 12l10 5 10-5')}</>,
  heart: P('M12 20s-7-4.4-9-8.6C1.5 8 3.6 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.4 0 5.5 3.5 4 6.9C19 15.6 12 20 12 20z'),
};

export function Icon({name, size = 32, color = 'currentColor', stroke = 2}) {
  if (name == null) return null;
  if (typeof name !== 'string') return name;
  const g = ICONS[name] || ICONS.sparkle;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{display: 'block', flexShrink: 0}}>
      {g}
    </svg>
  );
}
