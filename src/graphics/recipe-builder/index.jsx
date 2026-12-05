import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "recipe-builder", "name": "Recipe Builder", "category": "Diagrams", "kind": "scene", "purpose": "Combines labeled ingredients into one result.", "whenToUse": "Use to explain the ingredients of a process or outcome.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Recipe Builder'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Aevy TV", "videoId": "Tly9QFHZlK4", "t": "3:21", "seconds": 201, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Recipe Builder", items, values, children}) {
  return <ResearchGraphic variant="recipe" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="The ingredients"/></AbsoluteFill>; }
