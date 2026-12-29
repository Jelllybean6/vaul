# Maintenance notebook

Snapshot: 29 December 2026 · [Upstream base 3e97aac](https://github.com/emilkowalski/vaul/tree/3e97aac6a38e4481bade71d7233ed6002e80f9b0) · Documentation only. No fork release.

## Which Vaul are we testing?

| Line | What matters |
| --- | --- |
| [Published 1.1.2](https://github.com/emilkowalski/vaul/releases/tag/v1.1.2) | Registry baseline. The version string alone does not distinguish it from the fork. |
| [Upstream main since 1.1.2](https://github.com/emilkowalski/vaul/compare/v1.1.2...3e97aac) | Already moves an Overlay hook above the conditional return and forwards `modal` to Radix. Test those changes before attempting another fix. |
| [Proposed Vaul 2](https://github.com/emilkowalski/vaul/pull/662) | Emil Kowalski proposes UI SDK instead of Radix, React 19 and ESM only. This is an open proposal at the snapshot date, not the basis of this fork. |

Stay on 1.x for the first experiments. That lets us compare one behavior at a time without changing the gesture engine, React requirements and module format together. Revisit this choice if upstream ships a suitable replacement.

## Repository map

| Area | Where to look | Risk to test |
| --- | --- | --- |
| Composition and gestures | [Root, Content, Overlay, Handle, NestedRoot](../src/index.tsx), [context](../src/context.ts), [state](../src/use-controllable-state.ts), [refs](../src/use-composed-refs.ts) | Controlled state, pointer cancellation, nested dismissal and React ref cleanup |
| Motion | [Snap points](../src/use-snap-points.ts), [scaling](../src/use-scale-background.ts), [styles](../src/style.css), [constants](../src/constants.ts) | Direction, velocity, viewport changes, animation end and reduced motion |
| Page interaction | [Scroll prevention](../src/use-prevent-scroll.ts), [fixed positioning](../src/use-position-fixed.ts), [browser checks](../src/browser.ts) | iOS keyboard, scroll restoration, overlapping dialogs and navigation |
| Distribution | [Manifest](../package.json), [TypeScript](../tsconfig.json), [workspace](../pnpm-workspace.yaml) | ESM, CommonJS, declarations, injected styles, peer ranges and packaged notices |
| Verification | [Next.js fixtures](../test/src/app), [specs](../test/tests), [Playwright](../playwright.config.ts), [CI](../.github/workflows/playwright.yml) | Two mobile profiles, no desktop project. Three drag scenarios are commented out in the initial-snap spec. |

## Baseline checks

Local Linux run with Node 20.20.2, pnpm 8.8.0, frozen lockfile, install scripts disabled. The library and fixture used React 18.2, Radix Dialog 1.1.1 and Next.js 13.5.1. Treat this as a historical test environment, not a recommendation for a new production app.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm exec playwright test --list
pnpm exec playwright install chromium webkit
pnpm exec playwright test --project=Pixel --workers=2 --reporter=dot
pnpm exec playwright test --project=iPhone --workers=2 --reporter=dot
npm pack --dry-run
```

- Type check, build, ESM import and CommonJS require passed. Playwright enumerated 40 cases across nine spec files.
- Pixel profile, locked Playwright 1.41.2: 20/20 passed. Its WebKit 17.4 could not launch on this host because legacy ICU, XML and VPX libraries were unavailable.
- Separate diagnostic only: copied the same specs to an isolated Playwright 1.66.1 runner pointed at the unchanged local fixture. WebKit 27.2, iPhone profile: 19/20 passed. The [fully controlled case](../test/tests/controlled.spec.ts#L20) timed out waiting for content after clicking the trigger, before the overlay click. Three isolated single-worker reruns passed. Cause unknown. Do not count this as a clean pinned run or real-device coverage.
- The package advertises a wider React range than these tests exercise. The [current CI workflow](../.github/workflows/playwright.yml) uses a versioned Playwright container. Check that environment before changing dependencies.

## Proposed changes, one review at a time

Each row is a separate decision, not a batch upgrade. Start with a reproducer, state the alternative, make the smallest change, then repeat the check. Record failures as well as passes.

| Question | Smallest useful experiment | Why not more? |
| --- | --- | --- |
| Does the handle use the correct pointer target? | Reproduce [#658](https://github.com/emilkowalski/vaul/issues/658). Compare computed hit area with the handle on a fine pointer and retain the 2.75rem minimum for coarse input. Review [#659](https://github.com/emilkowalski/vaul/pull/659) before editing. | A stray colon invalidates one rule. No gesture rewrite is necessary. |
| Why did the controlled test miss the open state? | Compare cold and warm loads with traces and one versus two workers. Look for hydration or event timing before changing production code. | A longer sleep can hide a real race. Prefer [Playwright’s retrying assertions](https://playwright.dev/docs/best-practices). |
| Does closing restore scrolling? | Reproduce [#656](https://github.com/emilkowalski/vaul/issues/656) on both 1.1.2 and main. Test controlled close, nested modals and an interrupted exit animation. Verify actual scrolling. | Do not clear global body styles while another dialog owns a lock. |
| Can users operate it without a pointer? | Test a named dialog, focus on open, Tab, Escape, explicit close and focus return against [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) and the [WAI-ARIA dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). | First measure the effect of Vaul’s default autofocus override. Mobile keyboard behavior can differ. |
| What does React 19 actually support here? | Add a separate React 19 consumer and type check, then verify callback ref cleanup, controlled mode changes and SSR. Follow the [React migration guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) and [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks). | A peer dependency declaration is not evidence. Avoid dropping older consumers without a separate compatibility decision. |

## Before any release

Choose a distinct package name and version, update repository links and agree on supported React versions. Keep the npm registry entry for upstream separate. Review the fixture toolchain independently from runtime updates. Match the browser binaries to the [Playwright CI setup](https://playwright.dev/docs/ci).

The inherited [package files list](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#files) excludes the new third-party notices. Include [the notices](../THIRD_PARTY_NOTICES.md) and license directory in a dedicated packaging change before distributing any archive. Inspect the tarball and install it in a clean consumer to verify imports, types and styles. No package publication is part of this baseline.
