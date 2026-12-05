import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ResearchGraphic} from '../../core/research-graphics.jsx';
import {PlaceholderScreen} from '../../core/placeholders.jsx';
export const meta = {"slug": "product-spread", "name": "Product Spread", "category": "Cards & proof", "kind": "scene", "purpose": "Arranges product images as a loose tabletop collection.", "whenToUse": "Use to introduce a set of products or assets.", "avoid": "Long labels or more items than can comfortably fit on screen.", "durationInFrames": 180, "props": [{"name": "theme", "type": "theme | string", "default": "studio", "description": "Skin."}, {"name": "title", "type": "string", "default": "'Product Spread'", "description": "Heading or central label."}, {"name": "items", "type": "string[]", "default": "example values", "description": "Short labels for the component."}, {"name": "images", "type": "string[]", "default": "none", "description": "Image URLs or static asset paths."}], "sources": [{"creator": "Aevy TV", "videoId": "Tly9QFHZlK4", "t": "4:45", "seconds": 285, "note": "Visual reference for the component concept; adapted into an original reusable graphic."}]};
export default function Graphic({theme='studio', title="Product Spread", items, values, images, years, children}) {
  return <ResearchGraphic variant="spread" kind="scene" theme={theme} title={title} items={items} values={values} images={images} years={years} children={children}/>;
}
export function Example({theme}) { return <AbsoluteFill><Graphic theme={theme} title="The product range"/></AbsoluteFill>; }
