import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "feature-blueprint", "name": "Feature Blueprint", "category": "Cards & proof", "kind": "scene", "purpose": "Pairs a product illustration with a set of features.", "whenToUse": "Use to introduce a product and its major features.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Feature Blueprint'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "images", "type": "string[]", "default": "none", "description": "Image URLs or static asset paths."}], "sources": [{"creator": "Marques Brownlee", "videoId": "c347oYQO57A", "t": "1:46", "seconds": 106, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Feature Blueprint", items, values, images, years, children}) {
  return <ResearchGraphic variant="blueprint" kind="scene" theme={theme} title={title} items={items} values={values} images={images} years={years} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="What matters most"/></AbsoluteFill>; }
