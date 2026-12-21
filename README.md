# CORTEX

**Five minutes. Five abilities. One score.**

▶ **Play now:** https://revisionprocess.github.io/cortex/

CORTEX is a browser-based cognitive arcade game. A session is five 60-second rounds, one for each ability: Verbal Comprehension, Visual-Spatial Reasoning, Fluid Reasoning, Working Memory and Processing Speed. Each round mixes five fast microgames whose difficulty adapts to how you are doing, and the session ends with a **Cognitive Score (CS)** out of 1,000.

> The Cognitive Score is a game-specific performance measure inspired by cognitive assessments. It is **not** a clinical IQ score or a scientifically validated intelligence test.

- Pure HTML, CSS and JavaScript. No build step, no frameworks, no APIs, no backend.
- Runs entirely offline once loaded. Progress is saved in `localStorage`.
- Made for portrait iPhone screens; also works with a mouse and keyboard on desktop.
- 25 procedurally generated or bank-driven microgames, 5 per category.

---

## Launching the game

### Option 1: open the file
Double-click `index.html`. All scripts are plain `<script>` tags (not ES modules), so the game also works from `file://`.

### Option 2: local web server (recommended)
```bash
cd cortex
python3 -m http.server 8000
```
Then open <http://localhost:8000>. To test on a phone on the same Wi-Fi network, open `http://<your-computer-ip>:8000`.

### Developer shortcut
Add `?dur=8` to the URL to make each category last 8 seconds instead of 60, for quick testing (for example `http://localhost:8000/?dur=8`).

---

## Deploying to GitHub Pages

1. Create a new GitHub repository, for example `cortex`.
2. Copy the contents of this folder (including the empty `.nojekyll` file) into the repository root and push it:
   ```bash
   git init
   git add .
   git commit -m "CORTEX"
   git branch -M main
   git remote add origin https://github.com/<you>/cortex.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose **main** and **/ (root)**, then click **Save**.
5. After a minute the game is live at `https://<you>.github.io/cortex/`.

**This repository:** the live site publishes from the `gh-pages` branch. The workflow in `.github/workflows/sync-pages.yml` copies `main` onto `gh-pages` after every push, so pushing to `main` updates the site within a couple of minutes.

All paths are relative, so the game also works from a sub-folder or a custom domain. `.nojekyll` stops GitHub from running Jekyll on the files.

**Tip for iPhone:** open the site in Safari, then choose **Share → Add to Home Screen** to play full-screen.

---

## How to play

| Mode | What it is |
|---|---|
| **Daily Challenge** | The main mode. A full 5-minute session whose puzzles come from the date, so everyone gets the same set each day. Your first score of the day is kept as your daily result. |
| **Start Game (Quick Play)** | A full 5-minute session with random puzzles. Play as often as you like. |
| **Practice** | Two minutes on one category, from any starting level (1–10). You see an explanation after every mistake, and the timer pauses while you read it. Practice never touches your official records. |
| **Progress** | Personal best, average, session count, day streak, score history graph, a graph for each category, statistics and achievements. |
| **Settings** | Sound, reduced motion, light/dark/system appearance, and reset local data. |

**Controls:** tap or click. Keys `1`–`6` pick answers, `0`–`9` type on the keypad, `←` / `→` (or `A` / `L`) answer two-choice games, `Enter` / `Space` start a round, `S` skips, and `Esc` pauses.

**Skipping:** the **SKIP »** button in the top right moves you straight to the next challenge. A skip costs 40% of a wrong answer's penalty and doesn't lower your accuracy, but it ends your streak. Skipped questions show up in the review with the answer and an explanation.

The timer stops when you pause, switch tabs or lock the phone. The challenge is hidden while paused, so pausing never helps your score.

---

## Project structure

```
cortex/
├── index.html              App shell; loads every script in order
├── .nojekyll               Tells GitHub Pages to serve files as-is
├── assets/icon.svg         Favicon / home-screen icon
├── css/style.css           All styling (Swiss-minimal, light/dark, reduced motion)
├── js/
│   ├── core/util.js        Namespace, config, categories, seeded RNG, registry, SVG glyphs
│   ├── core/engine.js      Clock, adaptive difficulty, scoring, storage, achievements, sound
│   ├── data/verbal-bank.js Curated verbal question bank
│   ├── games/verbal.js     01 Analogies, Opposites, Vocabulary, Odd One Out, Categorise
│   ├── games/spatial.js    02 Shape Rotation, Mirror Image, Missing Piece, Navigation, Cube Folding
│   ├── games/fluid.js      03 Number Sequence, Visual Sequence, Matrix, Deduction, Balance
│   ├── games/memory.js     04 Sequence Recall, Reverse Recall, Sort It, Grid Memory, Object Memory
│   ├── games/speed.js      05 Odd Symbol, Number Search, Rapid Compare, Symbol Code, Quick Sort
│   ├── ui/charts.js        SVG radar and line charts
│   └── app.js              Screens, session loop, results, progress, settings
├── tests/
│   ├── validate.js         Generates 75,000 challenges and checks every one (node)
│   ├── calibrate.js        Simulates player profiles to tune the scoring targets (node)
│   └── smoke.js            Plays a full session in headless Chromium (Playwright)
└── docs/
    ├── SCORING.md          The Cognitive Score formula
    ├── ADDING_MICROGAMES.md How to add or change microgames
    └── FEATURES.md         Completed features and known limitations
```

To rename the game, change `C.config.title` and `tagline` in `js/core/util.js`, plus the `<title>` in `index.html`.

---

## Testing

```bash
node tests/validate.js          # 300 challenges × 10 levels × 25 games
node tests/calibrate.js         # score spread for novice → expert profiles
python3 -m http.server 8123 &   # then:
node tests/smoke.js             # needs Playwright + Chromium
```

`validate.js` also checks the verbal bank: no word appears in two categories, options are never duplicated, and the cube-net enumerator finds exactly 11 nets.

See [docs/SCORING.md](docs/SCORING.md), [docs/ADDING_MICROGAMES.md](docs/ADDING_MICROGAMES.md) and [docs/FEATURES.md](docs/FEATURES.md).
