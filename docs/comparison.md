# Same drawer, different behavior

[Try the fork](https://jelllybean6.github.io/vaul/?v=1) · [Try the upstream proposal](https://jelllybean6.github.io/vaul/?v=2)

29 December 2026. This is a comparison, not a migration. Both versions render the same example with React and React DOM 19.3.1. Switching versions reloads the page so the two sets of global styles and scroll handlers never run together. No component styles were changed in the library.

## What to try

| Scenario | Observation or manual check |
| --- | --- |
| Standard | Drag slowly by one third of the panel height and release. In desktop Chromium the fork closed; the proposal settled back open. A flick is a different test. |
| Einrastpunkte | Choose 43%, 68% or 93%, then try dragging and tapping the handle. At 93% both panels settled 57 px from the top on an 820 px viewport and 59 px on an 844 px viewport. |
| Scrollen | Scroll to the end of the list. At the top, change direction and try to move the drawer. Notice whether the page moves instead. |
| Tastatur | On a real phone, focus the field, type and dismiss the keyboard. Check the top edge and the page position. The test note is not submitted. The upstream proposal can cache a keyboard height locally. |

Local checks used desktop Chromium and a touch-enabled WebKit viewport. Each opened all four examples in both builds. Checks included selecting the 93% stop, scrolling to the last item and filling the field. These are smoke tests, not real iPhone tests or benchmarks of animation smoothness. No Windows hardware or physical mobile keyboard was tested.

## Where the behavior comes from

- **1.x:** [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) handles dialog primitives. [Vaul itself](../src/index.tsx) chooses whether a pointer should scroll or drag, inspecting scroll positions and time since scrolling. [Defaults](../src/constants.ts) include a 100 ms guard, a 25% close distance and a velocity threshold. A [separate hook](../src/use-position-fixed.ts) fixes the body on Safari. The resize handler estimates keyboard movement from the visible viewport and toggles state after changes over 60 px. This can confuse viewport changes with keyboard changes. These are trade-offs, not proof that Radix caused a specific issue.
- **Proposed 2.x:** [UI SDK Drawer](https://ui-sdk.dev/docs/react/components/drawer) supplies gestures and dialog behavior. The default touch path for a plain modal bottom drawer can use browser scroll snapping. Snap points and custom physics normally use JavaScript. The [migration guide](https://github.com/emilkowalski/vaul/blob/8a22e6f184e4dd20ba10773723b411fe5d205e54/MIGRATION.md) documents a spring, velocity projection, changed handle behavior and ignored legacy options such as closeThreshold. [Keyboard positioning](https://github.com/emilkowalski/vaul/blob/8a22e6f184e4dd20ba10773723b411fe5d205e54/src/keyboard.ts) and [popup handling](https://github.com/emilkowalski/vaul/blob/8a22e6f184e4dd20ba10773723b411fe5d205e54/src/foreign-layers.ts) still require Vaul-specific logic.
- **Compatibility:** The proposal requires React 19 and an ESM-capable toolchain. A similar component API does not guarantee the same behavior. Compare the [author’s original design notes](https://emilkowal.ski/ui/building-a-drawer-component) with [the open proposal](https://github.com/emilkowalski/vaul/pull/662).

## Size experiment

Production ESM, esbuild 0.25.12, minified, React and React DOM external, gzip level 9. Entry points expose the root, trigger, title, description, overlay, content, handle and close. Vaul exports a compound object; the SDK exports individual parts. UI SDK alone lacks the Vaul compatibility layer and is not an interchangeable build.

| Build | Minified bytes | Gzip bytes |
| --- | ---: | ---: |
| [Fork a29060e](https://github.com/Jelllybean6/vaul/tree/a29060ed8a3370875848049f723159a0ed18f0c9) | 60,326 | 19,095 |
| [Vaul 2 proposal 8a22e6f](https://github.com/emilkowalski/vaul/tree/8a22e6f184e4dd20ba10773723b411fe5d205e54) | 203,521 | 73,290 |
| UI SDK React Drawer 0.1.0-beta.25 | 158,543 | 58,173 |

These are standalone bundle measurements, not page load times. Shared dependencies and bundler settings can change the cost in an app. A larger bundle can still produce smoother touch gestures.

## Decision

Keep the existing visual defaults. Do not rewrite the gesture engine on speculation. Try both versions in the target app on real devices first. Maintain 1.x selectively if a concrete constraint remains, such as React 18 support, a size budget or the original release behavior. Reassess after upstream ships and the relevant interactions pass.

## Rebuild

Copy [lab](lab) to an independent directory. Place the two pinned checkouts beside it as `community` and `v2`. In each checkout install the frozen lockfile with pnpm 8.8.0 and build with `pnpm build` (Node 20 for the fork, Node 24 for the proposal). In the lab run `npm ci`, then `node build.cjs`. Serve the generated `site` directory as static files. The public site is a snapshot, not a rolling build of the pull request.
