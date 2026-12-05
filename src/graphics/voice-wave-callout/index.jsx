import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "voice-wave-callout", "name": "Voice Wave Callout", "category": "Annotations", "kind": "overlay", "purpose": "Shows a voice waveform in a floating callout over footage.", "whenToUse": "Use to indicate a spoken instruction or a voice agent.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Voice Wave Callout'", "description": "Heading or central label."}, {"name": "children", "type": "ReactNode | src", "default": "none", "description": "Optional underlying footage for overlays."}], "sources": [{"creator": "Vox", "videoId": "7PgSanU_VpQ", "t": "0:10", "seconds": 10, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Voice Wave Callout", items, values, children}) {
  return <ResearchGraphic variant="voice" kind="overlay" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><PlaceholderScreen variant="dashboard"/><Graphic theme={theme} title="Talk to your agent"/></AbsoluteFill>; }
