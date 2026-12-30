# Gesture and scroll-lock review: PR #7

Read-only static review of origin/main...c458c39. No browser or hardware runs. Request changes for the first-snap keyboard regression.

## Findings

- **P1: keyboard can collapse the first snap.** In src/index.tsx:475-522, index zero now contributes its transform to the inset. For a full-height bottom drawer in an 800 px window, a 30% first snap translates it down 560 px. With visual viewport height 500 and offsetTop 0, the inset becomes 860. The fixed branch computes 800 minus 860, and the regular branch computes 500 minus the transformed top of 560. Both clamp to zero. Unlike the old first-snap path, the bottom offset also cancels the entire translation. Ensure a usable visible editor when the keyboard exceeds the open portion, using untransformed geometry and an explicit fallback for fixed drawers. Do not apply a horizontal snap translation to vertical keyboard insets. Add first-snap tests for both fixed modes, verifying field visibility and restoration after blur.
- **P2: scroll-only viewport shifts are missed.** The inset reads visualViewport.offsetTop but subscribes only to resize. With a stable keyboard height, viewport panning can change the offset without recomputing bottom. Subscribe to visual viewport scroll with matching cleanup and test an offset-only change during an active session.
- **P2: the lock test does not exercise actual touch movement.** tools/lab/mobile.spec.cjs uses mouse down/move/up for the handle and never forces a window scroll while locked. A missing window scroll listener could still pass. Assert a deliberate scroll attempt is corrected while the standalone/embedded lock is active, then verify scrolling works after close. Add a stationary tap through the delayed click and an actual touch drag on a scrolled page. The Chromium threshold test does not exercise the iOS lock.

## What looks sound

The no-snap tap now does nothing for either dismissibility setting, and the non-dismissible final snap cannot advance past the array. Existing snap tests use buttons, not handle taps. Cover intermediate and last-snap handle clicks with both settings. The unfixed scroll lock no longer resets the origin on every press, and normal Safari retains one owner for body offsets. The lock is disabled during dragging, so preservation under real iOS elastic scrolling remains unverified.
