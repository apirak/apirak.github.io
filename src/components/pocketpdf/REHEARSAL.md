# Rehearsal: Pocket PDF hero demo

Gold: `upload`. Kept: the file on the desktop with its measured grab offset, the drag image that rides with the arrow, the drop target that lights up, a caused reset. Changed: the window is Pocket PDF's own card (no title bar, round close and gear buttons, Light Tunnel background), shown whole with the file above it rather than bled off two edges, because the app's card has a control in every corner; the upload row became the app's Compressing view and its result tile; the reset is a click on Clear instead of Cmd+Z.

Beats: 1 grab the presentation (96.2 MB) off the desktop … 2 carry it over the pocket, "Release to compress" … 3 Compressing, 1 to 27 pages, background slows and dims … payoff "96.2 MB → 20 MB, Ready", held 3s, background stopped … Clear returns to "Drop PDFs here". Loop about 11.5s.

Data: one real run of the app (`step-compress.jpeg`, `step-result.jpeg`): 27 pages, 96.2 MB → 20 MB, preset Balanced. The file name is shortened from the screenshot's (the speaker's name is left out).

Captured: on the real landing page (`/pocketpdf`, `.hero-demo`) at 1280 (wide design, 528 × 492) and 390 (compact design, 358 × 478): full loop, `--states`, `--reduced` poster, the drag, drop and done beats, a run with WebGL unavailable, and the hero with JavaScript disabled. Headless Chrome needed GPU flags for the WebGL background to draw.

Gate: `rehearsal passed (necessary, not sufficient: references/verify.md and the fresh eye in review.md still stand)` on the loop, `--states` and `--reduced`, at 1280 and at 390.

Film:
- `uneven gutters` (card 148px left, 28px right) → file moved above the card, one gutter on the card's sides and foot.
- `uneven padding` in the lit drop zone → content centered in the zone.
- `loose stack` name over "n / 27 pages" → the progress bar sits between them; the bar and its caption are now one block 6px under the name, the app's own spacing.
- `touching` on the two halves of the file name → stands: one name split in two so it shortens in the middle, as the app does.
- `handoff shift` on a title crossfade (390, 3.6px) → stands: centered titles of different widths crossfading.
- `near-empty frames` → stands: the idle card is the app's real first screen.
- Every run ends `inconclusive`: screenshots of a WebGL canvas stall the recorder, so some frames are over 27ms apart.

Review (fresh eye):
- Whole card with even margins → stands, see Gold.
- Beat 1 too quiet → larger slide on the desktop, size in strong ink.
- Payoff outweighed by the file name → sizes at 20px, name muted.
- Cursor parked mid-card while compressing → it waits by the footer.
- Carried name over "Release to compress" → the file is held higher on the pocket.
- Two views visible at once in a state change → the old view leaves before the new one arrives.
- Rolling page digits read as broken → plain tabular digits counting 1 to 27, as the app shows them.
- App-icon tile in the drop area → the app's borderless pocket artwork.
- End truncation of the name at 390 → middle truncation.
- The carried file crosses the card title for a moment → stands: the file starts above the card.

Assumptions: systemTeal and systemMint as their light sRGB values; the card is always in light appearance.

Unresolved: none known.

Not checked: a real phone or Safari and Firefox (only Chrome, desktop and emulated widths); frame rate on low-end phones; the app's pointer lean on the background is not ported; beats finer than about 100ms, because of the recorder stalls above.
