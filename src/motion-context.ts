import { createContext, useContext } from 'react';
import { TRANSITIONS } from './constants';

// Private Lab override. Normal consumers retain the package defaults.
export const MotionContext = createContext({
  duration: TRANSITIONS.DURATION * 1000,
  easing: `cubic-bezier(${TRANSITIONS.EASE.join(',')})`,
});

export function useDrawerMotion() {
  const { duration, easing } = useContext(MotionContext);
  return { duration, easing, timing: `${duration}ms ${easing}` };
}
