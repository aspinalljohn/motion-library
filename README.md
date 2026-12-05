# Motion Library

122 motion graphics for video edits, built in [Remotion](https://www.remotion.dev). Count-ups, callouts, chapter boards, comparison tables, flow diagrams, lower thirds, transitions. Drop them into any Remotion project, pass your text and numbers as props, render.

Every graphic reads its colours, fonts, corners and shadows from one theme object. Write one skin file and the whole library renders in your brand.

**[Browse all 122 live →](https://open-motion-library.vercel.app)** Play them, search them, copy the install line.

![A sample of graphics from the library](media/preview.png)

## Why this exists

Every edit kept rebuilding the same 20 graphics from scratch. A stat that counts up. An arrow pointing at the thing on screen. A chapter card. A before/after split. Badly, under deadline, a little different every time.

So I studied what the best editors on YouTube actually put on screen, pulled out the techniques that do the work, and rebuilt each one as a clean, parameterised component. No footage, artwork or assets from those videos are used. Just the idea, rebuilt in code.

## Quick start

```bash
git clone https://github.com/aspinalljohn/motion-library.git
cd motion-library
npm install
npm run studio
```

`npm run studio` opens Remotion Studio with every graphic as its own composition. `npm run dev` opens the browsable library page on port 5199.

## Use a graphic in your own project

Copy only the graphics you want into an existing Remotion project:

```bash
node scripts/install.mjs ../my-video count-up-stat name-tag-arrow chapter-board
```

That writes `src/motion-library/` (core, themes, the graphics you named) and the fonts into `public/fonts/`. Then:

```jsx
import {Sequence} from 'remotion';
import {ThemeFonts} from './motion-library/themes/index.jsx';
import CountUpStat from './motion-library/graphics/count-up-stat/index.jsx';

export const MyVideo = () => (
  <>
    <ThemeFonts theme="studio" />
    <Sequence from={90} durationInFrames={120}>
      <CountUpStat theme="studio" value={5000} prefix="$" label="in tokens" />
    </Sequence>
  </>
);
```

Mount `<ThemeFonts />` once per composition. Timings scale to the length of the `Sequence`, so a 4-second graphic still works in 2.5 seconds.

## Three kinds of graphic

| Kind | Count | What it does |
| --- | --- | --- |
| scene | 77 | Full frame. Owns its background. Cut to it like a shot. |
| overlay | 27 | Transparent. Composite it over your footage. |
| wrapper | 18 | Takes your footage as a prop and transforms it (blur behind a stat, phone frame, split screen). Use it in place of the raw clip. |

Categories: Data (25), Cards & proof (22), Diagrams (21), Annotations (18), Layouts (8), Chapters & structure (7), Text & captions (6), Logos & icons (6), Transitions (6), Ambient (3).

## catalog.json: built for AI edit agents

`catalog.json` describes every graphic in plain language: what it does, when to use it, when not to, its props with defaults, and the source technique. Point your editing agent (Claude Code, Codex, whatever you run) at it during storyboarding and it can pick the right graphic for each beat instead of inventing one.

Rebuild it after any change with `npm run catalog`.

## Add your own skin

The library ships with one skin, **Studio**: charcoal, off-white, one coral accent, Inter. To add yours, open `src/themes/brands.jsx`. There's a commented example skin in it. Uncomment it, change the colours and fonts, and every graphic gets a `<slug>--<your-skin>` composition.

The rule that makes this work: **graphics never hard-code a colour or font.** Everything comes from the theme. Pull requests that break that rule get sent back.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run studio` | Remotion Studio with every graphic in every skin |
| `npm run dev` | The library page (browse, filter, preview, copy props) |
| `npm run build` | Static build of the library page into `library/dist` |
| `npm run catalog` | Regenerates the registry and `catalog.json` |
| `npm test` | Registry, catalog and install checks (fast) |
| `npm run test:render` | Renders a frame of every graphic in every skin (a few minutes) |
| `npm run stills -- --only <slug>` | QA contact sheet for one graphic in `out/stills/` |

## Credits

Each graphic credits the video where the technique was spotted (creator, video and timestamp, in `catalog.json` under `sources`). Techniques come from videos by Riley Brown, Alex Finn, Fireship, PolyMatter, ColdFusion, Ali Abdaal, MKBHD, Wendover Productions, How Money Works, Kurzgesagt, Alex Hormozi and Johnny Harris, among others. This project is not affiliated with or endorsed by any of them. No footage, artwork, music or other assets from their videos are included.

## Licence

The code in this repo is MIT. See [LICENSE](LICENSE). A short Remotion licence note is also in [NOTICE](NOTICE).

**Remotion has its own licence and is not MIT.** It is free for individuals and companies of up to 3 people. Bigger companies need a Remotion company licence. Read [remotion.dev/license](https://www.remotion.dev/license) before you use this commercially.

Inter is included under the SIL Open Font License (`public/fonts/inter-OFL.txt`).

## Ratings, requests and updates

- **Find it useful?** Star the repo. That's the rating, and it's how other people find it.
- **Want a graphic that isn't here?** Open a [graphic request](../../issues/new?template=graphic-request.yml). Link the video and timestamp where you saw it.
- **Something broken?** Open a [bug report](../../issues/new?template=bug.yml).
- **Show what you made, ask questions:** [Discussions](../../discussions).
- **Get new graphics when they drop:** Watch → Custom → Releases. Every batch ships as a release with a changelog.
- **Contribute a graphic:** read [CONTRIBUTING.md](CONTRIBUTING.md).
