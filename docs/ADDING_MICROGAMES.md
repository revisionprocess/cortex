# Adding a microgame

Each microgame is one self-contained object passed to `CORTEX.register(...)`. The engine handles timing, scoring, difficulty, feedback, streaks, review and storage. A microgame only has to **generate** a challenge and, optionally, **render** it.

## 1. Choose a file

Add the microgame to the category file (`js/games/<category>.js`), or create a new file and add a `<script>` tag for it in `index.html` after `js/core/engine.js`. Also add the file to the list at the top of `tests/validate.js`.

## 2. Multiple-choice microgames (the simplest kind)

```js
(function () {
  'use strict';
  const C = window.CORTEX;

  C.register({
    id: 'double-it',               // unique id
    category: 'fluid',             // verbal | spatial | fluid | memory | speed
    name: 'Double It',             // shown above the challenge and in the round intro
    instruction: 'What is twice this number?',
    generate(rng, level, state) {
      // rng   : seeded RNG — ALWAYS use it, never Math.random (Daily Challenge depends on it)
      // level : 1–10 difficulty
      // state : per-session scratch object for this microgame (e.g. avoid repeats)
      const n = rng.int(2, 5 * level);
      const answer = 2 * n;
      return C.choice(rng, String(answer), [String(answer + 1), String(answer - 2), String(n)], {
        prompt: '<div class="q-word">' + n + '</div>',
        layout: 'grid',                       // list | grid | tiles | row
        explanation: n + ' × 2 = ' + answer + '.',
      });
    },
  });
})();
```

`C.choice(rng, correct, distractors, extra)` shuffles the options, works out the answer index, and **throws if two options are identical**. The engine catches the error and generates a new challenge, so a rare bad draw is never shown.

Options can be plain strings, which are HTML-escaped, or `{ key, html }` objects for visual options such as SVG shapes. `key` decides whether two options count as the same, so make it describe what the option *means* (for example, a canonical cell list), not how it is drawn.

### Optional fields on a choice challenge
| Field | Purpose |
|---|---|
| `study: { html, ms }` | Shows `html` for `ms` milliseconds of active time, then hides it and shows the question. Used by Object Memory. |
| `reviewPrompt` | HTML shown in the review screen instead of `prompt`, for example to include the hidden study material. |

## 3. Custom interactive microgames

Return `kind: 'custom'` from `generate` and add a `mount(stage, challenge, api)` function:

```js
C.register({
  id: 'tap-red', category: 'speed', name: 'Tap Red', instruction: 'Tap the red square.',
  generate(rng, level) {
    const n = 4 + level;
    return { kind: 'custom', n, target: rng.int(0, n - 1), k: n,
             rt: { fast: 500, slow: 2000 },     // required for speed games
             explanation: 'The red square was the target.' };
  },
  mount(stage, ch, api) {
    stage.innerHTML = '...buttons...';
    api.markStart();                       // response time starts now
    // on input:
    // api.submit(isCorrect, { given: 'html/text', correct: 'html/text' });
  },
});
```

**The `api` object:**

| Method | Description |
|---|---|
| `api.markStart()` | Starts the response-time measurement. Call it when the player can first respond; for memory games, that is when the recall stage begins. |
| `api.submit(correct, review)` | Ends the challenge. Only the first call counts. `review.given` and `review.correct` appear on the review screen. |
| `api.after(ms, fn)` | A pause-aware timer that counts only active time. Use it instead of `setTimeout` for study phases. It is cancelled automatically when the challenge ends. |
| `api.onKey(fn)` | Keyboard handler for this challenge (receives `KeyboardEvent`). |
| `api.tap()` | Plays the tap sound. |
| `api.level`, `api.practice` | The current level, and whether this is Practice mode. |

**Fields the scoring system reads from the challenge:**

| Field | Meaning |
|---|---|
| `k` | Number of possible responses. Sets the wrong-answer penalty, so guessing never pays. Use `options.length` for choice-like games, the cell count for tap grids, and 10 for keypads. |
| `rt: { fast, slow }` | Reference response times in ms. **Required in the speed category** and ignored elsewhere. |
| `explanation` | Required. Shown in review and in Practice. |

## 4. Rules for generated puzzles

1. **Use only `rng`.** Never call `Math.random()` in a generator.
2. **Exactly one correct answer.** Check uniqueness by construction or brute force, as the Deduction game does over every ordering. Compare options by what they mean, not how they look; for example, Missing Piece compares rotation- and mirror-invariant keys.
3. **Scale difficulty by complexity**, not mainly by time limit: more elements, more rules, closer distractors, mental manipulation.
4. **Throw on a bad draw.** The engine retries up to 30 times.
5. **Keep it fast to read.** One short instruction, big touch targets (≥ 48 px), no scrolling.
6. Use `C.byLevel([...10 values], level)` for per-level tables, `C.glyph(shape, x, y, size, {fill, rot})` and `C.svg(w, h, content)` for figures, and `C.Poly` for polyomino work.

## 5. Validate

```bash
node tests/validate.js
```

This generates 300 challenges at each of the 10 levels for every microgame and fails on duplicate options, an invalid answer index, a missing explanation, a missing `rt` in a speed game, or a generator failure rate above 2%. Add deeper checks for your game in its `deep()` section.
