import { useEffect, useRef } from 'react';
import { isIOS } from './browser';
import { useDrawerContext } from './context';
import { isInput } from './use-prevent-scroll';

type Cycle = {
  x: number;
  y: number;
  width: number;
  height: number;
  url: string;
  reduced: boolean;
};

// Opt-in for modal drawers using native input positioning without a fixed body.
// Mount under Root, outside the portal: viewport recovery can follow unmount of Content.
export function useNativeRestore(onRestore: (beforeY: number, afterY: number) => void) {
  const { drawerRef, isOpen, isDragging, modal, noBodyStyles } = useDrawerContext();
  const cycle = useRef<Cycle | null>(null);

  useEffect(() => {
    if (isOpen) cycle.current = null;
  }, [isOpen]);

  useEffect(() => {
    const view = window.visualViewport;
    if (!view || !isIOS() || !modal || !noBodyStyles) return;
    let frame = 0;
    const cancel = () => {
      cancelAnimationFrame(frame);
      cycle.current = null;
    };
    const editor = (el: EventTarget | null) => el instanceof Element && drawerRef.current?.contains(el) && isInput(el);

    const check = () => {
      const start = cycle.current;
      if (!start) return;
      if (view.scale !== 1 || window.innerWidth !== start.width || location.href !== start.url) return cancel();
      if (editor(document.activeElement) && start.height - view.height > 60) start.reduced = true;
      cancelAnimationFrame(frame);
      if (!start.reduced || isDragging || editor(document.activeElement)) return;
      // Safari can report a full height before the visual offset has returned.
      const recovered = () => view.height >= start.height - 1 && Math.abs(view.offsetTop) <= 1;
      if (!recovered()) return;
      frame = requestAnimationFrame(() => {
        if (!recovered() || editor(document.activeElement)) return;
        cancel();
        if (location.href !== start.url || view.scale !== 1 || window.innerWidth !== start.width) return;
        const before = window.scrollY;
        if (Math.abs(before - start.y) <= 0.5 && Math.abs(window.scrollX - start.x) <= 0.5) return;
        window.scrollTo({ left: start.x, top: start.y, behavior: 'instant' });
        onRestore(before, window.scrollY);
      });
    };
    const begin = (event: Event) => {
      // Radix may focus the trigger after close, before the keyboard recovers.
      if (!isOpen) {
        if (event.type === 'pointerdown') cancel();
        return;
      }
      if (!editor(event.target) || view.scale !== 1) return;
      // A second field in the same keyboard session must not replace the origin.
      if (!cycle.current || (event.type === 'pointerdown' && !cycle.current.reduced)) {
        cycle.current = {
          x: window.scrollX,
          y: window.scrollY,
          width: window.innerWidth,
          height: view.height,
          url: location.href,
          reduced: false,
        };
      }
      check();
    };
    const blur = () => {
      if (!cycle.current?.reduced) cancel();
      else check();
    };
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    document.addEventListener('pointerdown', begin, options);
    document.addEventListener('focusin', begin, options);
    document.addEventListener('focusout', blur, options);
    document.addEventListener('visibilitychange', cancel, options);
    window.addEventListener('pagehide', cancel, options);
    window.addEventListener('popstate', cancel, options);
    window.addEventListener('hashchange', cancel, options);
    if (!isOpen) {
      document.addEventListener('wheel', cancel, options);
      document.addEventListener('touchmove', cancel, options);
    }
    view.addEventListener('resize', check, options);
    view.addEventListener('scroll', check, options);
    window.addEventListener('resize', check, options);
    check();
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [drawerRef, isDragging, isOpen, modal, noBodyStyles, onRestore]);
}
