# Drawer appearance trial

Scope: Lab only. The library API, 500 ms default, native input policy, gesture handling and original position fixture are unchanged. Use the ordinary Keyboard scenario and select Native when comparing with the [previous build](https://jelllybean6.github.io/vaul/lab/ios-3/#keyboard). Keep the viewport, zoom, theme, opacity and input state identical.

## Decisions

- [UI SDK](https://ui-sdk.dev/docs/react/components/drawer) and [shadcn/ui](https://ui.shadcn.com/docs/components/base/drawer) demonstrate switching to a dialog on larger screens. Keep the draggable bottom sheet instead. Use CSS sizing, not a component swap or an extra centering transform.
- [Base UI](https://base-ui.com/react/components/drawer.md) demonstrates a bounded panel and shadow. Here the outer sheet is centered, capped at 640 px by default above 730 px, with 480, 800, 960 and full-width alternatives. The body remains readable at a maximum of 640 px. On smaller screens the sheet remains edge to edge.
- Use a 6 px top radius instead of 14 px. Keep bottom corners square. For configured backdrop opacity 0%, 5% and 10%, use shadow alpha 10%, 7.5% and 5% respectively with a fine edge. Above that, use only the backdrop. Dark mode uses a light edge. The backdrop still intercepts outside taps at zero opacity.

## Text rendering

In touch-emulated WebKit at 402 × 714, the previous keyboard sheet measured 425.5 CSS px with title and description top coordinates 324.5 and 362.5. Removing the transform pre-promotion hint did not change the sampled resting text crop. The updated line heights give a 425 px sheet, title at 325 and description at 363, with the input still at 430. No forced layer changes, sharpening filters or animation rounding. Fractional offsets during movement are expected.

The compressed recording is 384 px wide, not a pixel-for-pixel capture of the phone display. Geometry alone does not prove a sharpness improvement. Compare at rest after entry, after a small drag and after keyboard dismissal on the actual device. Prefer a native screenshot if the issue persists. Check light and dark modes, wrapped text and all opacity steps. The position diagnostic intentionally retains the previous geometry.
