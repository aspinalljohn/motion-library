import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "milestone-curve", "name": "Milestone Curve", "category": "Data", "kind": "scene", "purpose": "Connects labeled values with a curve across milestones.", "whenToUse": "Use for a small number of meaningful changes across time.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Milestone Curve'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "values", "type": "number[]", "default": "example values", "description": "Normalized data values from 0 to 1 where applicable."}], "sources": [{"creator": "Primal Space", "videoId": "rCGQRonkEHs", "t": "0:35", "seconds": 35, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Milestone Curve", items, values, children}) {
  return <ResearchGraphic variant="curve" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="The cost comes down"/></AbsoluteFill>; }
