# The Cognitive Score (CS)

The CS runs from **0 to 1,000**. Each of the five categories contributes **0–200**. The formula is deterministic: the same answers always produce the same score, whatever your play history.

All constants live in `C.Scoring` in `js/core/engine.js`, so playtesting can tune them in one place.

## 1. Points for each answer

For each answer at difficulty level `L` (1–10):

```
correct:  points = L × speedFactor
wrong:    points = −L × clamp(1.5 / (k − 1), 0.25, 1.5)
skipped:  points = −0.4 × (the wrong-answer penalty above)
```

- **Skipping costs less than a wrong answer.** A skip (the SKIP button in the top right, or the `S` key) costs 40% of what a wrong answer at the same level would (`C.Scoring.skipFactor`). Skips are **not** counted as errors for accuracy, but they reset the streak and the "2 correct in a row" level-up run. They never lower the level.
- **Harder questions are worth more.** A level-8 answer earns 8× a level-1 answer.
- **`k`** is the number of possible responses: 4 for a four-option question, 2 for Same/Different, 36 for a 6×6 tap grid, and 10 for keypad recall. The penalty is set so that **random guessing always loses points on average**. With 4 options, the expected value of a guess is `L/4 − (3/4)(L/2) = −L/8`.
- **`speedFactor`** is **1.0 in every category except Processing Speed**. In the reasoning categories, speed is rewarded only because you finish more questions in 60 s; a slow, careful answer earns full points.
- In **Processing Speed**, every challenge declares reference times `fast` and `slow`, which grow with grid size and complexity:
  ```
  speedFactor = 0.5 + clamp((slow − rt) / (slow − fast), 0, 1)     // 0.5 … 1.5
  ```
  A correct answer at or under `fast` earns 1.5×. One at or over `slow` still earns 0.5×.

Response time (`rt`) is measured in *active* time from the moment the challenge can be answered. For memory games, that is when the recall stage starts, not the study stage.

## 2. Category score

```
P            = max(0, Σ answer points)
performance  = min(1, P / target[category])
accuracy     = correct / (correct + wrong)          (skips excluded; 0 if no answers)
confidence   = min(1, correct / 6)                  (accuracy only counts once you have ≥ 6 correct)
category CS  = round(200 × (0.8 × performance + 0.2 × accuracy × confidence))
```

| Category | Target points in 60 s |
|---|---|
| Verbal | 90 |
| Spatial | 65 |
| Fluid | 50 |
| Memory | 52 |
| Speed | 280 |

The targets reflect how many challenges an excellent player can finish in 60 seconds: memory and fluid challenges take far longer than speed challenges. Reaching the target scores the full 80% performance component. Practice rounds last 120 s, so their targets are scaled by `duration / 60 s`.

**Total CS** = sum of the five category scores.

## 3. Why scores are fair between sessions

- **Every official session starts every category at level 1.** Earlier sessions never change your starting point.
- The adaptive system (see below) moves at the same rate for everyone, so the same answers always produce the same level path and the same score.
- **Time spent on instructions, the 3-2-1 countdown, the answer animation (≤ 1 s) and pauses is never counted.** The clock uses `performance.now()` and accumulates only active time, so frame drops, background tabs and timer throttling cannot change the result.
- The Daily Challenge seeds its puzzles from the date, so players get comparable puzzle streams on the same day.
- Entertainment rewards (streaks, combos, achievements) are tracked separately and **never** affect the CS.

## 4. Adaptive difficulty (per category, levels 1–10)

- **Fast start:** each correct answer raises the level by 1 until your first mistake or until you reach level 5.
- **After that:** 2 correct answers in a row raise the level by 1.
- **Struggling:** 2 mistakes within your last 3 answers lower the level by 1.
- The level changes **what you have to work out**, not mainly the time limit. For example: longer sequences, larger grids, more shapes, extra rules in matrices, relative turns in navigation, more clues to chain in deduction, look-alike symbols, and task switching.

## 5. Calibration

`node tests/calibrate.js` simulates novice, average, strong and expert player profiles through the real difficulty and scoring code. Current output:

```
novice   ≈ 260
average  ≈ 420
strong   ≈ 605
expert   ≈ 800
```

200 in a category requires near-perfect accuracy at high difficulty for the whole minute. To recalibrate from real playtests, record raw `points` per category (stored in each session's results), and set each target to roughly the 95th percentile of strong players.
