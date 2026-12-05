import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "alarm-clock", "name": "Alarm Clock", "category": "Annotations", "kind": "overlay", "purpose": "Displays an illustrated clock beside footage.", "whenToUse": "Use to punctuate an urgent time reference.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Alarm Clock'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "children", "type": "ReactNode | src", "default": "none", "description": "Optional underlying footage for overlays."}], "sources": [{"creator": "Aevy TV", "videoId": "Tly9QFHZlK4", "t": "0:50", "seconds": 50, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Alarm Clock", items, values, children}) {
  return <ResearchGraphic variant="clock" kind="overlay" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><PlaceholderScreen variant="dashboard"/><Graphic theme={theme} title="Time matters"/></AbsoluteFill>; }
