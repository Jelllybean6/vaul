import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Drawer as D } from '../../src/index';
import { createTrace, Probe, Monitor, Readout, download } from './diagnostics';
import './lab.css';
import { MotionContext } from '../../src/motion-context';
import { TRANSITIONS } from '../../src/constants';
import { CurveEditor } from './motion';
import { PositionPage } from './position';
import { ViewportPolicy } from '../../src/viewport-policy';
import { Comparison, NativeRestore, useComparison } from './keyboard';

const paths = {
  standard: 'M3 5h18v14H3z M3 11h18 M10 14h4',
  snap: 'M4 17h16v4H4z M4 12h16 M4 7h16 M4 2h16',
  scroll: 'M4 5h10M4 10h10M4 15h10M4 20h10 M19 4v16m-2-2 2 2 2-2M17 6l2-2 2 2',
  keyboard: 'M2 5h20v14H2z M6 9h.1 M10 9h.1 M14 9h.1 M18 9h.1 M6 12h.1 M10 12h.1 M14 12h.1 M18 12h.1 M8 15h8',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  moon: 'M20 15A9 9 0 0 1 9 3 9 9 0 1 0 20 15Z',
  sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1 1M19 19l1 1M4 20l1-1M19 5l1-1',
  arrow: 'M12 20V4m-6 6 6-6 6 6',
  external: 'M5 19 19 5M6 5h13v13',
  close: 'M6 6l12 12M6 18 18 6',
  controls: 'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
};
function Icon({ name }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
const scenarios = {
  standard: ['Standard', 'Standard drawer', 'Compare a slow pull with a quick downward flick.'],
  snap: ['Snap points', 'Snap points', 'Drag between three stops or tap the handle to cycle.'],
  scroll: ['Scrolling', 'Scrollable content', 'Scroll to the top, then pull down to dismiss.'],
  keyboard: ['Keyboard', 'Keyboard & focus', 'Type a note, then tap Done or press Enter.'],
};
const stops = [0.43, 0.68, 0.93];
const defaults = {
  threshold: 25,
  opacity: 40,
  desktopWidth: '640px',
  handleOnly: false,
  dismissible: true,
  fade: 2,
  reposition: true,
  fixed: false,
  timeout: 100,
  duration: TRANSITIONS.DURATION * 1000,
  curve: TRANSITIONS.EASE,
  readout: false,
};
const repo = 'https://github.com/Jelllybean6/vaul';
const initialSettings = (mode) =>
  mode === 'keyboard' ? { ...defaults, strategy: 'Restore', reposition: false } : defaults;
const fromURL = () => (Object.hasOwn(scenarios, location.hash.slice(1)) ? location.hash.slice(1) : 'standard');

function Artwork() {
  return (
    <svg className="art" viewBox="0 0 340 218" aria-hidden="true">
      <defs>
        <linearGradient id="front" x2=".15" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#dee7fc" />
        </linearGradient>
        <linearGradient id="blue" x2="0" y2="1">
          <stop stopColor="#709bff" />
          <stop offset="1" stopColor="#285de0" />
        </linearGradient>
        <filter id="shadow" x="-35%" y="-100%" width="170%" height="350%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <path id="tile" d="M17 8Q17 0 32 0H205Q220 0 220 8V100Q220 108 205 108H32Q17 108 17 100Z" />
      </defs>
      <g transform="translate(170 167) scale(1 .47) rotate(30) skewX(-30) translate(-118 -54)">
        <use href="#tile" fill="#1c356c" opacity=".2" filter="url(#shadow)" />
      </g>
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          transform={'translate(170 ' + (145 - i * 35) + ') scale(1 .47) rotate(30) skewX(-30) translate(-118 -54)'}
        >
          <use href="#tile" y="6" fill={i === 1 ? '#234fbb' : '#b6c3dd'} stroke={i === 1 ? '#234fbb' : '#94a7ca'} />
          <use
            href="#tile"
            fill={i === 1 ? 'url(#blue)' : 'url(#front)'}
            stroke={i === 1 ? '#396cec' : '#9cb2d4'}
            strokeWidth="1.5"
          />
          {i === 2 && (
            <>
              <path d="M101 13h35" stroke="#90a1bc" strokeWidth="5" strokeLinecap="round" />
              <path d="M40 46h87M40 62h151M40 77h126" stroke="#c6d3eb" strokeWidth="6" strokeLinecap="round" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
const tips = {
  'Close threshold':
    'Slowly pull down past this share of the drawer height to close. A fast flick can close it sooner.',
  'Overlay opacity': 'At 0–10% a light shadow separates the drawer. Even at 0% the backdrop blocks taps.',
  'Scroll guard': 'After scrolling to the top, wait this long before a downward pull can move the drawer.',
  Duration: 'Opening, closing and settling. Direct dragging still follows your finger.',
  dismissible: 'Allow a swipe, outside tap or Escape to close. When off, use the close button or Done.',
  handleOnly: 'Start a drag only on the small grip at the top. The rest of the sheet stays available for scrolling.',
  fixed: 'Try to keep the top edge still by reducing height. The input takes priority if space runs out.',
  readout: 'Pin live drag, focus and visible height above the drawer. Turn off when checking the status bar.',
};
function Range({ name, value, min, max, step = 5, unit = '%', change }) {
  const id = React.useId();
  return (
    <label className="range">
      <span>
        {name}
        <output>
          {value}
          {unit}
        </output>
      </span>
      <input
        type="range"
        aria-label={name}
        aria-describedby={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(+e.target.value)}
        style={{ '--fill': ((value - min) / (max - min)) * 100 + '%' }}
      />
      <small id={id}>{tips[name]}</small>
    </label>
  );
}
function Controls({ mode, c, set }) {
  const bind = (key) => (v) => set((prev) => ({ ...prev, [key]: v }));
  function toggle(key, label) {
    return (
      <div className="switch-control">
        <button
          className="option"
          role="switch"
          aria-describedby={'tip-' + key}
          aria-checked={c[key]}
          onClick={() => bind(key)(!c[key])}
        >
          {label}
          <span />
        </button>
        <small id={'tip-' + key}>{tips[key]}</small>
      </div>
    );
  }
  return (
    <aside className="controls">
      <div className="row">
        <h2>
          <Icon name="controls" />
          Controls
        </h2>
        <button className="reset" onClick={() => set(initialSettings(mode))}>
          <Icon name="reset" />
          Reset
        </button>
      </div>
      {mode === 'snap' ? (
        <div>
          <label className="select">
            Dim from
            <select aria-describedby="tip-dim" value={c.fade} onChange={(e) => bind('fade')(+e.target.value)}>
              {stops.map((p, i) => (
                <option key={p} value={i}>
                  {Math.round(p * 100)}%
                </option>
              ))}
            </select>
          </label>
          <small id="tip-dim">The first stop that dims the background. Choose 43% to dim it from the start.</small>
        </div>
      ) : (
        <Range name="Close threshold" min={10} max={90} value={c.threshold} change={bind('threshold')} />
      )}
      <Range name="Overlay opacity" min={0} max={90} value={c.opacity} change={bind('opacity')} />
      <div className="desktop-width">
        <label className="select">
          Desktop width
          <select value={c.desktopWidth} onChange={(e) => bind('desktopWidth')(e.target.value)}>
            <option value="480px">480 px</option>
            <option value="640px">640 px</option>
            <option value="800px">800 px</option>
            <option value="960px">960 px</option>
            <option value="100%">Full width</option>
          </select>
        </label>
      </div>
      {mode === 'scroll' && (
        <Range name="Scroll guard" min={0} max={500} step={25} unit=" ms" value={c.timeout} change={bind('timeout')} />
      )}
      <Range name="Duration" min={50} max={1000} step={5} unit=" ms" value={c.duration} change={bind('duration')} />
      <CurveEditor curve={c.curve} change={bind('curve')} />
      <div className="switches">
        {toggle('dismissible', 'Dismissible')}
        {toggle('handleOnly', 'Handle only')}
        {mode === 'keyboard' && c.reposition && toggle('fixed', 'Fixed top edge')}
        {toggle('readout', 'Live readout')}
      </div>
    </aside>
  );
}
function LabRoot({ policy, motion, ...props }) {
  return (
    <ViewportPolicy.Provider value={policy}>
      <MotionContext.Provider value={motion}>
        <D.Root {...props} />
      </MotionContext.Provider>
    </ViewportPolicy.Provider>
  );
}
function Workspace({ mode, position = false }) {
  const [c, set] = useState(() =>
    position
      ? { ...initialSettings(mode), strategy: 'Body Lock', lengthMode: 'Long', opacity: 5 }
      : initialSettings(mode),
  );
  const [trace] = useState(() => createTrace(position));
  const [open, show] = useState(false);
  const policy = useComparison(c.strategy, trace, open);
  const [point, move] = useState(stops[0]);
  const [expanded, expand] = useState(false);
  const [label, title, description] = scenarios[mode];
  const snap = mode === 'snap';
  const motion = { duration: c.duration, easing: 'cubic-bezier(' + c.curve.join(', ') + ')' };
  const style = { '--ms': motion.duration + 'ms', '--curve': motion.easing };
  function change(next) {
    if (next) {
      trace.begin(c);
      move(stops[0]);
    }
    show(next);
  }
  const trigger = (
    <D.Trigger className="primary">
      Open drawer <Icon name="arrow" />
    </D.Trigger>
  );
  const drawer = (
    <LabRoot
      policy={policy}
      motion={motion}
      noBodyStyles={c.strategy !== 'Body Lock'}
      open={open}
      onOpenChange={change}
      closeThreshold={c.threshold / 100}
      handleOnly={c.handleOnly}
      dismissible={c.dismissible}
      repositionInputs={c.reposition}
      fixed={c.fixed}
      scrollLockTimeout={c.timeout}
      {...(snap ? { snapPoints: stops, fadeFromIndex: c.fade, activeSnapPoint: point, setActiveSnapPoint: move } : {})}
    >
      <Probe trace={trace} />
      {c.strategy === 'Restore' && <NativeRestore trace={trace} />}
      {position ? <PositionPage trace={trace} settings={c} set={set} trigger={trigger} /> : trigger}
      <D.Portal>
        <D.Overlay className="shade" style={{ ...style, backgroundColor: `rgb(0 0 0 / ${c.opacity}%)` }} />
        <D.Content
          className={'sheet ' + mode + ' refined'}
          data-soft-edge={c.opacity <= 10 ? '' : undefined}
          style={{
            ...style,
            '--desktop-width': c.desktopWidth,
            '--edge-alpha': c.opacity <= 10 ? (20 - c.opacity) / 200 : undefined,
          }}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) trace.log('CSS animation ended');
          }}
        >
          <div className="grip">
            <D.Handle />
          </div>
          <div className="sheet-body">
            <div className="row">
              <D.Title>{title}</D.Title>
              <button aria-label="Close drawer" onClick={() => show(false)}>
                <Icon name="close" />
              </button>
            </div>
            <D.Description>{description}</D.Description>
            {snap && (
              <div className="stops">
                {stops.map((s) => (
                  <button key={s} aria-pressed={point === s} onClick={() => move(s)}>
                    {Math.round(s * 100)}%
                  </button>
                ))}
              </div>
            )}
            {mode === 'keyboard' && (
              <form
                className="note"
                data-vaul-no-drag=""
                onPointerDown={(event) => event.stopPropagation()}
                onSubmit={(event) => {
                  event.preventDefault();
                  trace.log('Note confirmed');
                  show(false);
                }}
              >
                <label htmlFor="test-note">Test note</label>
                <div className="note-entry">
                  <input
                    id="test-note"
                    data-lab-input=""
                    placeholder="Type a few words"
                    enterKeyHint="done"
                    autoComplete="off"
                  />
                  <button type="submit" className="primary">
                    Done
                  </button>
                </div>
                <small>For testing only. Nothing is saved or sent.</small>
              </form>
            )}
            {mode === 'standard' && (
              <p>
                {c.handleOnly ? 'Drag using the handle only. ' : ''}
                {c.dismissible
                  ? 'Slow pulls close at ' + c.threshold + '% of the drawer height. A fast flick can close it sooner.'
                  : 'Outside taps and swipes are disabled. Use the close button.'}
              </p>
            )}
            <Monitor trace={trace} inside />
            {mode === 'scroll' && (
              <ol>
                {Array.from({ length: 30 }, (_, i) => (
                  <li key={i}>List item {i + 1}</li>
                ))}
              </ol>
            )}
            {mode !== 'keyboard' && (
              <button className="done" onClick={() => show(false)}>
                Done
              </button>
            )}
          </div>
        </D.Content>
      </D.Portal>
    </LabRoot>
  );
  if (position) return drawer;
  return (
    <main>
      <div className="title">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <button className="export" title="Export report" onClick={() => download(trace, mode, c)}>
          <Icon name="download" />
          Export report
        </button>
      </div>
      {mode === 'keyboard' && (
        <Comparison
          strategy={c.strategy}
          select={(strategy) =>
            set({ ...c, strategy, reposition: !['Native', 'Restore', 'Body Lock'].includes(strategy) })
          }
        />
      )}
      <div className="grid">
        <div className="preview">
          <div className="caption">
            <i /> Live preview
          </div>
          <Artwork />
          {drawer}
        </div>
        <button className="mobile-toggle" aria-expanded={expanded} onClick={() => expand(!expanded)}>
          <Icon name="controls" /> Controls <span>{expanded ? '−' : '+'}</span>
        </button>
        <div className={'controlwrap ' + (expanded ? 'expanded' : '')}>
          <Controls mode={mode} c={c} set={set} />
        </div>
      </div>
      {open && c.readout && <Readout trace={trace} />}
      <Monitor trace={trace} />
      <footer>
        <span>
          Vaul 1.x · {label} · {__REV__}
        </span>
        <a href="./notices.txt">Licenses</a>
      </footer>
    </main>
  );
}
function App() {
  const [mode, select] = useState(fromURL);
  const [dark, theme] = useState(false);
  useEffect(() => {
    const update = () => select(fromURL());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  return (
    <>
      <header>
        <div className="bar">
          <a className="brand" href="#standard">
            <span className="mark">
              <b />
              <b />
              <b />
            </span>{' '}
            Vaul <span className="slash">/</span> Lab
          </a>
          <div className="actions">
            <a href={repo} target="_blank" rel="noreferrer">
              GitHub <Icon name="external" />
            </a>
            <button aria-label={dark ? 'Light mode' : 'Dark mode'} onClick={() => theme(!dark)}>
              <Icon name={dark ? 'sun' : 'moon'} />
            </button>
          </div>
        </div>
      </header>
      <div className="layout">
        <nav aria-label="Scenarios">
          <strong>Scenarios</strong>
          {Object.entries(scenarios).map(([id, [label]]) => (
            <a key={id} href={'#' + id} aria-current={mode === id ? 'page' : undefined}>
              <Icon name={id} />
              {label}
            </a>
          ))}
        </nav>
        <Workspace key={mode} mode={mode} />
      </div>
    </>
  );
}
createRoot(document.getElementById('root')).render(
  location.hash === '#position' ? <Workspace mode="keyboard" position /> : <App />,
);
