# Features and known limitations

## Completed

**Core loop**
- A 5 × 60 s scored session, with an untimed intro and a 3-2-1 countdown before each category.
- A pause-aware clock based on `performance.now()`. Switching tabs, locking the phone or opening the pause menu freezes the timer and hides the challenge.
- Answer animations pause the clock, so feedback never uses up play time.

**25 microgames (5 per category)**
| 01 Verbal | 02 Spatial | 03 Fluid | 04 Memory | 05 Speed |
|---|---|---|---|---|
| Analogies | Shape Rotation | Number Sequence | Sequence Recall | Odd Symbol |
| Opposites | Mirror Image | Visual Sequence | Reverse Recall | Number Search |
| Vocabulary | Missing Piece | Matrix (3×3) | Sort It (manipulation) | Rapid Compare |
| Odd One Out | Navigation (absolute → relative turns) | Deduction (brute-force verified) | Grid Memory | Symbol Code |
| Categorise | Cube Folding (all 11 nets, folded in 3-D) | Balance | Object Memory | Quick Sort (task switching) |

- Verbal games draw from a curated bank of 46 analogies, 50 antonym sets, 50 definitions and 32 word categories, sorted into five difficulty tiers. Items do not repeat within a session.
- Every other microgame is generated procedurally, with its answer verified by construction or brute force.
- `tests/validate.js` checks 75,000 generated challenges.

**Systems**
- Adaptive difficulty per category over 10 levels: a fast-start ramp, +1 after 2 correct in a row, −1 after 2 misses in the last 3.
- Cognitive Score: up to 200 per category and 1,000 in total. It rewards difficulty, accuracy and volume, applies a speed factor only in Processing Speed, and penalizes guessing. See `SCORING.md`.
- Skip button (top right, or the `S` key): moves straight to the next challenge for 40% of a wrong answer's penalty. It doesn't count against accuracy, resets the streak, and is listed in the review. On multiple-choice questions it briefly shows the correct option; in Practice it shows the explanation.
- Modes: Daily Challenge (seeded by date), Quick Play, Practice (any category, any starting level, explanations after mistakes, records untouched), Progress, and Settings.
- Results screen: an animated score reveal, a five-axis radar chart (with the previous session overlaid), category bars, accuracy, correct and incorrect counts, average response time, highest level, best streak, strongest and weakest category, comparisons with your previous session and personal best, constructive feedback, newly unlocked achievements, and a review of every mistake with its explanation.
- Progress screen: personal best, average, session count, day streak, score history graph, a trend graph for each category, statistics, 16 achievements, and recent sessions.
- Game feel: streak counter with bump animation, level-up and level-down toasts, ✓/✗ marks that do not rely on colour alone, a shake on wrong answers, a pulsing timer in the final 10 s, synthesized 8-bit sounds (Web Audio, no files), and a final count-up reveal.
- Settings: sound, reduced motion (the system setting is also respected), light/dark/system theme, and reset data.
- Layout: built for iPhone portrait with safe-area insets and no scrolling or double-tap zoom during play. It also supports keyboard and desktop.

## Known limitations

- **Not a validated psychometric instrument.** Score targets were set with a simulated player model (`tests/calibrate.js`), not real-player data. Expect to adjust `C.Scoring.targets` after playtesting.
- **Daily Challenge is comparable, not identical.** The puzzle stream is seeded by date, but adaptive difficulty means players at different levels see different puzzles from it.
- **The Daily Challenge date uses each player's local timezone.** The first daily score is kept; replays count as normal sessions.
- **The verbal bank is English-only and finite.** Heavy daily players will eventually see repeated items across sessions; it does not repeat within a session. Expanding `js/data/verbal-bank.js` is the easiest improvement.
- **Odd Symbol uses system-font glyphs.** Look-alike pairs such as `b`/`d` and `6`/`9` were picked to stay distinct in common sans-serif fonts, but rendering can differ slightly across platforms.
- **Data is stored in one browser.** There is no sync or export. Clearing site data or using private browsing erases progress; if `localStorage` is unavailable, progress lasts only for the session.
- **Audio starts after the first tap**, a browser requirement. iOS also mutes Web Audio when the ringer switch is silent.
- **No offline service worker.** The game needs no network once loaded, but a cold start without connectivity requires the files to be cached or saved locally.
