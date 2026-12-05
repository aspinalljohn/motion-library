// Private helper: flat product illustrations so the Example reads without
// product photos. Colours come from the theme (a tint for the body, the
// theme ground for caps and label bands).
import React from 'react';

export const ART_KINDS = ['tub', 'dropper', 'pouch', 'box', 'tube', 'shaker', 'jar'];

export function ProductArt({kind = 'tub', color, ink, label = '', labelFont = {}, size = 260}) {
  const gloss = 'rgba(255,255,255,.28)';
  const shade = 'rgba(0,0,0,.14)';
  const word = String(label).split(/\s+/)[0].slice(0, 9).toUpperCase();
  const txt = (y, maxW, fs = 22) => (
    <text x="100" y={y} textAnchor="middle" fill={color} style={{...labelFont, fontSize: Math.min(fs, maxW / (Math.max(1, word.length) * 0.8)), letterSpacing: '0.08em', textTransform: 'none', fontStyle: 'normal'}}>{word}</text>
  );
  const shapes = {
    tub: (
      <g>
        <rect x="44" y="18" width="112" height="44" rx="8" fill={ink} />
        <rect x="44" y="52" width="112" height="8" fill="rgba(255,255,255,.08)" />
        <rect x="32" y="58" width="136" height="188" rx="14" fill={color} />
        <rect x="32" y="112" width="136" height="80" fill={ink} opacity=".92" />
        {txt(160, 110)}
        <rect x="44" y="66" width="12" height="168" rx="6" fill={gloss} />
      </g>
    ),
    dropper: (
      <g>
        <ellipse cx="100" cy="30" rx="17" ry="22" fill={ink} />
        <rect x="86" y="44" width="28" height="42" rx="4" fill={ink} />
        <rect x="80" y="80" width="40" height="18" rx="3" fill={ink} opacity=".85" />
        <rect x="54" y="96" width="92" height="150" rx="22" fill={color} />
        <rect x="54" y="140" width="92" height="66" fill={ink} opacity=".92" />
        {txt(180, 78, 18)}
        <rect x="64" y="106" width="10" height="128" rx="5" fill={gloss} />
      </g>
    ),
    pouch: (
      <g>
        <path d="M44 26 L156 26 L168 232 Q100 250 32 232 Z" fill={color} />
        <path d="M44 26 L156 26 L157 44 L43 44 Z" fill={shade} />
        <line x1="44" y1="56" x2="156" y2="56" stroke={ink} strokeWidth="3" strokeDasharray="6 5" opacity=".5" />
        <rect x="46" y="110" width="108" height="72" rx="8" fill={ink} opacity=".92" />
        {txt(154, 90)}
        <path d="M54 62 L60 220" stroke={gloss} strokeWidth="10" strokeLinecap="round" />
      </g>
    ),
    box: (
      <g>
        <path d="M38 52 L70 22 L190 22 L162 52 Z" fill={color} opacity=".78" />
        <path d="M162 52 L190 22 L190 214 L162 244 Z" fill={color} opacity=".62" />
        <rect x="38" y="52" width="124" height="192" fill={color} />
        <rect x="38" y="118" width="124" height="70" fill={ink} opacity=".92" />
        {txt(162, 100)}
        <rect x="48" y="62" width="10" height="172" rx="5" fill={gloss} />
      </g>
    ),
    tube: (
      <g>
        <rect x="84" y="210" width="32" height="36" rx="4" fill={ink} />
        <path d="M56 22 L144 22 L134 212 L66 212 Z" fill={color} />
        <rect x="56" y="22" width="88" height="10" fill={shade} />
        <path d="M60 92 L140 92 L136 168 L64 168 Z" fill={ink} opacity=".92" />
        {txt(138, 64, 18)}
        <path d="M68 40 L74 200" stroke={gloss} strokeWidth="9" strokeLinecap="round" />
      </g>
    ),
    shaker: (
      <g>
        <rect x="58" y="12" width="20" height="26" rx="5" fill={ink} />
        <path d="M46 36 L154 36 L150 70 L50 70 Z" fill={ink} />
        <path d="M50 70 L150 70 L140 246 L60 246 Z" fill={color} />
        <path d="M54 120 L146 120 L143 176 L57 176 Z" fill={ink} opacity=".92" />
        {txt(156, 76, 18)}
        {[90, 196, 214].map((y) => <line key={y} x1="64" y1={y} x2="136" y2={y} stroke={shade} strokeWidth="3" />)}
        <path d="M62 80 L70 236" stroke={gloss} strokeWidth="10" strokeLinecap="round" />
      </g>
    ),
    jar: (
      <g>
        <rect x="46" y="40" width="108" height="34" rx="6" fill={ink} />
        <rect x="34" y="72" width="132" height="174" rx="30" fill={color} />
        <rect x="34" y="122" width="132" height="76" fill={ink} opacity=".92" />
        {txt(168, 110)}
        <rect x="46" y="84" width="11" height="150" rx="5" fill={gloss} />
      </g>
    ),
  };
  return (
    <svg width={size * (200 / 260)} height={size} viewBox="0 0 200 260" style={{display: 'block', overflow: 'visible'}}>
      {shapes[kind] || shapes.tub}
    </svg>
  );
}
