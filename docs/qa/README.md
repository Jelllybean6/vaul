# Mobile drawer verification

Baseline: [35bdb4b](https://github.com/Jelllybean6/vaul/commit/35bdb4b7dd991344d23dda09ccf49e267d081571). Two sequential independent test passes preceded a separate analysis.

1. [Scroll position and handle behavior](qa-first.md)
2. [Threshold, flick and keyboard behavior](qa-second.md)
3. [Root cause review and proposed checks](qa-analysis.md)

## Decisions

- Keep the 25% default and independent fast-flick rule. Increase the mobile slider target rather than changing the meaning of a percentage. Keep handle taps inert for drawers without stops. Avoid a second scroll restoration when the iOS touch guard is temporarily suspended.
- Determine keyboard state from viewport geometry, not the number of resize events. Capture the original inline styles and compute each adjustment from the unmodified height. Finish restoration after blur. Exercise the optional fixed layout explicitly.
- Keep tests in the isolated lab. Before the fix, five of six targeted tests failed: standalone and embedded page displacement, non-dismissible handle, disabled input repositioning and partial keyboard dismissal. The Safari control passed. These tests do not certify an actual phone.

## Device acceptance

Open [Lab](https://jelllybean6.github.io/vaul/lab/) in a standalone browser tab. Record the revision in the footer. In Standard, expand Controls, set 50%, scroll partway and open the drawer. Tap, hold and move the handle: the background should not move. Slowly pull one third of the sheet, then try a quick downward flick. In Keyboard, type, dismiss the keyboard, reopen and close. Repeat with Reposition inputs disabled, then with Fixed top edge enabled. Export the local report after each case, before opening the next drawer.

On iOS, also check the browser toolbar tint and the original embedded view separately. A test of the layout viewport cannot assert OS chrome behavior. Validate Android Chrome with the software keyboard and test a real target app before production deployment.
