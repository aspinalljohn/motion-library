import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "region-focus", "name": "Region Focus", "category": "Diagrams", "kind": "scene", "purpose": "Places labeled markers on a stylized world map.", "whenToUse": "Use to compare places or show where activity is concentrated.", "avoid": "Map shapes and marker positions are illustrative, not for precise geographic claims.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Region Focus'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Aevy TV", "videoId": "_j_JTk6WfAo", "t": "3:23", "seconds": 203, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Region Focus", items, values, children}) {
  return <ResearchGraphic variant="map" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="Where the work happens"/></AbsoluteFill>; }
