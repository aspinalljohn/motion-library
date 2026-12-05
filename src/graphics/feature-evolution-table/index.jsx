import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "feature-evolution-table", "name": "Feature Evolution Table", "category": "Data", "kind": "scene", "purpose": "Builds a list of versions and their changes.", "whenToUse": "Use to trace incremental changes through versions.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Feature Evolution Table'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "details", "type": "string[]", "default": "example values", "description": "Change or benefit shown alongside each version."}], "sources": [{"creator": "Marques Brownlee", "videoId": "7YrdI7h2XoY", "t": "1:55", "seconds": 115, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Feature Evolution Table", items, values, details, children}) {
  return <ResearchGraphic variant="table" kind="scene" theme={theme} title={title} items={items} values={values} details={details} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="How it changed"/></AbsoluteFill>; }
