export function positionSample() {
  const root = document.documentElement;
  const ruler = document.querySelector('.ruler')?.getBoundingClientRect();
  const backgroundY = Math.round(ruler ? -ruler.top : window.scrollY);
  return {
    scrollY: Math.round(window.scrollY),
    bodyFixed: getComputedStyle(document.body).position === 'fixed',
    backgroundY,
    visualBackgroundY: backgroundY + (window.visualViewport?.offsetTop ?? 0),
    maximumScroll: Math.max(0, (ruler?.height ?? root.scrollHeight) - root.clientHeight),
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
  let baseline = initial.backgroundY;
  function observe(name, sample) {
    if (sample.scale !== 1 || sample.width !== initial.width) return;
    const reduced = initial.visualHeight - sample.visualHeight > 60;
    if (!active && (name === 'Field pressed' || name === 'Input focused')) {
      if (!armed) baseline = sample.backgroundY;
      armed = true;
    }
    if (!active && armed && reduced && sample.focus) {
      active = { startY: baseline, openedMs: sample.ms, bodyFixed: sample.bodyFixed, residual: null };
      cycles.push(active);
    }
    if (active && sample.visualHeight >= initial.visualHeight - 1) {
      active.recoveredMs = sample.ms;
      active.recoveryY = sample.backgroundY;
      active.endY = sample.backgroundY;
      active.residual = sample.backgroundY - active.startY;
      active.totalDelta = sample.backgroundY - initial.backgroundY;
      active = undefined;
      armed = sample.focus;
      baseline = sample.backgroundY;
    }
    if (!sample.focus && !active && name !== 'Field pressed') armed = false;
  }
  function restored(beforeY, afterY) {
    const last = cycles.at(-1);
    if (!last) return;
    last.beforeRestoreY = Math.round(beforeY);
    last.afterRestoreY = Math.round(afterY);
    last.endY = last.afterRestoreY;
    last.residual = last.endY - last.startY;
    last.totalDelta = last.endY - initial.backgroundY;
  }
  return { initial, cycles, observe, restored };
}
