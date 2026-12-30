# Vaul Lab

An isolated test surface for this checkout of Vaul 1.x. Switch scenarios in the navigation, change one setting, open the drawer and compare the result with the defaults. On phones, expand **Controls** for settings. Enable **Live readout** to keep drag, input focus and visible height on screen while the drawer is open. Repeat with it off before judging visual behavior.

## Run locally

Use a Git checkout with Node 20 and pnpm 8.8.0. From the repository root:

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
| `#keyboard` | Compare Reposition inputs on and off. | Focus the field on a real phone, type, dismiss the keyboard and close. Check for jumps, hidden controls and page displacement. |

Reset restores scenario controls. Switching scenarios also resets the trace. The CSS duration override tests entry and exit styles, not the library's 500 ms JavaScript timers or drag physics. A shorter CSS duration can leave a temporary drag guard. The explicit close buttons change controlled state so non-dismissible cases also have an exit.

## Reading the evidence

- **Source:** Lab imports the local source and its private React context, not a registry package. This gives access to actual state without changing library exports. It is not a test of the published bundle. The host uses the repository's React version, which may differ from the comparison playground.
- **Inspector:** Open and Dragging are library flags. Dragging can become true on pointer press before a visible move. Snap point is the selected stop, not a pixel measurement. Input focus comes from the active test field. Viewport is the browser window in CSS pixels; visible height comes from VisualViewport when available.
- **Event log:** Newest first. The last 150 samples are kept in memory. Opening starts a fresh run. Resize events are sampled at most once per frame. The keyboard flag is the library's estimate, not a measurement of the physical keyboard.
- **Export report:** A local JSON download includes the build revision, React version, scenario, opening settings, last state and chronological samples. No entered text, key values, URLs or user-agent strings are recorded. No upload occurs. Review the file before sharing and attach OS, browser version and observations separately.

## Checks

From this directory, install the matching Playwright browsers and run the isolated tests:

```sh
npx playwright install --with-deps chromium webkit
npm test
```

The two profiles cover desktop Chromium and touch-emulated WebKit. Real iPhone and Android keyboard behavior and browser chrome remain manual checks. The inherited invalid selector in [style.css](../../src/style.css#L177) triggers a build warning; this lab intentionally does not patch it.

## Maintenance decisions

The lab has its own lockfile and no runtime dependency on Vaul 2. It is outside the library workspace and npm distribution. The existing comparison demo and Pages branch are independent. The fixture is a plain modal bottom drawer, not a simulation inside a scaled device frame.

For a reproducible bug or substantial change, record the scenario, current and expected behavior, device, candidate causes, alternatives, rationale and verification in an issue and linked PR. Keep small related edits in the same PR without a separate issue per line. Use the existing branch protection for all merges.
