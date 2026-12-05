import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "year-wheel", "name": "Year Wheel", "category": "Annotations", "kind": "overlay", "purpose": "Cycles between years in a card over footage.", "whenToUse": "Use when describing changes across time.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Year Wheel'", "description": "Heading or central label."}, {"name": "children", "type": "ReactNode | src", "default": "none", "description": "Optional underlying footage for overlays."}, {"name": "years", "type": "number[]", "default": "[2020, 2021, 2022, 2023, 2024]", "description": "Years to cycle through."}], "sources": [{"creator": "Marques Brownlee", "videoId": "coX4duwUCpw", "t": "0:50", "seconds": 50, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Year Wheel", items, values, images, years, children}) {
  return <ResearchGraphic variant="years" kind="overlay" theme={theme} title={title} items={items} values={values} images={images} years={years} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><PlaceholderScreen variant="dashboard"/><Graphic theme={theme} title="A decade of AI"/></AbsoluteFill>; }
