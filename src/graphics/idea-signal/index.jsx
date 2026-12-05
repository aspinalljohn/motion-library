import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "idea-signal", "name": "Idea Signal", "category": "Diagrams", "kind": "scene", "purpose": "Connects a central idea to an external input.", "whenToUse": "Use to illustrate a system responding to a signal.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Idea Signal'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Aevy TV", "videoId": "Tly9QFHZlK4", "t": "2:41", "seconds": 161, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Idea Signal", items, values, children}) {
  return <ResearchGraphic variant="signal" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="From signal to action"/></AbsoluteFill>; }
