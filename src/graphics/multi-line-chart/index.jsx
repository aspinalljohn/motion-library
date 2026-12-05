import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "multi-line-chart", "name": "Multi-line Chart", "category": "Data", "kind": "scene", "purpose": "Draws several series on a shared grid.", "whenToUse": "Use to compare trends over time.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Multi-line Chart'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "values", "type": "number[]", "default": "example values", "description": "Normalized data values from 0 to 1 where applicable."}], "sources": [{"creator": "Marques Brownlee", "videoId": "7YrdI7h2XoY", "t": "2:07", "seconds": 127, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Multi-line Chart", items, values, children}) {
  return <ResearchGraphic variant="lines" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="Two paths over time"/></AbsoluteFill>; }
