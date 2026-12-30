import React, { useLayoutEffect, useRef } from 'react';
import { Drawer } from '../../src/index';

// Keep Vaul's own opacity curve (including snap transitions and interactive
// drags). Give WebKit a separately changing edge background without painting
// a second layer over the navbar. This is a lab experiment, not a browser API.
export const Backdrop = React.forwardRef(function Backdrop({ opacity, duration, ...props }, forwarded) {
  const shade = useRef(null);
  const strip = useRef(null);
  const ref = React.useCallback(
    (node) => {
      shade.current = node;
      if (typeof forwarded === 'function') return forwarded(node);
      if (forwarded) forwarded.current = node;
    },
    [forwarded],
  );
  useLayoutEffect(() => {
    const el = shade.current;
    const edge = strip.current;
    if (!el || !edge) return;
    let frame = 0;
    function sample() {
      frame = 0;
      const alpha = (Number(getComputedStyle(el).opacity) * opacity) / 100;
      edge.style.backgroundColor = 'rgba(0,0,0,' + alpha.toFixed(4) + ')';
      if (el.getAnimations().some((a) => a.playState === 'running')) schedule();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sample);
    }
    const observer = new MutationObserver(schedule);
    observer.observe(el, { attributes: true });
    const events = ['animationstart', 'animationend', 'transitionrun', 'transitionend', 'transitioncancel'];
    events.forEach((type) => el.addEventListener(type, schedule));
    sample();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      events.forEach((type) => el.removeEventListener(type, schedule));
    };
  }, [opacity]);
  return (
    <Drawer.Overlay
      {...props}
      ref={ref}
      className="shade"
      style={{ '--ms': duration + 'ms', backgroundColor: 'rgb(0 0 0 / ' + opacity + '%)' }}
    >
      <span ref={strip} className="edge-tint" aria-hidden="true" />
    </Drawer.Overlay>
  );
});
