import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "ingredient-mixer", "name": "Ingredient Mixer", "category": "Diagrams", "kind": "scene", "purpose": "Shows the levels of several inputs in a mix.", "whenToUse": "Use to explain how changing inputs affects a result.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Ingredient Mixer'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "values", "type": "number[]", "default": "example values", "description": "Normalized data values from 0 to 1 where applicable."}], "sources": [{"creator": "Aevy TV", "videoId": "Tly9QFHZlK4", "t": "3:53", "seconds": 233, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Ingredient Mixer", items, values, children}) {
  return <ResearchGraphic variant="mixer" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="Build a useful agent"/></AbsoluteFill>; }
