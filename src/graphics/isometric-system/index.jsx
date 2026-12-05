import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "isometric-system", "name": "Isometric System", "category": "Diagrams", "kind": "scene", "purpose": "Builds a stylized isometric system from labeled geometric blocks.", "whenToUse": "Use to show the pieces of a system in spatial context.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Isometric System'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Primal Space", "videoId": "rCGQRonkEHs", "t": "5:07", "seconds": 307, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Isometric System", items, values, children}) {
  return <ResearchGraphic variant="iso" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="The operating system"/></AbsoluteFill>; }
