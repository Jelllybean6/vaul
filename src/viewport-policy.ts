import { createContext } from 'react';

// Internal to this checkout. No new Drawer props or default behavior changes.
// A null measurement means that this sample should not change the layout.
export const ViewportPolicy = createContext<{
  measureHeight?: (view: VisualViewport) => number | null;
  deferScrollCorrection?: (x: number, y: number) => boolean;
}>({});
