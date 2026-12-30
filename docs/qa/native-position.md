# iOS: Background page position shifts after software keyboard dismissal

Status: cumulative displacement confirmed on the long fixture. This is a diagnostic experiment, not a library fix.

## Long-page follow-up (issue [#14](https://github.com/Jelllybean6/vaul/issues/14))

The physical device export from [the position fixture](https://jelllybean6.github.io/vaul/lab/ios-4/#position), revision 2bec6abd22d8, contains seven opens and ten completed keyboard cycles. All seven opens used Long. Maximum recorded starting range was 3,570 CSS px. The ruler in the recording moves upward as document Y increases.

| Open | Starting Y | Y at each viewport recovery | Residual per cycle |
| --- | ---: | --- | ---: |
| 1 | 0 | 261, 522, 783 | +261 |
| 2 and 3 | 783 | No field focus; both closed at 783 | n/a |
| 4 | 783 | 1,044 | +261 |
| 5 | 1,044 | 1,305 | +261 |
| 6 | 1,305 | 1,566, 1,827 | +261 |
| 7 | 1,830 | 2,131, 2,432, 2,733 | +301 |

The 3 px change between runs 6 and 7 is not a keyboard cycle. Initial visible height increased from 714 to 754 px; keyboard-visible height stayed at 384 px. The focused field ended at 215 px in the sampled panned states. The measured residual matched the panned offset in each cycle. Do not hard-code either displacement. These observations are not evidence of manual scroll leakage, nor do they identify a single browser or library cause.

A close-only restoration cannot address drift between focus cycles while the same drawer remains open. Compare untouched Native against an isolated per-cycle restoration after viewport recovery, including close-before-recovery. Preserve the pre-focus position and avoid overriding navigation, a new interaction or intentional scroll. Keep the original fixture unchanged. This report does not cover the near-end case.

## Combined candidate: Restore

The [combined position test](https://jelllybean6.github.io/vaul/lab/ios-6/#position) uses the revised sheet with 6 px top corners, 5% backdrop and a light edge. Both strategies share that design. The [keyboard workspace](https://jelllybean6.github.io/vaul/lab/ios-6/#keyboard) also offers desktop width, opacity and duration controls. Restore is preselected in both. The older builds remain controls; the package does not enable the experimental hook by default.

The internal hook lives beneath Root but outside the portal. It records the position before focus, requires a focused editor and a visual height loss over 60 CSS px, then waits for blur, viewport height recovery and return of the visual offset. It rechecks on the next animation frame before correcting a remaining displacement once. It can outlive Content when the user closes the drawer first. No continuous scroll enforcement, guessed keyboard height, fixed delay or intervention during an active drag.

Scope: iOS/iPadOS modal with native input handling, no body fixation and VisualViewport. Ignore zoom, width changes, navigation and interrupted sessions. A viewport that never regains its previous height, a keyboard that hides without blur, or a later browser scroll may leave a residual. Verify on hardware. In particular, look for visible background movement at the instant of recovery.

1. In Long, choose Middle once, then open. Dismiss the system keyboard three times without closing the drawer. Delta and Residual should each return to zero after recovery. Current Y should equal Initial Y, not necessarily zero.
2. Repeat at Top and Near end. Try Done and swipe dismissal with the keyboard still visible. Check the field and button remain usable.
3. Close, select Native, choose the same starting point and repeat as a control. Export once. For corrected cycles, beforeRestoreY and afterRestoreY record the actual document position around the correction. Compare the later event samples to detect a second movement.

Synthetic WebKit checks reproduced seven 261 px displacements and three 301 px displacements with zero final delta after each recovery. Separate tests cover closing before recovery, interrupted sessions and the uncorrected control. These are simulated signals, not a physical acceptance result.

## Observation

On an iPhone 17 Pro in Safari, the modal prevented manual scrolling of the background. The document nevertheless changed position when the keyboard appeared and disappeared. These are different behaviors. In the device report, more than 20 repeats did not reveal further net displacement on the short page.

The original comparison (revision 461e6756a7e0, attempt 9) started at Y = 0. The first focus reached 261 CSS px. After dismissal the visible height returned to 714 px, but the page remained at Y = 225. A second cycle went from 225 to 486 and back to 225. The drawer closed at 225. A WebKit layout check at 402 × 714 found a document height of 939, leaving exactly 225 px of normal scroll range. The original device export did not measure the maximum. A boundary effect is plausible but not proven.

| Before opening | After closing |
| --- | --- |
| ![Lab header and Native selection at the top](native-before.png) | ![Native selection near the top; header now out of view](native-after.png) |

Matched crops of the device recording at 65.5 s and 72.5 s. Only the Lab interface is included. No source video or raw report is published.

## Decision record

| Prior mode | Finding on this device |
| --- | --- |
| Original | Abrupt repositioning remained visible. |
| A | Filtering inconsistent viewport samples helped a synthetic sequence, not enough on device. |
| B | Deferring iOS scroll correction still showed overshoot. |
| A+B | Combining the two did not remove the overshoot. |
| Native | Preferred motion. Retain as the reference, not a new default. |

Original and A are video observations only; the ten-run export retained attempts 3–12. The [comparison](https://jelllybean6.github.io/vaul/lab/ios-3/#keyboard) remains available. Native turns off Vaul input repositioning and its associated scroll hook. The Lab also keeps noBodyStyles enabled. Radix modal behavior remains in place. This does not establish behavior in every consumer layout.

## Original controlled test (ios-4)

Open the build directly with the fragment `#position`. Use the phone in portrait at normal zoom without an external keyboard. Both lengths use the same fixed launcher, ruler, input, Native policy and 500 ms drawer. Only ruler height changes: Short = 1.32 and Long = 6 times the window height measured on load. The height does not follow the keyboard. This is a new fixture, not a pixel replica of the old page.

1. Check Short at Top for two cycles as a control. Select Long, then Top. Wait for the position to stabilize.
2. A: Open once. Tap the input and dismiss the keyboard using the system control ten times. Do not use the form's Done button here: it closes the drawer.
3. B: Close, choose Top once, then repeat ten opens. Focus and close the drawer with the keyboard visible. Let the viewport recover before reopening. Do not reposition between repeats.
4. C and D: Start once at Middle, then once at Near end (60 px of headroom). Repeat A from each. Note the actual initial Y, since browser chrome may change the available range.
5. Export once after recovery, before reloading. Record the screen using only synthetic input. If a cycle has not recovered, keep the report and note that fact.

## Reading the measurements

The inspector shows CSS pixels. Initial Y is sampled before opening. Current Y and Delta are live, including deliberate moves after close. Max scroll is document height minus root client height, not a clamp on Safari's temporary keyboard pan. Use the stored cycle endpoints, not later manual jumps, to compare attempts.

Schema 3 retains up to 100 attempts, 500 recent events per attempt, and separate cycle summaries for each retained attempt. Each measurement contains the initial geometry and a list of cycles. A focused field with a visible height loss over 60 px suggests a keyboard. Recovery is the first sample within 1 px of the initial visible height or higher, including after drawer close. Residual is end Y minus cycle start Y; totalDelta is end Y minus attempt start Y. Null means recovery has not been observed. Late movements are visible in the event log. These are estimates, not a native keyboard API. Zoom, rotation, toolbar changes and missing viewport signals can invalidate a run.

If the first residual is positive and later ones are zero with ample remaining range, investigate a one-time shift. If several are positive and totalDelta grows, investigate accumulation. If only the near-end result differs, compare remaining range. No automatic position correction, body lock change or release decision belongs in this experiment.
