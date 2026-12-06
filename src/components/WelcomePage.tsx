import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import createShot from '../assets/welcome/welcome-create.webp';
import prepareShot from '../assets/welcome/welcome-prepare.webp';
import runShot from '../assets/welcome/welcome-run.webp';
import crookedCompany from '../assets/welcome/welcome-map-crooked-company.webp';
import alderCrossing from '../assets/welcome/welcome-map-alder-crossing.webp';
import kestrelDockingBay from '../assets/welcome/welcome-map-kestrel-docking-bay.webp';
import { EXPLAINER_YOUTUBE_ID, GITHUB_URL, TRAILER_YOUTUBE_ID } from '../welcomeMedia';
import './WelcomePage.css';

const youtube = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** Three samples with different art, shown whole so the density and the icons read. */
const SHELF = [
  { name: 'The Crooked Company', image: crookedCompany, alt: 'An inn with beds, tables, a bar and a courtyard camp' },
  { name: 'Alder Crossing', image: alderCrossing, alt: 'A forest clearing with a camp, a river and a bridge' },
  { name: 'Kestrel Docking Bay', image: kestrelDockingBay, alt: 'A starship deck with an airlock, cargo and crew quarters' },
];

function StartButtons({ disabled, onCreate }: { disabled: boolean; onCreate: (sampleFirst?: boolean) => void }) {
  return <div className="welcome-actions">
    <button className="welcome-primary" disabled={disabled} onClick={() => onCreate(true)}>Explore a sample map</button>
    <button disabled={disabled} onClick={() => onCreate()}>Create map</button>
  </div>;
}

