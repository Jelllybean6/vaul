import React, { useMemo, useLayoutEffect } from 'react';
import { isIOS } from '../../src/browser';
import { useNativeRestore } from '../../src/use-native-restore';

export function NativeRestore({ trace }) {
  useNativeRestore(trace.restored);
  return null;
}

const descriptions = {
  Original: 'Current Lab behavior. Adjust the drawer and correct page scroll.',
  A: 'Hold the drawer steady when viewport measurements disagree.',
  B: 'On iOS, let the page move while editing. Restore it after dismissal.',
  'A+B': 'Combine the viewport check with deferred iOS scroll correction.',
  Native: 'Turn off Vaul input repositioning and its scroll lock.',
  Restore: 'Native input positioning. On iOS, return the page to its starting position after each keyboard dismissal.',
  'Body Lock': 'Native input positioning with Vaul’s existing Safari body fixation. No per-cycle restore.',
};

export function Comparison({ strategy, select }) {
  return (
    <section className="comparison" aria-label="Keyboard strategy">
      <div>
        {Object.keys(descriptions).map((id) => (
          <button key={id} aria-pressed={strategy === id} onClick={() => select(id)}>
            {id}
          </button>
        ))}
      </div>
      <p aria-live="polite">{descriptions[strategy]}</p>
    </section>
  );
}

function measureHeight(view) {
  // At unit scale the visible bottom cannot exceed the layout viewport.
  // Allow fractional CSS pixel rounding. Do not freeze valid panning.
  return view.offsetTop + view.height > window.innerHeight + 1 ? null : window.innerHeight;
}

function createPolicy(strategy, trace) {
  const view = window.visualViewport;
  const defer = (strategy === 'B' || strategy === 'A+B') && view && isIOS();
  let pending;
  let restingGap = 0;
  const editing = () => document.activeElement?.matches('[data-lab-input]');
  function restore() {
    if (!pending) return;
    const { x, y } = pending;
    pending = undefined;
    if (window.scrollX !== x || window.scrollY !== y) {
      window.scrollTo(x, y);
      trace.log('Scroll restored', { targetX: x, targetY: y });
    }
  }
  function settle() {
    if (
      !editing() &&
      view.scale === 1 &&
      Math.abs(view.offsetTop) <= 1 &&
      window.innerHeight - view.height <= restingGap + 1
    )
      restore();
  }
  return {
    measureHeight: strategy === 'A' || strategy === 'A+B' ? measureHeight : undefined,
    deferScrollCorrection(x, y) {
      if (defer && view.scale === 1 && (editing() || pending)) {
        if (!pending) trace.log('Scroll deferred', { targetX: x, targetY: y });
        pending ??= { x, y };
        return true;
      }
      trace.log('Scroll correction requested', { targetX: x, targetY: y });
      return false;
    },
    listen() {
      if (!defer) return;
      restingGap = Math.min(60, Math.max(0, window.innerHeight - view.height));
      document.addEventListener('focusout', settle);
      view.addEventListener('resize', settle);
      view.addEventListener('scroll', settle);
      window.addEventListener('resize', settle);
      return () => {
        document.removeEventListener('focusout', settle);
        view.removeEventListener('resize', settle);
        view.removeEventListener('scroll', settle);
        window.removeEventListener('resize', settle);
        restore();
      };
    },
  };
}

export function useComparison(strategy, trace, open) {
  const policy = useMemo(() => (strategy ? createPolicy(strategy, trace) : {}), [strategy, trace]);
  useLayoutEffect(() => {
    if (open) return policy.listen?.();
  }, [open, policy]);
  return policy;
}
