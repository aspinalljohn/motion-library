import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "process-conveyor", "name": "Process Conveyor", "category": "Diagrams", "kind": "scene", "purpose": "Carries a work item through a sequence of stations.", "whenToUse": "Use to show production or a workflow.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Process Conveyor'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}], "sources": [{"creator": "Primal Space", "videoId": "rCGQRonkEHs", "t": "2:44", "seconds": 164, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Process Conveyor", items, values, children}) {
  return <ResearchGraphic variant="conveyor" kind="scene" theme={theme} title={title} items={items} values={values} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="From idea to publish"/></AbsoluteFill>; }
