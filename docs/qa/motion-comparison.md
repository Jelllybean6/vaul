# Drawer motion: evidence and experiment

Decision scope: retain Vaul 1 as the baseline. Preserve its public API, dismiss threshold, scroll handoff and reduced device-specific surface. This is a source comparison, not a physical benchmark. No dependency migration is part of this experiment.

## Separate the decisions

1. **Where to settle.** Pick an open, closed or intermediate stop from position, velocity and product policy. Changing the animation curve must not change this decision.
2. **How to settle.** A [CSS cubic Bézier](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/cubic-bezier) describes progress over a fixed duration. A damped spring can incorporate displacement and initial velocity. A fixed curve cannot carry arbitrary release momentum.
3. **How to handle the dialog.** [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) manages modal behavior and focus, not Vaul's gesture physics. Consult its [release history](https://www.radix-ui.com/primitives/docs/overview/releases) before considering migration. The [1.3.8 package](https://unpkg.com/@radix-ui/react-dialog@1.3.8/package.json) exists. Activity does not establish market share or eliminate interaction bugs.

## Independent comparisons

| Reference | Mechanism | Relevant standalone experiment |
| --- | --- | --- |
| [Base UI Drawer](https://base-ui.com/react/components/drawer.md) | Its example uses cubic-bezier(0.32,0.72,0,1) and scales exit duration with swipe strength. | Vary release duration without changing the target. |
| [React Aria Sheet](https://react-aria.adobe.com/blog/sheet) | CSS scroll snapping and view timelines with native momentum. | Benchmark scroll handoff separately, not as a curve preset. |
| [MUI SwipeableDrawer](https://mui.com/material-ui/api/swipeable-drawer/) | Distance hysteresis and a separate fling velocity threshold. | Keep slow pulls and fast flicks as distinct tests. |
| [React Modal Sheet](https://github.com/Temzasse/react-modal-sheet) | Configurable tween duration and easing for open, close and snap. | Compare identical easing across multiple operations. |
| [UI SDK Drawer](https://ui-sdk.dev/docs/react/components/drawer) | Pointer-driven springs or native scrolling. The [Vaul 2 proposal](https://github.com/emilkowalski/vaul/pull/662) builds on this. | Compare the two drivers separately, not as a single result. |

## Origin and integration cost

The [Vaul 2 manifest](https://raw.githubusercontent.com/emilkowalski/vaul/v2-ui-sdk/package.json) pins UI SDK beta.25. Its [solver](https://unpkg.com/@ui-sdk/core@0.1.0-beta.25/dist/foundation/motion/spring.js) and [iOS preset](https://unpkg.com/@ui-sdk/core@0.1.0-beta.25/dist/foundation/motion/physics.js) are separate from the [Vaul keyframe adapter](https://raw.githubusercontent.com/emilkowalski/vaul/v2-ui-sdk/src/spring-keyframes.ts). The [initial UI SDK source](https://raw.githubusercontent.com/vercel-labs/ui/6fed0d1cd08cfcf57497d59b0f4af806799fc10f/packages/core/src/foundation/motion/spring.ts) already contains the solver. The [initial commit](https://github.com/vercel-labs/ui/commit/6fed0d1cd08cfcf57497d59b0f4af806799fc10f) does not establish sole authorship.

[Apple SwiftUI](https://developer.apple.com/documentation/swiftui/animation/spring(response:dampingfraction:blendduration:)) and [Motion](https://motion.dev/docs/react-transitions) support velocity-aware springs. A future proof of concept could use [Motion's spring generator](https://motion.dev/docs/spring), not a new solver or a new dialog package. Do not assume matching parameter names imply identical movement.

## Acceptance

Compare at the same panel height, theme and threshold. Change one variable at a time. Check entry, close, a slow sub-threshold pull, a quick flick, interrupted motion, snap transitions, reduced-motion expectations, and mobile scrolling with and without an input. Verify that the panel and shade finish together and that the user can drag immediately after entry. A true spring needs reliable velocity sampling, interruption semantics, completion callbacks and snap/overlay synchronization. Do not treat a Bézier approximation as that implementation.
