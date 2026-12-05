import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "illustrated-chapter", "name": "Illustrated Chapter", "category": "Chapters & structure", "kind": "scene", "purpose": "Sets a chapter title within a simple illustrated environment.", "whenToUse": "Use for a themed section opener.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Illustrated Chapter'", "description": "Heading or central label."}], "sources": [{"creator": "Aevy TV", "videoId": "Tly9QFHZlK4", "t": "1:59", "seconds": 119, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Illustrated Chapter", items, values, children}) {
  return <ResearchGraphic variant="chapter" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="The origin story"/></AbsoluteFill>; }
