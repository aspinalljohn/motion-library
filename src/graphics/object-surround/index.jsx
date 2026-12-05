import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "object-surround", "name": "Object Surround", "category": "Diagrams", "kind": "scene", "purpose": "Places multiple objects around a central subject.", "whenToUse": "Use for overload, surrounding forces or competing demands.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Object Surround'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Aevy TV", "videoId": "Tly9QFHZlK4", "t": "1:01", "seconds": 61, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Object Surround", items, values, children}) {
  return <ResearchGraphic variant="surround" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="The overloaded operator"/></AbsoluteFill>; }
