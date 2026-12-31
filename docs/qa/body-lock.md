# Native input with existing body fixation

Related: [issue #14](https://github.com/Jelllybean6/vaul/issues/14). This is a comparison, not a release decision. The physical success criterion is a stationary background during dismissal, not just a zero final delta.

## Why test this path

In the [Restore trial](https://jelllybean6.github.io/vaul/lab/ios-6/#position), all 15 measured iPhone cycles returned to their starting point (7 at the top, 4 in the middle, 4 near the end). The tester still saw a jump. The correction was logged 1–2 ms after the first recovered-height sample, not 1–2 ms after blur. These timestamps cannot identify the exact painted frame. The Native control retained 261 CSS px in each of six cycles. No raw reports are published.

In a separate manual recheck, the 1,800 px ruler mark remained visible after four repetitions from Middle, but the return jump was still visible. The tester also confirmed the same distinction at Top and Near end. The ruler label is a visual landmark, not an exact scrollY reading.

| Lab strategy | repositionInputs | noBodyStyles | Position owner |
| --- | --- | --- | --- |
| Native | false | true | Browser; no extra Vaul restoration |
| Restore | false | true | Browser, then the experimental iOS hook after each recovery |
| Body Lock | false | false | Existing usePositionFixed where eligible; no Restore hook |

Radix modal containment remains common to all three. This is not a test of allowing manual background scrolling. Body Lock is preselected on the position fixture, not a new library default. The Safari check is user-agent based, not an iPhone-only guarantee. The existing hook skips standalone mode and nested drawers. If Body fixed is false, record the environment; do not treat that run as a successful lock.

## Runtime ownership map

| Source | Responsibility and boundary |
| --- | --- |
| [index.tsx](../../src/index.tsx) | Root coordinates controlled state, scroll hooks, keyboard session, drag and close. The native modes bypass input repositioning and the extra iOS scroll listener. Content and Handle arbitrate gestures. Overlay delegates modal containment to Radix. Portal controls mounting. NestedRoot coordinates parent transforms. |
| [use-position-fixed.ts](../../src/use-position-fixed.ts) | Saves body styles, fixes the body with negative offsets, checks toolbar height after 300 ms, and restores the window position on release. The shared saved body state and pending toolbar callback merit attention if rapid opening or closing fails. |
| [use-prevent-scroll.ts](../../src/use-prevent-scroll.ts) | Reference-counted iOS touch boundary handling and window correction. Not the same as body fixation or Radix RemoveScroll. |
| [use-native-restore.ts](../../src/use-native-restore.ts) | Experimental hook mounted by the Lab only for Restore; waits for blur and viewport recovery, then uses a frame callback. Not combined with Body Lock. |
| [browser.ts](../../src/browser.ts) | Safari user-agent and iOS platform checks are different gates. |
| [use-scale-background.ts](../../src/use-scale-background.ts) | Optional wrapper scaling and body color. Disabled in this fixture. |
| [use-snap-points.ts](../../src/use-snap-points.ts) | Stop geometry, overlay fading and release targets, not document position. |
| [context.ts](../../src/context.ts), [viewport-policy.ts](../../src/viewport-policy.ts) | Drawer state and private comparison callbacks respectively. No new public prop. |
| [use-controllable-state.ts](../../src/use-controllable-state.ts) | Controlled changes notify the host. A host-driven close and a Radix dismissal can reach cleanup through different paths. |
| [helpers.ts](../../src/helpers.ts), [constants.ts](../../src/constants.ts), [types.ts](../../src/types.ts) | Style restoration helpers, transform math, motion/gesture constants and shared types. No new timing constant for this test. |
| [style.css](../../src/style.css) | Drawer transforms, touch action, overlay transitions and handle. Lab appearance lives separately in [lab.css](../../tools/lab/lab.css). |

Radix Dialog's overlay mounts RemoveScroll. Modal content also restores focus to the trigger on close. If movement occurs only at close, distinguish that focus change from the body release before modifying either.

## Regression found during comparison

With a mounted Root initially using noBodyStyles, switching to Body Lock could fix the body but leave it fixed after closing. The restore callback captured the original noBodyStyles value. A WebKit test failed with body position fixed instead of relative. The fix tracks the current callback inputs in the existing hook. No new lock, delayed correction or forced remount was introduced. Change modes with the drawer closed.

## Device protocol and trace

1. Open the position fixture in a regular Safari tab. Start with Long, Middle, Body Lock. Check Body fixed inside the drawer. Repeat three focus/dismiss cycles without closing. Watch the ruler during dismissal and the Safari bars during opening.
2. Close once with the keyboard still visible. Verify that the original position survives, the page scrolls normally after close, and reopening still works. Repeat at Top and Near end.
3. Use Restore from the same starting point as a control. Export once before leaving. No recording is required unless a remaining visual artifact cannot be described.

Position schema 4 keeps raw scrollY and adds bodyFixed, backgroundY (negative ruler top in layout coordinates) and visualBackgroundY (including the visual viewport offset). Current Y, Delta and cycle residuals use the ruler, not the raw scroll value. The maximum is the ruler height minus the layout height. The inside inspector shows Body fixed in that slot. recoveryY preserves the first recovered sample even if Restore later changes endY. Browser geometry is not a recording of composited pixels.

If the jump persists, identify its phase: during keyboard pan, during the existing toolbar adjustment, on viewport recovery or at drawer close. Compare raw scroll, ruler, visual offset and body state first. Do not stack a second scroll correction, timer or compensating animation on top of the existing lock.
