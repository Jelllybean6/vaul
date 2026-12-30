# iOS focus and top-edge candidate

Baseline: [f5e25fb](https://github.com/Jelllybean6/vaul/commit/f5e25fb540e07bb6bb7a6fb7d3d16089fdf39cb4).
Compare [first iOS experiment](https://jelllybean6.github.io/vaul/lab/ios/#keyboard) and [current candidate](https://jelllybean6.github.io/vaul/lab/ios-2/#keyboard) in separate tabs on the same phone. The [main baseline](https://jelllybean6.github.io/vaul/lab/#keyboard) is unchanged.

## Why this is a candidate

The physical report was intermittent: the field sometimes became usable only after leaving and returning to the browser. In our baseline WebKit probe the touchend handler cancelled the native tap and focused an input translated 2,000 CSS pixels offscreen. A focus event therefore passed the previous assertion without proving keyboard presentation. This is a plausible conflict, not a proven explanation for every iOS failure.

- Library: let a real tap focus the input. Do not cancel touchend, force focus or transform the field. Recheck layout on focus and page return. Adjust only the current drawer scroller after viewport changes. Retain document scroll containment. See [WebKit on user gestures](https://bugs.webkit.org/show_bug.cgi?id=195884) and [React Aria scroll prevention](https://github.com/adobe/react-spectrum/blob/main/packages/react-aria/src/overlays/usePreventScroll.ts).
- Lab only: the first candidate tried to synchronize Safari's edge tint. It failed the device check. The second candidate removes the edge marker, observer and per-frame color sampling. A single absolute overlay covers the entire document, including its scrolled area. Only the drawer stays fixed. The page opts into noBodyStyles. Safari still owns its system UI; see [WebKit on fixed elements and tint](https://bugs.webkit.org/show_bug.cgi?id=302272) and [the original Vaul issue](https://github.com/emilkowalski/vaul/issues/640).
- Confirmation is a single native form. The field and submit button share a row, not opposite ends of a scrolling panel. Return and Done both close the test and record a confirmation event without storing the note. This is a consumer layout choice, not a new public API.
- Diagnostics: no automatic keyboard retries. Keep event history across ten opens to retain evidence of intermittent failures. The trace does not capture text.

## Hardware checklist

1. Record iOS version, browser, build footer, mode and hardware keyboard state. Disconnect external keyboards. Use a direct tab rather than an in-app preview.
2. In Keyboard, open, tap once, type one character, dismiss with the keyboard control, then tap the same field again. Repeat ten times, including immediately after opening and after the animation. Include a scrolled page and one trip to the home screen and back. Record successful first taps out of ten. Never count a focus outline without a usable keyboard as success.
3. With the keyboard still up, tap Done in the input row. Repeat with the keyboard Return key. Check the Note confirmed event and export **before** switching away from Keyboard. Follow the [keyboard comparison](../../tools/lab/README.md#keyboard-comparison) for a separate controlled run. On failure record the system bar and keyboard using synthetic input, not personal content.
4. Check Standard, Snap points, Scrolling and Keyboard in light and dark modes. Film open, slow drag, snap down, close button and outside tap. The page should stay still, the navbar should remain visible if originally in view and the upper edge should brighten progressively. Check Android Chrome as well.

## Stable gate

Keep main as the integration branch. Do not label this candidate stable until automated checks, iPhone keyboard/toolbar acceptance, Android verification and a packed installation in the target app pass. Document any exceptions and get explicit release approval. Tag the exact approved commit and attach its tarball and changelog to a GitHub Release. Continue development on main without moving that tag. npm publication is a separate decision.
