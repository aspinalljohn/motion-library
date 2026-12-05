import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {AbsoluteFill} from 'remotion';
import {graphics} from '../src/graphics/index.js';
import {THEMES, SKINS, ThemeFonts} from '../src/themes/index.jsx';
import './styles.css';

const CATEGORIES = ['Chapters & structure', 'Data', 'Text & captions', 'Logos & icons', 'Cards & proof', 'Layouts', 'Annotations', 'Diagrams', 'Transitions', 'Ambient'];
const KIND_LABEL = {overlay: 'Overlay', scene: 'Scene', wrapper: 'Wraps footage'};
const ordered = [...graphics].sort((a, b) => CATEGORIES.indexOf(a.meta.category) - CATEGORIES.indexOf(b.meta.category) || a.meta.name.localeCompare(b.meta.name));
const NUM = Object.fromEntries(ordered.map((g, i) => [g.meta.slug, i + 1]));
// Builds can limit which skins the page shows: VITE_SKINS=studio,mybrand
const VISIBLE_SKINS = (import.meta.env.VITE_SKINS || '').split(',').map((x) => x.trim()).filter((x) => SKINS.includes(x));
const PAGE_SKINS = VISIBLE_SKINS.length ? VISIBLE_SKINS : SKINS;
// Public builds set VITE_REPO_URL (library/.env.production) to show a Star button.
const REPO_URL = import.meta.env.VITE_REPO_URL || '';

function StarButton() {
  const [stars, setStars] = useState(null);
  useEffect(() => {
    const m = REPO_URL.match(/github\.com\/([^/]+\/[^/#?]+)/);
    if (!m) return;
    fetch(`https://api.github.com/repos/${m[1]}`).then((r) => (r.ok ? r.json() : null))
      .then((d) => d && typeof d.stargazers_count === 'number' && setStars(d.stargazers_count)).catch(() => {});
  }, []);
  return (
    <a className="star" href={REPO_URL} target="_blank" rel="noopener">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>
      Star on GitHub{stars !== null && <b>{stars.toLocaleString()}</b>}
    </a>
  );
}
const pascal = (s) => s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');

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

const store = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};

function Card({g, skin, playAll, onOpen}) {
  const ref = useRef(null);
  const box = useRef(null);
  const [visible, setVisible] = useState(false);
  const poster = Math.floor(g.meta.durationInFrames * 0.55);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {rootMargin: '100px'});
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const p = ref.current;
    if (!p) return;
    if (playAll && visible) p.play(); else { p.pause(); p.seekTo(poster); }
  }, [playAll, visible, poster, skin]);
  const hover = (on) => {
    const p = ref.current;
    if (!p || playAll) return;
    if (on) { p.seekTo(0); p.play(); } else { p.pause(); p.seekTo(poster); }
  };
  return (
    <button className="card" onClick={() => onOpen(g.meta.slug)} onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)} aria-label={`${g.meta.name}: open details`}>
      <div className="thumb" ref={box}>
        <span className="num">{String(NUM[g.meta.slug]).padStart(2, '0')}</span>
        {visible || playAll ? (
          <Player ref={ref} component={Preview} inputProps={{slug: g.meta.slug, skin}} durationInFrames={g.meta.durationInFrames} fps={30}
            compositionWidth={1920} compositionHeight={1080} style={{width: '100%', height: '100%'}} loop initialFrame={poster}
            clickToPlay={false} acknowledgeRemotionLicense />
        ) : null}
      </div>
      <div className="meta">
        <h3>{g.meta.name}</h3>
        <div className="tags"><span className="tag k">{KIND_LABEL[g.meta.kind]}</span><span className="tag">{(g.meta.durationInFrames / 30).toFixed(1)} s</span></div>
        <p>{g.meta.purpose}</p>
      </div>
    </button>
  );
}

function CopyBlock({text}) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1400); } catch { setDone(false); }
  };
  return <div className="code"><button className="copy" onClick={copy}>{done ? 'Copied' : 'Copy'}</button>{text}</div>;
}

