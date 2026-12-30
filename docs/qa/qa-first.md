# Vaul Lab QA: mobile scroll and handle

Tested commit `35bdb4b` with Playwright. These are simulated devices, not hardware results.

## Background moves by the full scroll offset

In WebKit’s iPhone 13 profile, set `navigator.platform` to `iPhone` and simulate standalone display mode. The same result occurs instead with the trailing Safari token removed from the user agent.

1. In Standard, expand Controls, change Close threshold from 25% to 30%, then scroll to Y=350.
2. Open the drawer, press and release its handle without moving, then close.

| Viewport Y (px) | Before | Open | Press | Release | Close |
|---|---:|---:|---:|---:|---:|
| Body | -350 | 0 | -350 | 0 | -350 |
| Controls | 185.4 | 535.4 | 185.4 | 535.4 | 185.4 |

The page jumps down on open and release, up on press. Both configurations skip the fixed-body offset while the iOS scroll lock still resets and restores scroll. Normal Safari emulation, Pixel 7 and desktop Chromium showed no visible jump. The threshold change is not established as the cause.

## Handle bypasses Dismissible

In Standard on simulated iPhone WebKit, turn Dismissible off, open the drawer and tap the handle once. It closes despite the setting. The no-snap branch of `handleCycleSnapPoints` in `src/index.tsx` calls `closeDrawer()` when `!dismissible`.
