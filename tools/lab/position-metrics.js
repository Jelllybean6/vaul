export function positionSample() {
  const root = document.documentElement;
  return {
    scrollY: Math.round(window.scrollY),
    maximumScroll: Math.max(0, root.scrollHeight - root.clientHeight),
    visualHeight: Math.round(window.visualViewport?.height ?? window.innerHeight),
    width: window.innerWidth,
    scale: window.visualViewport?.scale ?? 1,
  };
}

// A focus event alone is not evidence that a software keyboard appeared.
// Keep completed measurements separate from the rolling event log.
export function positionRun() {
  const initial = positionSample();
  const cycles = [];
  let active;
  let armed = false;
  let baseline = initial.scrollY;
  function observe(name, sample) {
    if (sample.scale !== 1 || sample.width !== initial.width) return;
    const reduced = initial.visualHeight - sample.visualHeight > 60;
    if (!active && (name === 'Field pressed' || name === 'Input focused')) {
      if (!armed) baseline = sample.scrollY;
      armed = true;
    }
    if (!active && armed && reduced && sample.focus) {
      active = { startY: baseline, openedMs: sample.ms, residual: null };
      cycles.push(active);
    }
    if (active && sample.visualHeight >= initial.visualHeight - 1) {
      active.recoveredMs = sample.ms;
      active.endY = sample.scrollY;
      active.residual = sample.scrollY - active.startY;
      active.totalDelta = sample.scrollY - initial.scrollY;
      active = undefined;
      armed = sample.focus;
      baseline = sample.scrollY;
    }
    if (!sample.focus && !active && name !== 'Field pressed') armed = false;
  }
  return { initial, cycles, observe };
}
