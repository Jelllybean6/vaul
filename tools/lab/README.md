# Vaul Lab

An isolated test surface for this checkout of Vaul 1.x. Switch scenarios in the navigation, change one setting, open the drawer and compare the result with the defaults. On phones, expand **Controls** for settings. Enable **Live readout** to keep drag, input focus and visible height on screen while the drawer is open. Repeat with it off before judging visual behavior.

## Run locally

Use a Git checkout with Node 24 and pnpm 10.34.10. From the repository root:

```sh
pnpm install --frozen-lockfile --ignore-scripts
cd tools/lab
npm ci
npm start
```

Open [localhost:4188](http://127.0.0.1:4188). Restart after source changes. The server binds only to loopback. For phone testing serve the contents of the generated `dist/` over HTTPS in a separate preview. Prefer a full browser tab over an embedded view.

## Scenarios

| URL fragment | Change one thing | Observe |
| --- | --- | --- |
| `#standard` | Set Close threshold to 25%, then 50%. | Pull slowly by one third. Compare with a quick flick; velocity can override distance. |
| `#snap` | Change Dim from between 43%, 68% and 93%. | Open at the first stop. Check backdrop opacity, move between stops and try the handle. |
| `#scroll` | Change Scroll guard in milliseconds. | Scroll down and back, then pull from the top. Distinguish scrolling from dismissal. |
| `#keyboard` | Compare Restore (default), Native, Original, A, B and A+B. | Focus the field on a real phone, type, dismiss the keyboard and close. Check for jumps, hidden controls and page displacement. |

## Keyboard comparison

For the separate Native position fixture open [the local position test](http://127.0.0.1:4188/#position) directly in a new tab. See the [Body Lock protocol and schema 4 notes](../../docs/qa/body-lock.md) and [prior measurements](../../docs/qa/native-position.md). The ordinary scenarios below keep schema 2.

Close the drawer before changing strategy. Keep the default 500 ms and other settings constant. Compare Restore and Native once at the top and once after scrolling. Use the same input, Done and close sequence. Export before leaving Keyboard or exceeding ten opens. Repeat after switching apps. Record any white gap, toolbar change, lost focus or displaced page even if the log looks normal.

| Strategy | Difference from the second iOS candidate |
| --- | --- |
| Original | No change to the keyboard or scroll policy. |
| A | At unit scale, skip a measurement if visual height plus top offset exceeds inner height by more than one CSS pixel. Valid offsets still move the drawer. |
| B | Only in Vaul's iOS lock: keep touch containment but defer window correction during editing. Restore a displaced origin after blur and viewport recovery, or on close. Without VisualViewport, keep the original policy. |
| A+B | Apply both independently. Outside iOS this is A. |
| Native | Equivalent to the previous Reposition inputs switch being off. This also bypasses Vaul's own scroll lock. Radix and the modal remain active. |
| Restore | Same native positioning, plus an opt-in iOS position restore after keyboard recovery. No package default change. |
| Body Lock | Native positioning with Vaul's existing Safari body fixation enabled instead of Restore. Default for the position fixture only. |

The export records the strategy per attempt, drawer and field bounds, computed bottom, root height, visual page position and scale. Correction events distinguish requests, deferrals and restores. Browser samples cannot capture every composited frame. A missing event is not proof that the page stayed still.

The [React Aria sheet design](https://react-aria.adobe.com/blog/sheet) separates keyboard accommodation from scroll prevention. [React Modal Sheet](https://github.com/Temzasse/react-modal-sheet) discusses content-dependent avoidance strategies. These are design references, not imported implementations. See [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) for the coordinate spaces. The one-pixel check is an experiment, not a browser guarantee: a persistent mismatch could leave stale geometry. B may expose more page motion. Do not promote either without device checks. Remove the private context when the experiment ends.

Reset restores scenario controls. Switching scenarios also resets the trace. The explicit close buttons change controlled state so non-dismissible cases also have an exit.

## Motion controls

In Standard, Snap points, Scrolling and Keyboard, open Controls and change Duration (50–1000 ms in 5 ms steps) or Curve. Drag either point or edit x1, y1, x2 and y2. Enter or blur commits a valid value. The x coordinates accept 0–1, the y coordinates −0.5–1.5, in hundredths. Reset restores 500 ms and cubic-bezier(0.32, 0.72, 0, 1). Each exported attempt includes duration and curve. The separate position fixture keeps its fixed baseline.

Compare Vaul classic and Sheet-like at 500 ms first. Then try the same curve at 350 ms. Soft settle deliberately overshoots. These presets are experiments, not measurements of Apple motion. The settings drive CSS animations and the Lab drawer/overlay transitions, release settling, snap transitions and the opening drag guard. They do not change the release threshold, capture velocity, or animate direct finger tracking. The private context introduces no new public prop or motion dependency. See the [motion comparison](../../docs/qa/motion-comparison.md).

## Reading the evidence

- **Source:** Lab imports the local source and its private React context, not a registry package. This gives access to actual state without changing library exports. It is not a test of the published bundle. The host uses the repository's React version, which may differ from the comparison playground.
- **Inspector:** Open and Dragging are library flags. Dragging can become true on pointer press before a visible move. Snap point is the selected stop, not a pixel measurement. Input focus comes from the active test field. Viewport is the browser window in CSS pixels; visible height comes from VisualViewport when available.
- **Event log:** Open the in-drawer panel to switch between Inspector and Event log. The minus button folds the panel. The original monitor remains available after closing. The number beside the live indicator identifies each attempt. Look for Field pressed, Native tap, Input focused and Input received. Page hidden and Page resumed help distinguish a retry after switching apps. A focused element alone does not prove that iOS displayed its keyboard.
- **Export report:** Schema 2 stores up to ten attempts per scenario, each capped at 150 samples. Opening starts a new run; switching scenarios or reloading resets history. Export after closing, before navigating away. A download includes revision, React version, settings and chronological samples, never entered text, key values or a user-agent string. No upload occurs. Review the file before sharing.

## iPhone acceptance and release policy

See [the device checklist and decision log](../../docs/qa/ios-focus.md). This is a test candidate. Mobile WebKit emulation does not qualify a build as stable.

## Checks

From this directory, install the matching Playwright browsers and run the isolated tests:

```sh
npx playwright install --with-deps chromium webkit firefox
npm test
```

The four profiles cover desktop Chromium and Firefox, touch-emulated WebKit and touch-emulated Chromium. Real iPhone and Android keyboard behavior and browser chrome remain manual checks. Stop any existing server on port 4188 before testing.

## Maintenance decisions

The lab has its own lockfile and no runtime dependency on Vaul 2. It is outside the library workspace and npm distribution. The existing comparison demo and Pages branch are independent. The fixture is a plain modal bottom drawer, not a simulation inside a scaled device frame.

For a reproducible bug or substantial change, record the scenario, current and expected behavior, device, candidate causes, alternatives, rationale and verification in an issue and linked PR. Keep small related edits in the same PR without a separate issue per line. Use the existing branch protection for all merges.
