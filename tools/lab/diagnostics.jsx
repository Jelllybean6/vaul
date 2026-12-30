import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useDrawerContext } from '../../src/context';

// This store is lab-only. Its subscribers never re-render the drawer under test.
export function createTrace() {
  let start = performance.now();
  let data = { events: [], state: {}, run: null };
  const listeners = new Set();
  function notify() {
    listeners.forEach((fn) => fn());
  }
  return {
    read: () => data,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    begin(run) {
      start = performance.now();
      data = { ...data, events: [], run };
      notify();
    },
    log(name, state = {}) {
      const next = { ...data.state, ...state };
      const entry = { ms: Math.round(performance.now() - start), name, ...next };
      data = { ...data, state: next, events: [entry, ...data.events].slice(0, 150) };
      notify();
    },
  };
}

export function Probe({ trace }) {
  const { isOpen, isDragging, keyboardIsOpen, activeSnapPoint } = useDrawerContext();
  const prev = useRef({});
  useEffect(() => {
    const state = { open: isOpen, dragging: isDragging, snap: isOpen ? activeSnapPoint ?? null : null };
    for (const key in state) {
      if (prev.current[key] !== state[key]) trace.log(key + ' → ' + state[key], state);
    }
    prev.current = state;
  }, [trace, isOpen, isDragging, activeSnapPoint]);
  useEffect(() => {
    const view = window.visualViewport;
    function sample(name) {
      const state = {
        width: window.innerWidth,
        height: window.innerHeight,
        visualHeight: view ? Math.round(view.height) : null,
        offsetTop: view ? Math.round(view.offsetTop) : null,
        scrollY: Math.round(window.scrollY),
        focus: document.activeElement?.matches('[data-lab-input]') || false,
        keyboardEstimate: isOpen && keyboardIsOpen.current,
      };
      trace.log(name, state);
    }
    let frame = 0;
    function viewport() {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          sample('Viewport changed');
        });
    }
    function focus(e) {
      if (e.target.matches?.('[data-lab-input]'))
        queueMicrotask(() => sample(e.type === 'focusin' ? 'Input focused' : 'Input blurred'));
    }
    sample('Viewport sampled');
    window.addEventListener('resize', viewport);
    view?.addEventListener('resize', viewport);
    view?.addEventListener('scroll', viewport);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', focus);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', viewport);
      view?.removeEventListener('resize', viewport);
      view?.removeEventListener('scroll', viewport);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', focus);
    };
  }, [isOpen, trace, keyboardIsOpen]);
  return null;
}

export function download(trace, scenario, settings) {
  const { run, events, state } = trace.read();
  const report = {
    schema: 1,
    revision: __REV__,
    react: React.version,
    scenario,
    settings: run ?? settings,
    state,
    events: [...events].reverse(),
  };
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'vaul-' + scenario + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Readout({ trace }) {
  const { state } = useSyncExternalStore(trace.subscribe, trace.read);
  return (
    <div className="readout" aria-hidden="true">
      <span>Drag: {String(state.dragging)}</span>
      <span>Focus: {String(state.focus)}</span>
      <span>View: {state.visualHeight ?? '?'} px</span>
    </div>
  );
}
export function Monitor({ trace }) {
  const { state, events } = useSyncExternalStore(trace.subscribe, trace.read);
  const [log, show] = useState(false);
  const fields = [
    ['Open', state.open],
    ['Dragging', state.dragging],
    ['Input focus', state.focus],
    ['Snap point', state.snap ? Math.round(state.snap * 100) + '%' : null],
    ['Viewport', state.width ? state.width + ' × ' + state.height : null],
    ['Visible height', state.visualHeight ? state.visualHeight + ' px' : null],
  ];
  return (
    <section className="monitor">
      <div className="tabs">
        <button aria-pressed={!log} onClick={() => show(false)}>
          Inspector
        </button>
        <button aria-pressed={log} onClick={() => show(true)}>
          Event log <small>{events.length}</small>
        </button>
        <span className="live">
          <i /> Live
        </span>
      </div>
      {!log ? (
        <dl>
          {fields.map(([key, v]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd className={v === true ? 'on' : ''}>{v == null ? '–' : String(v)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="events" tabIndex={0}>
          {events.map((e, i) => (
            <div key={i}>
              <time>+{e.ms} ms</time>
              <span>{e.name}</span>
              <small>{e.visualHeight != null ? e.visualHeight + ' px' : ''}</small>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
