import React from 'react';
import {Composition, AbsoluteFill} from 'remotion';
import {SKINS, ThemeFonts, THEMES} from './themes/index.jsx';

// Builds a Remotion Root with one composition per graphic per skin: <slug>--<skin>
export function makeRoot(graphics) {
  function Preview({slug, skin}) {
    const g = graphics.find((x) => x.meta.slug === slug);
    const theme = THEMES[skin];
    return (
      <AbsoluteFill style={{backgroundColor: '#000'}}>
        <ThemeFonts theme={theme} />
        <g.Example theme={theme} />
      </AbsoluteFill>
    );
  }
  return function Root() {
    return (
      <>
        {graphics.flatMap((g) =>
          SKINS.map((skin) => (
            <Composition key={`${g.meta.slug}--${skin}`} id={`${g.meta.slug}--${skin}`} component={Preview}
              durationInFrames={g.meta.durationInFrames || 150} fps={30} width={1920} height={1080}
              defaultProps={{slug: g.meta.slug, skin}} />
          )),
        )}
      </>
    );
  };
}