/** First screen for someone with no maps yet. Your maps stays one click away. */
export default function WelcomePage({ disabled, onCreate, onShowLibrary, offlineStatus }: {
  disabled: boolean;
  onCreate: (sampleFirst?: boolean) => void;
  onShowLibrary: () => void;
  /** The offline and update control. It also registers offline support, so it must stay mounted. */
  offlineStatus: ReactNode;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  const shelf = useRef<HTMLDivElement>(null);
  const drifting = useRef(true);
  // Until the visitor moves a mouse over the maps, the light drifts slowly across them so the fog reads as something to play with.
  // It stays still for anyone who asks for reduced motion, and wherever the fog is not shown.
  useEffect(() => {
    const el = shelf.current;
    if (!el || typeof window.matchMedia !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 701px)').matches) return;
    const started = performance.now();
    let frame = 0;
    const step = (now: number) => {
      if (!drifting.current) return;
      const t = (now - started) / 1000;
      const { width, height } = el.getBoundingClientRect();
      el.style.setProperty('--fog-x', `${Math.round(width * (0.5 + 0.36 * Math.sin(t * Math.PI * 2 / 24 - 1)))}px`);
      el.style.setProperty('--fog-y', `${Math.round(height * (0.55 + 0.1 * Math.sin(t * Math.PI * 2 / 9)))}px`);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);
  // The fog's light follows the pointer. It is written straight to the element so the page does not redraw on every move.
  const lightFog = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    drifting.current = false;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--fog-x', `${Math.round(event.clientX - box.left)}px`);
    event.currentTarget.style.setProperty('--fog-y', `${Math.round(event.clientY - box.top)}px`);
  };
  return <main className="welcome theme-dark" aria-label="Welcome to Mapper Keeper">
    <div className="welcome-inner">
      <header className="welcome-bar">
        <p className="welcome-brand"><img src={`${import.meta.env.BASE_URL}favicon.svg`} width="40" height="40" alt="" />Mapper Keeper</p>
        <nav aria-label="Welcome">
          <a href="#welcome-how">See how it works</a>
          <button className="welcome-link" onClick={onShowLibrary}>Your maps</button>
        </nav>
      </header>

      <section className="welcome-hero">
        <h1 ref={title} tabIndex={-1}>Map it today, play it tonight.</h1>
        {/* The title takes focus on arrival, so this is the first stop for the Tab key. */}
        <a className="welcome-skip" href="#welcome-start">Skip to Get started</a>
        <div className="welcome-hero-copy">
          <p className="welcome-muted">Mapper Keeper is a free map builder for tabletop RPGs that runs in your browser, no account
            needed and nothing to install.</p>
          <StartButtons disabled={disabled} onCreate={onCreate} />
        </div>
      </section>

      <section className="welcome-samples" aria-label="Sample maps">
        <p className="welcome-muted"><span className="welcome-fog-only">Move your pointer across the maps to lift the fog, then open</span><span
          className="welcome-plain-only">Open</span> any of the <strong>35 samples</strong>.</p>
        <div className="welcome-shelf" ref={shelf} onPointerMove={lightFog}>
          {SHELF.map(map => <button key={map.name} className="welcome-tile" disabled={disabled} onClick={() => onCreate(true)}>
            <span className="welcome-tab">{map.name}</span>
            <img src={map.image} width="576" height="576" alt={map.alt} fetchPriority="high" />
          </button>)}
          <div className="welcome-fog" aria-hidden="true"><div className="welcome-fog-ring" /></div>
        </div>
      </section>

      <ul className="welcome-facts" aria-label="At a glance">
        <li><strong className="welcome-figure">35</strong><span>Sample maps to open and change</span></li>
        <li><strong className="welcome-figure">13</strong><span>Different themes</span></li>
        <li><strong className="welcome-figure">Offline</strong><span>Works without a connection once it's loaded</span></li>
        <li><strong className="welcome-figure">Print</strong><span>Export player-safe images and print pages</span></li>
      </ul>

      <section className="welcome-how" id="welcome-how" aria-labelledby="welcome-how-title">
        <div className="welcome-section-head">
          <h2 id="welcome-how-title">From blank grid to game night in three steps.</h2>
          {EXPLAINER_YOUTUBE_ID && <p className="welcome-muted">Watch the walkthrough, or read the short version below it.</p>}
        </div>
        {EXPLAINER_YOUTUBE_ID && <div className="welcome-frame">
          <iframe title="How Mapper Keeper works" loading="lazy" allowFullScreen
            allow="encrypted-media; picture-in-picture; fullscreen"
            src={`https://www.youtube.com/embed/${EXPLAINER_YOUTUBE_ID}?rel=0`} />
        </div>}
        <ol className="welcome-steps">
          <li><img src={createShot} width="1600" height="1000" loading="lazy"
            alt="The editor with The Crooked Company open beside the Build tools" />
            <div><h3>Build the map</h3>
              <p className="welcome-muted">Start from a sample, a generator, or a blank grid, then paint rooms, place furniture and tokens, and add notes only you can see.</p></div></li>
          <li><img src={prepareShot} width="1600" height="1000" loading="lazy"
            alt="Alder Crossing in the editor with the east bank shaded as hidden from players" />
            <div><h3>Decide what players see</h3>
              <p className="welcome-muted">Turn on fog and pick the starting area: hidden tokens and private notes stay on your side.</p></div></li>
          <li><img src={runShot} width="1600" height="1000" loading="lazy"
            alt="The player display showing Kestrel Docking Bay, its public notes and initiative" />
            <div><h3>Show it at the table</h3>
              <p className="welcome-muted">Open the player display on a second screen, and reveal rooms as the party explores.</p></div></li>
        </ol>
      </section>

      <section className="welcome-catch" aria-labelledby="welcome-catch-title">
        <h2 id="welcome-catch-title">What's the catch? There isn't one.</h2>
        <ul>
          <li><h3>No paid tier</h3><p className="welcome-muted">Every tool is in the free version, because it's the only version.</p></li>
          <li><h3>Your maps stay with you</h3><p className="welcome-muted">Maps are saved in this browser on this device, and you can export a backup file whenever you want another copy.</p></li>
          <li><h3>Open source</h3><p className="welcome-muted">The code is public on GitHub, which is also where to report a problem or suggest a tool.</p></li>
        </ul>
      </section>

      <section className="welcome-start" id="welcome-start" aria-labelledby="welcome-start-title">
        <div>
          <h2 id="welcome-start-title">Get started</h2>
          <p className="welcome-muted">Every sample opens as your own copy, so nothing you change touches the original.</p>
        </div>
        <StartButtons disabled={disabled} onCreate={onCreate} />
      </section>

      <footer className="welcome-bar welcome-footer">
        <p>Mapper Keeper</p>
        <nav aria-label="Footer">
          {offlineStatus}
          <button className="welcome-link" onClick={onShowLibrary}>Your maps</button>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
          {TRAILER_YOUTUBE_ID && <a href={youtube(TRAILER_YOUTUBE_ID)} target="_blank" rel="noreferrer">YouTube</a>}
        </nav>
      </footer>
    </div>
  </main>;
}
