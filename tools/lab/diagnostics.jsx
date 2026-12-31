import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useDrawerContext } from '../../src/context';
import { positionRun, positionSample } from './position-metrics';

// This store is lab-only. Its subscribers never re-render the drawer under test.
export function createTrace(position = false) {
  let measurement;
  let start = performance.now();
  let data = { events: [], state: {}, run: null, previous: [], attempt: 0 };
  const listeners = new Set();
  function notify() {
    listeners.forEach((fn) => fn());
  }
  const trace = {
    position,
    restored(beforeY, afterY) {
      measurement?.restored(beforeY, afterY);
      trace.log('Native position restored', { scrollY: Math.round(afterY), backgroundY: Math.round(afterY) });
    },
    read: () => data,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    begin(run) {
      start = performance.now();
      const previous = data.run
        ? [
            { number: data.attempt, settings: data.run, measurement, events: [...data.events].reverse() },
            ...data.previous,
          ].slice(0, position ? 99 : 9)
        : [];
      measurement = position ? positionRun() : undefined;
      data = {
        ...data,
        measurement,
        state: position ? measurement.initial : data.state,
        events: [],
        run,
        previous,
        attempt: data.attempt + 1,
      };
      notify();
    },
    log(name, state = {}) {
      const next = { ...data.state, ...state };
      const entry = { ms: Math.round(performance.now() - start), name, ...next };
      if (measurement && state.visualHeight != null) measurement.observe(name, entry);
      data = { ...data, state: next, events: [entry, ...data.events].slice(0, position ? 500 : 150) };
      notify();
    },
  };
  return trace;
}

export function Probe({ trace }) {
  const { isOpen, isDragging, keyboardIsOpen, activeSnapPoint } = useDrawerContext();
  const prev = useRef({});
  useEffect(() => {
    const state = { open: isOpen, dragging: isDragging, snap: isOpen ? (activeSnapPoint ?? null) : null };
    for (const key in state) {
      if (prev.current[key] !== state[key]) trace.log(key + ' → ' + state[key], state);
    }
    prev.current = state;
  }, [trace, isOpen, isDragging, activeSnapPoint]);
  useEffect(() => {
    const view = window.visualViewport;
    function sample(name) {
      const drawer = document.querySelector('.sheet');
      const box = drawer?.getBoundingClientRect();
      const input = drawer?.querySelector('[data-lab-input]')?.getBoundingClientRect();
      const state = {
        drawerTop: box?.top ?? null,
        drawerBottom: box?.bottom ?? null,
        drawerHeight: box?.height ?? null,
        computedBottom: drawer ? getComputedStyle(drawer).bottom : null,
        fieldTop: input?.top ?? null,
        fieldBottom: input?.bottom ?? null,
        documentClientHeight: document.documentElement.clientHeight,
        visualViewportPageTop: view?.pageTop ?? null,
        scale: view?.scale ?? null,
        width: window.innerWidth,
        height: window.innerHeight,
        visualHeight: view ? Math.round(view.height) : null,
        offsetTop: view ? Math.round(view.offsetTop) : null,
        scrollY: Math.round(window.scrollY),
        focus: document.activeElement?.matches('[data-lab-input]') || false,
        keyboardEstimate: isOpen && keyboardIsOpen.current,
        headerY: trace.position ? null : Math.round(document.querySelector('header').getBoundingClientRect().top),
        ...(trace.position && positionSample()),
        visible: document.visibilityState === 'visible',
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
    let typed = false;
    function interaction(e) {
      if (!e.target.matches?.('[data-lab-input]')) return;
      if (e.type === 'input') {
        if (!typed) sample('Input received');
        typed = true;
      } else if (e.type === 'touchend') {
        sample(e.defaultPrevented ? 'Tap cancelled' : 'Native tap');
      } else if (e.type === 'pointerdown') {
        typed = false;
        sample('Field pressed');
      } else sample('Field clicked');
    }
    const events = ['touchend', 'pointerdown', 'click', 'input'];
    function visibility() {
      sample(document.hidden ? 'Page hidden' : 'Page resumed');
    }
    function returned() {
      sample('Page shown');
    }
    events.forEach((type) => document.addEventListener(type, interaction));
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pageshow', returned);
    sample('Viewport sampled');
    // Body fixation may change geometry without a window scroll event.
    const observer = trace.position ? new MutationObserver(viewport) : null;
    observer?.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    window.addEventListener('resize', viewport);
    window.addEventListener('scroll', viewport);
    view?.addEventListener('resize', viewport);
    view?.addEventListener('scroll', viewport);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', focus);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', viewport);
      window.removeEventListener('scroll', viewport);
      view?.removeEventListener('resize', viewport);
      view?.removeEventListener('scroll', viewport);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', focus);
      events.forEach((type) => document.removeEventListener(type, interaction));
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pageshow', returned);
    };
  }, [isOpen, trace, keyboardIsOpen]);
  return null;
}

export function download(trace, scenario, settings) {
  const { run, events, state, previous, attempt, measurement } = trace.read();
  const report = {
    schema: trace.position ? 4 : 2,
    measurement,
    attempt,
    previous,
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
export function Monitor({ trace, inside = false }) {
  const { state, events, attempt, measurement } = useSyncExternalStore(trace.subscribe, trace.read);
  const [log, show] = useState(false);
  const [collapsed, collapse] = useState(false);
  const start = measurement?.initial.backgroundY;
  const fields = trace.position
    ? [
        ['Initial Y', start],
        ['Current Y', state.backgroundY],
        ['Delta', start == null ? null : state.backgroundY - start],
        ...(inside ? [['Body fixed', state.bodyFixed]] : [['Max scroll', state.maximumScroll]]),
        ['Cycles (est.)', measurement?.cycles.length ?? 0],
        ['Residual', measurement?.cycles.at(-1)?.residual],
      ]
    : [
        ['Open', state.open],
        ['Dragging', state.dragging],
        ['Input focus', state.focus],
        ['Snap point', state.snap ? Math.round(state.snap * 100) + '%' : null],
        ['Viewport', state.width ? state.width + ' × ' + state.height : null],
        ['Visible height', state.visualHeight ? state.visualHeight + ' px' : null],
      ];
  return (
    <section
      className={'monitor' + (inside ? ' inside' : '')}
      onPointerDown={inside ? (e) => e.stopPropagation() : undefined}
      data-vaul-no-drag=""
      aria-label={inside ? 'Drawer diagnostics' : 'Last run'}
    >
      <div
        className="tabs"
        onMouseDown={(e) => {
          if (inside) e.preventDefault();
        }}
      >
        <button
          aria-pressed={!log && !collapsed}
          onClick={() => {
            show(false);
            collapse(false);
          }}
        >
          Inspector
        </button>
        <button
          aria-pressed={log && !collapsed}
          onClick={() => {
            show(true);
            collapse(false);
          }}
        >
          Event log <small>{events.length}</small>
        </button>
        <span className="live">
          <i /> {attempt ? '#' + attempt : 'Live'}
        </span>
        {inside && (
          <button
            className="fold"
            aria-label={collapsed ? 'Show diagnostics' : 'Hide diagnostics'}
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
          >
            {collapsed ? '+' : '−'}
          </button>
        )}
      </div>
      {!collapsed &&
        (!log ? (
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
        ))}
    </section>
  );
}
