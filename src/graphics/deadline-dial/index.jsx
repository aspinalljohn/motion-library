import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "deadline-dial", "name": "Deadline Dial", "category": "Data", "kind": "scene", "purpose": "Moves a needle toward a deadline on an arc.", "whenToUse": "Use to show time running out or progress toward a threshold.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Deadline Dial'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Aevy TV", "videoId": "_j_JTk6WfAo", "t": "1:20", "seconds": 80, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Deadline Dial", items, values, children}) {
  return <ResearchGraphic variant="dial" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="Time to launch"/></AbsoluteFill>; }
