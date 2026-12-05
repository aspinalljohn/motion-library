import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "tradeoff-slider", "name": "Trade-off Slider", "category": "Data", "kind": "scene", "purpose": "Shows a position between two competing priorities.", "whenToUse": "Use when explaining a compromise.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Trade-off Slider'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "values", "type": "number[]", "default": "example values", "description": "Normalized data values from 0 to 1 where applicable."}], "sources": [{"creator": "Marques Brownlee", "videoId": "7YrdI7h2XoY", "t": "0:34", "seconds": 34, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Trade-off Slider", items, values, children}) {
  return <ResearchGraphic variant="slider" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="Choose your trade-off"/></AbsoluteFill>; }