function Detail({g, skin, setSkin, onClose}) {
  const m = g.meta;
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const snippet = `node path/to/motion-library/scripts/install.mjs <remotion-project> ${m.slug}

import ${pascal(m.slug)} from './motion-library/graphics/${m.slug}/index.jsx';

<Sequence from={0} durationInFrames={${m.durationInFrames}}>
  <${pascal(m.slug)} theme="${skin}" />
</Sequence>`;
  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={m.name}>
      <div className="dlg">
        <div className="dhead">
          <h2>{m.name}</h2>
          <div className="seg" role="group" aria-label="Skin">
            {PAGE_SKINS.map((s) => <button key={s} aria-pressed={s === skin} onClick={() => setSkin(s)}>{THEMES[s].name}</button>)}
          </div>
          <button className="x" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="dbody">
          <div className="stage">
            <Player key={skin} component={Preview} inputProps={{slug: m.slug, skin}} durationInFrames={m.durationInFrames} fps={30}
              compositionWidth={1920} compositionHeight={1080} style={{width: '100%'}} controls loop autoPlay acknowledgeRemotionLicense />
          </div>
          <div className="info">
            <div className="tags"><span className="tag k">{KIND_LABEL[m.kind]}</span><span className="tag">{m.category}</span><span className="tag">{(m.durationInFrames / 30).toFixed(1)} s default</span></div>
            <div><h4>What it does</h4><p>{m.purpose}</p></div>
            <div><h4>When to use it</h4><p>{m.whenToUse}</p></div>
            {m.avoid && <div><h4>Avoid</h4><p>{m.avoid}</p></div>}
            <div className="src"><h4>Where it came from</h4><ul>
              {m.sources.map((s, i) => {
                const label = `${s.creator} at ${s.t}`;
                const href = /^[A-Za-z0-9_-]{11}$/.test(s.videoId)
                  ? `https://youtu.be/${s.videoId}?t=${Math.floor(s.seconds)}`
                  : null;
                return (
                  <li key={i}>{href ? <a href={href} target="_blank" rel="noreferrer">{label}</a> : label}{s.note ? <span style={{color: 'var(--muted)'}}>: {s.note}</span> : null}</li>
                );
              })}
            </ul></div>
          </div>
        </div>
        <div className="props">
          <h4>Props</h4>
          <div className="scroll"><table>
            <thead><tr><th>Name</th><th>Type</th><th>Default</th><th>What it does</th></tr></thead>
            <tbody>{m.props.map((p) => <tr key={p.name}><td><code>{p.name}</code></td><td><code>{p.type}</code></td><td><code>{String(p.default ?? '')}</code></td><td className="d">{p.description}</td></tr>)}</tbody>
          </table></div>
          <h4>Use it in an edit</h4>
          <CopyBlock text={snippet} />
        </div>
      </div>
    </div>
  );
}

function App() {
  const [skin, setSkinState] = useState(() => (PAGE_SKINS.includes(store.get('ml-skin')) ? store.get('ml-skin') : PAGE_SKINS[0]));
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [playAll, setPlayAll] = useState(false);
  const [open, setOpen] = useState(() => decodeURIComponent(location.hash.slice(1)));
  const setSkin = (s) => { setSkinState(s); store.set('ml-skin', s); };

  useEffect(() => {
    const h = () => setOpen(decodeURIComponent(location.hash.slice(1)));
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  useEffect(() => {
    const t = THEMES[skin];
    document.documentElement.style.setProperty('--accent', t.colors.accent);
    document.documentElement.style.setProperty('--onaccent', t.colors.onAccent);
  }, [skin]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return ordered.filter((g) => (cat === 'All' || g.meta.category === cat) &&
      (!s || [g.meta.name, g.meta.purpose, g.meta.whenToUse, g.meta.category].join(' ').toLowerCase().includes(s)));
  }, [cat, q]);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c, graphics.filter((g) => g.meta.category === c).length])), []);
  const openG = graphics.find((g) => g.meta.slug === open);
  const go = (slug) => { location.hash = slug; };
  const close = () => { history.replaceState(null, '', location.pathname + location.search); setOpen(''); };

  return (
    <>
      <header className="top">
        <div className="bar">
          <div className="brand"><h1>Motion Library</h1><span>{graphics.length} graphics{PAGE_SKINS.length > 1 ? ` · ${PAGE_SKINS.length} skins` : ''}</span></div>
          {PAGE_SKINS.length > 1 && (
            <div className="seg" role="group" aria-label="Skin">
              {PAGE_SKINS.map((s) => <button key={s} aria-pressed={s === skin} onClick={() => setSkin(s)}>{THEMES[s].name}</button>)}
            </div>
          )}
          <label className="toggle"><input id="playall" type="checkbox" checked={playAll} onChange={(e) => setPlayAll(e.target.checked)} />Play all</label>
          <input id="search" className="search" type="search" placeholder="Search graphics" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search graphics" />
          {REPO_URL && <StarButton />}
        </div>
        <nav className="chips" aria-label="Categories">
          <button className="chip" aria-pressed={cat === 'All'} onClick={() => setCat('All')}>All<b>{graphics.length}</b></button>
          {CATEGORIES.filter((c) => counts[c]).map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}<b>{counts[c]}</b></button>)}
        </nav>
      </header>
      <main>
        {shown.length === 0 && <p className="empty">No graphic matches “{q}”.</p>}
        {CATEGORIES.map((c) => {
          const list = shown.filter((g) => g.meta.category === c);
          if (!list.length) return null;
          return (
            <section className="group" key={c}>
              <h2>{c}</h2>
              <div className="grid">{list.map((g) => <Card key={g.meta.slug} g={g} skin={skin} playAll={playAll} onOpen={go} />)}</div>
            </section>
          );
        })}
      </main>
      {openG && <Detail g={openG} skin={skin} setSkin={setSkin} onClose={close} />}
    </>
  );
}

createRoot(document.getElementById('app')).render(<App />);
