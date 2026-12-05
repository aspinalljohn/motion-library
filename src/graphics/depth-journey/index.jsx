import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "depth-journey", "name": "Depth Journey", "category": "Diagrams", "kind": "scene", "purpose": "Moves down through named layers toward a selected level.", "whenToUse": "Use to explain layers of a system.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Depth Journey'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Cleo Abram", "videoId": "0HlLwG2xN_c", "t": "2:32", "seconds": 152, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Depth Journey", items, values, children}) {
  return <ResearchGraphic variant="depth" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="Inside an AI system"/></AbsoluteFill>; }
