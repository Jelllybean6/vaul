# Mobile QA review at 35bdb4b

Both reports can be correct. Neither establishes a threshold defect or proves what happened on physical hardware. The slow pull respected the threshold; velocity independently explains the fast flick.

## Background position

In normal Safari, use-position-fixed.ts offsets the fixed body, so scrollY changing to zero need not move content. Standalone mode explicitly skips fixation; a tokenless iOS UA can also miss isSafari(). Yet use-prevent-scroll.ts still scrolls to zero without the commented-out margin compensation. Even a stationary press sets isDragging, tearing down the lock and restoring scroll; release re-arms it.

Keep Safari fixation and the PWA exception. In the iOS lock, preserve the captured X/Y when unfixed instead of forcing zero, including in the scroll listener. Keep the origin for a fixed body, checking at event time because layout lock can precede passive fixation. Avoid redundant scrollTo calls. Preserve touch/focus handling and restoration; do not add unconditional negative margins or a second offset.

## Handle and keyboard

- In index.tsx make absent/empty snaps a tap no-op. Simply inverting the condition would newly close default drawers after typing. At the last snap, close only if dismissible and always return; otherwise the next index is invalid. Keep intermediate cycling and drag dismissal intact.
- Subscribe only while open and repositionInputs is enabled; include both and fixed in dependencies. Restore the original inline bottom/height and clear session refs on disable, close or unmount. Avoid resetting an active session just because snap arrays change.
- Start tracking on relevant input focus plus viewport shrink. Use the raw innerHeight minus visualViewport.height before any snap offset, not the parity of changes over 60 px. Keep tracking after blur until the gap returns to baseline (allow rounding), independently of keyboardIsOpen, which outside presses also clear. Compute each resize from original geometry, especially fixed height, not previously reduced height. Preserve snap, mobile Firefox and author style behavior.

## Regression checks

- At Y=350 compare trigger bounding rect through open, stationary down, up, delayed tap and close in Safari, standalone and tokenless iOS. Check final scroll restoration, noBodyStyles, nested locks and Android controls.
- Test both dismissible values with no snaps, intermediate and final snaps, preventCycle, and slow versus fast pulls. Wait beyond the 120 ms tap timer.
- Toggle repositioning off before open and mid-session, then on again. Simulate 664 → 370 → 370, blur by handle, then 480 → 640 → 664. Verify no cumulative shrink, retained text, original styles and clean reopen for fixed and regular drawers. Check real iPhone Safari and installed PWA with keyboard and toolbar transitions before claiming hardware resolution.
