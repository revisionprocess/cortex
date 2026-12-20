/* CORTEX — application controller: screens, session loop, results. */
(function () {
  'use strict';
  const C = window.CORTEX;
  const St = C.Store;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const reduced = () => document.documentElement.classList.contains('reduced');

  let S = null; // current session
  let R = null; // current category run
  let raf = 0;

  /* ================= Settings / theme ================= */
  function applySettings() {
    const s = St.data.settings;
    document.documentElement.dataset.theme = s.theme;
    const sysReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.toggle('reduced', !!s.reducedMotion || sysReduce);
  }

  /* ================= Screen helper ================= */
  function show(id, html) {
    const el = document.getElementById(id);
    if (html != null) el.innerHTML = html;
    $$('.screen').forEach((s) => s.classList.toggle('active', s === el));
    document.body.dataset.screen = id;
    document.body.classList.toggle('playing', id === 'scr-game');
    el.scrollTop = 0;
    window.scrollTo(0, 0);
    const focus = $('[autofocus]', el) || $('h1, h2', el);
    if (focus && !('ontouchstart' in window)) focus.focus({ preventScroll: true });
    return el;
  }
  function setCat(cat) {
    if (cat) document.body.dataset.cat = cat; else delete document.body.dataset.cat;
  }
  const bars = () => '<div class="bars" aria-hidden="true">' + C.categories.map((c) => '<i style="background:var(--c-' + c.id + ')"></i>').join('') + '</div>';

  /* ================= Home ================= */
  function home() {
    stopLoop(); S = null; R = null; setCat(null);
    document.body.classList.remove('paused');
    const best = St.best();
    const today = C.dayKey();
    const daily = St.data.daily[today];
    const streak = St.dayStreak();
    show('scr-home',
      '<header class="home-head">' + bars() +
      '<h1 class="title" tabindex="-1">' + C.esc(C.config.title) + '</h1>' +
      '<p class="tag">' + C.esc(C.config.tagline) + '</p></header>' +
      '<div class="pb-card"><div><div class="eyebrow">Personal best</div><div class="pb-val">' + (best || '—') + '<small>/1000</small></div></div>' +
      '<div class="pb-side"><div class="eyebrow">Day streak</div><div class="pb-streak">' + streak + '</div></div></div>' +
      '<nav class="menu">' +
      '<button class="btn btn-primary" data-act="daily"><span>Daily Challenge</span><small>' + (daily != null ? 'Today: ' + daily + ' CS · play again' : fmtDate(Date.now()) + ' · same puzzles for everyone') + '</small></button>' +
      '<button class="btn" data-act="quick"><span>Start Game</span><small>Quick Play · 5 minutes</small></button>' +
      '<div class="menu-row">' +
      '<button class="btn btn-sq" data-act="practice"><span>Practice</span></button>' +
      '<button class="btn btn-sq" data-act="progress"><span>Progress</span></button>' +
      '<button class="btn btn-sq" data-act="settings"><span>Settings</span></button></div></nav>' +
      '<footer class="foot">5 categories × 60 s · Score out of 1,000<br><span class="muted">A game, not a clinical IQ test.</span></footer>');
    bindActs($('#scr-home'));
  }

  function bindActs(root) {
    $$('[data-act]', root).forEach((b) => b.addEventListener('click', () => {
      C.Sound.unlock();
      const a = b.dataset.act;
      if (a === 'daily') startSession('daily');
      else if (a === 'quick') startSession('quick');
      else if (a === 'practice') practiceMenu();
      else if (a === 'progress') progress();
      else if (a === 'settings') settings();
      else if (a === 'home') home();
    }));
  }

  /* ================= Session ================= */
  function startSession(mode, opts) {
    opts = opts || {};
    const seed = mode === 'daily' ? C.hash('cortex-daily-' + C.dayKey()) : (Math.floor(Math.random() * 4294967296) ^ Date.now()) >>> 0;
    S = {
      mode, seed,
      cats: mode === 'practice' ? [opts.cat] : C.categories.map((c) => c.id),
      ci: 0,
      duration: mode === 'practice' ? C.config.practiceDuration : C.config.categoryDuration,
      startLevel: opts.level || 1,
      results: {}, answers: {}, review: [],
      streak: 0, bestStreak: 0,
    };
    intro();
  }

  function intro() {
    const catId = S.cats[S.ci];
    const cat = C.cat(catId);
    setCat(catId);
    const games = C.gamesFor(catId);
    const secs = Math.round(S.duration / 1000);
    show('scr-intro',
      '<div class="intro">' +
      (S.mode !== 'practice' ? '<div class="seg-progress">' + C.categories.map((c, i) => '<i class="' + (i < S.ci ? 'done' : i === S.ci ? 'now' : '') + '" style="--col:var(--c-' + c.id + ')"></i>').join('') + '</div>' : '') +
      '<div class="intro-num">' + cat.num + '</div>' +
      '<h2 class="intro-name" tabindex="-1">' + cat.name + '</h2>' +
      '<p class="intro-blurb">' + cat.blurb + '</p>' +
      '<ul class="intro-games">' + games.map((g) => '<li><b>' + g.name + '</b><span>' + g.instruction + '</span></li>').join('') + '</ul>' +
      '<p class="intro-note">' + secs + ' seconds. Answer as many as you can — accuracy beats guessing. Difficulty adapts as you go.' + (S.mode === 'practice' ? ' Practice shows an explanation after each mistake.' : '') + '</p>' +
      '<button class="btn btn-primary btn-go" id="go" autofocus><span>Ready</span><small>Tap, Enter or Space</small></button>' +
      '<button class="btn-link" data-act="home">Quit to menu</button></div>');
    bindActs($('#scr-intro'));
    $('#go').addEventListener('click', () => { C.Sound.unlock(); countdown(runCategory); });
  }

  function countdown(done) {
    const ov = $('#overlay');
    ov.className = 'overlay countdown show';
    let n = 3;
    const step = () => {
      if (n === 0) {
        ov.innerHTML = '<div class="cd-num go">GO</div>'; C.Sound.play('go');
        setTimeout(() => { ov.className = 'overlay'; ov.innerHTML = ''; done(); }, reduced() ? 250 : 420);
        return;
      }
      ov.innerHTML = '<div class="cd-num">' + n + '</div>'; C.Sound.play('tick');
      n--;
      setTimeout(step, reduced() ? 450 : 650);
    };
    step();
  }

  /* ================= Category run ================= */
  function runCategory() {
    const catId = S.cats[S.ci];
    R = {
      cat: catId,
      clock: new C.Clock(),
      diff: new C.Difficulty(S.startLevel),
      rng: C.RNG((S.seed ^ C.hash(catId)) >>> 0),
      states: {},
      holds: new Set(),
      answers: [],
      lastGame: null,
      token: 0,
      ch: null,
      keyHandler: null,
      ended: false,
    };
    S.answers[catId] = R.answers;
    document.body.classList.remove('paused');
    renderPlayShell();
    R.clock.start();
    nextChallenge();
    loop();
  }

  function hold(reason) { if (!R) return; R.holds.add(reason); R.clock.pause(); document.body.classList.toggle('paused', R.holds.has('user')); }
  function release(reason) {
    if (!R) return;
    R.holds.delete(reason);
    document.body.classList.toggle('paused', R.holds.has('user'));
    if (!R.holds.size && !R.ended) R.clock.start();
  }

  function renderPlayShell() {
    const cat = C.cat(R.cat);
    show('scr-game',
      '<div class="hud">' +
      '<div class="hud-top"><div class="hud-cat"><span class="hud-num">' + cat.num + '</span>' + cat.short + '</div>' +
      '<div class="hud-time" id="time">' + Math.ceil(S.duration / 1000) + '</div>' +
      '<button class="hud-skip" id="skip" aria-label="Skip question (S)" title="Skip (S)">SKIP<span aria-hidden="true">»</span></button>' +
      '<button class="hud-pause" id="pause" aria-label="Pause">II</button></div>' +
      '<div class="timebar"><i id="timebar"></i></div>' +
      (S.mode !== 'practice' ? '<div class="seg-progress small">' + C.categories.map((c, i) => '<i class="' + (i < S.ci ? 'done' : '') + '" style="--col:var(--c-' + c.id + ')">' + (i === S.ci ? '<b id="segfill"></b>' : '') + '</i>').join('') + '</div>' : '') +
      '<div class="hud-meta"><div class="lv" id="lv"></div><div class="streak" id="streak"></div></div></div>' +
      '<div class="play" id="play">' +
      '<div class="ch-head"><span class="ch-name" id="chname"></span><span class="ch-inst" id="chinst"></span></div>' +
      '<div class="stage" id="stage"></div>' +
      '<div class="opts" id="opts"></div>' +
      '<div class="fb-mark" id="fbmark" aria-live="polite"></div>' +
      '<div class="toast" id="toast"></div></div>');
    $('#pause').addEventListener('click', () => userPause());
    $('#skip').addEventListener('click', () => skipChallenge());
    updateHud();
  }

  function updateHud() {
    if (!R) return;
    const L = R.diff.level;
    $('#lv').innerHTML = '<span>LV ' + L + '</span><span class="pips">' + C.range(10).map((i) => '<i class="' + (i < L ? 'on' : '') + '"></i>').join('') + '</span>';
    const st = $('#streak');
    st.innerHTML = S.streak >= 2 ? '<span class="streak-n">' + S.streak + '</span> STREAK' : '<span class="muted">STREAK</span> 0';
    st.classList.toggle('hot', S.streak >= 5);
  }

  function loop() {
    stopLoop();
    const frame = () => {
      if (!R) return;
      R.clock.tick();
      const e = R.clock.elapsed();
      const left = Math.max(0, S.duration - e);
      const t = $('#time');
      if (t) {
        const secs = Math.ceil(left / 1000);
        if (t.textContent !== String(secs)) t.textContent = secs;
        t.classList.toggle('warn', left < 10000);
        $('#timebar').style.transform = 'scaleX(' + (left / S.duration) + ')';
        const sf = $('#segfill'); if (sf) sf.style.transform = 'scaleX(' + (1 - left / S.duration) + ')';
      }
      if (left <= 0 && !R.ended) { endCategory(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function pickGame() {
    const games = C.gamesFor(R.cat);
    const pool = games.length > 1 ? games.filter((g) => g.id !== R.lastGame) : games;
    return R.rng.pick(pool);
  }

  function nextChallenge() {
    if (!R || R.ended) return;
    R.clock.clearTimers();
    R.keyHandler = null;
    const level = R.diff.level;
    let g, ch;
    for (let tries = 0; tries < 30 && !ch; tries++) {
      g = pickGame();
      try { ch = g.generate(R.rng, level, (R.states[g.id] = R.states[g.id] || {})); } catch (e) { ch = null; }
    }
    if (!ch) { console.error('Could not generate a challenge'); return; }
    R.lastGame = g.id;
    ch.game = g; ch.level = level; ch.token = ++R.token; ch.t0 = null;
    R.ch = ch;
    $('#chname').textContent = g.name;
    $('#chinst').textContent = g.instruction;
    const play = $('#play');
    play.classList.remove('fb-ok', 'fb-bad', 'fb-skip');
    $('#fbmark').classList.remove('pop');
    $('#toast').classList.remove('show');
    play.classList.toggle('custom', ch.kind === 'custom');
    const stage = $('#stage'), opts = $('#opts');
    stage.className = 'stage enter';
    stage.innerHTML = ''; opts.innerHTML = ''; opts.className = 'opts';
    void stage.offsetWidth; stage.classList.remove('enter');
    const api = makeApi(ch);
    if (ch.kind === 'custom') {
      g.mount(stage, ch, api);
    } else if (ch.study) {
      stage.innerHTML = ch.study.html + '<div class="study-bar"><i style="--dur:' + ch.study.ms + 'ms"></i></div>';
      api.after(ch.study.ms, () => renderChoice(ch, api));
    } else renderChoice(ch, api);
  }

  function makeApi(ch) {
    const tok = ch.token;
    const live = () => R && R.ch && R.ch.token === tok && !ch.resolved;
    return {
      level: ch.level,
      practice: S.mode === 'practice',
      after: (ms, fn) => R.clock.after(ms, () => { if (live()) fn(); }),
      markStart: () => { if (live()) ch.t0 = R.clock.elapsed(); },
      submit: (correct, review) => { if (live()) resolve(ch, !!correct, review || {}); },
      onKey: (fn) => { if (live()) R.keyHandler = fn; },
      tap: () => C.Sound.play('tap'),
    };
  }

  function renderChoice(ch, api) {
    const stage = $('#stage'), opts = $('#opts');
    stage.innerHTML = ch.prompt;
    opts.className = 'opts layout-' + (ch.layout || 'list') + ' n' + ch.options.length;
    opts.innerHTML = ch.options.map((o, i) => '<button class="opt" data-i="' + i + '"><span class="opt-k">' + (i + 1) + '</span><span class="opt-v">' + o + '</span></button>').join('');
    $$('.opt', opts).forEach((b) => b.addEventListener('click', () => choose(+b.dataset.i)));
    const choose = (i) => {
      if (ch.resolved) return;
      const bs = $$('.opt', opts);
      const ok = i === ch.answer;
      bs[i].classList.add(ok ? 'is-correct' : 'is-wrong');
      if (!ok) bs[ch.answer].classList.add('is-answer');
      api.submit(ok, { given: ch.options[i], correct: ch.options[ch.answer] });
    };
    api.onKey((e) => { const n = parseInt(e.key, 10); if (n >= 1 && n <= ch.options.length) choose(n - 1); });
    api.markStart();
  }

  /* Skip: moves on immediately. Costs Scoring.skipFactor × a wrong answer's penalty,
   * breaks the streak, and is not counted as an error for accuracy or level drops. */
  function skipChallenge() {
    if (!R || R.ended || !R.ch || R.ch.resolved || R.holds.size) return;
    const ch = R.ch;
    ch.resolved = true;
    R.keyHandler = null;
    R.clock.clearTimers();
    const now = R.clock.elapsed();
    const rt = Math.max(1, now - (ch.t0 == null ? now : ch.t0));
    R.answers.push({ skipped: true, correct: false, level: ch.level, rt, ref: ch.rt || null, k: ch.k || (ch.options ? ch.options.length : 4), game: ch.game.id });
    hold('feedback');
    S.streak = 0;
    R.diff.skip();
    const isChoice = ch.kind === 'choice' && ch.options;
    const correctHtml = isChoice ? ch.options[ch.answer] : '';
    S.review.push({
      cat: R.cat, game: ch.game.name, level: ch.level, skipped: true,
      question: ch.reviewPrompt || ch.prompt || '',
      given: 'Skipped', correct: correctHtml, explanation: ch.explanation || '',
    });
    C.Sound.play('skip');
    $('#play').classList.add('fb-skip');
    const mark = $('#fbmark');
    mark.innerHTML = '<span class="skip">»</span>';
    mark.classList.remove('pop'); void mark.offsetWidth; mark.classList.add('pop');
    toast('SKIPPED');
    // Show the answer on choice questions so a skip is still a learning moment.
    const opt = isChoice && document.querySelectorAll('#opts .opt')[ch.answer];
    if (opt) opt.classList.add('is-answer');
    updateHud();
    const proceed = () => {
      if (!R || R.ch !== ch) return;
      release('feedback');
      if (R.clock.elapsed() >= S.duration) endCategory(); else nextChallenge();
    };
    if (S.mode === 'practice') setTimeout(() => explainPanel(ch, { correct: correctHtml }, proceed, '» Skipped'), 250);
    else setTimeout(proceed, opt ? 450 : 220);
  }

  function resolve(ch, correct, review) {
    ch.resolved = true;
    R.keyHandler = null;
    const now = R.clock.elapsed();
    const rt = Math.max(1, now - (ch.t0 == null ? now : ch.t0));
    const ans = { correct, level: ch.level, rt, ref: ch.rt || null, k: ch.k || (ch.options ? ch.options.length : 4), game: ch.game.id };
    R.answers.push(ans);
    hold('feedback');
    const play = $('#play');
    const mark = $('#fbmark');
    if (correct) {
      S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
      C.Sound.play('correct', S.streak);
      play.classList.add('fb-ok');
      mark.innerHTML = '<span class="ok">✓</span>';
    } else {
      S.streak = 0;
      C.Sound.play('wrong');
      play.classList.add('fb-bad');
      mark.innerHTML = '<span class="bad">✗</span>';
      S.review.push({
        cat: R.cat, game: ch.game.name, level: ch.level,
        question: ch.reviewPrompt || ch.prompt || review.question || '',
        given: review.given != null ? review.given : '', correct: review.correct != null ? review.correct : '',
        explanation: ch.explanation || '',
      });
    }
    mark.classList.remove('pop'); void mark.offsetWidth; mark.classList.add('pop');
    const delta = R.diff.record(correct);
    if (delta > 0) { toast('LEVEL ' + R.diff.level + ' ▲'); C.Sound.play('up'); }
    else if (delta < 0) toast('LEVEL ' + R.diff.level + ' ▼');
    else if (correct && S.streak >= 3 && S.streak % 5 === 0) toast(S.streak + ' IN A ROW');
    updateHud();
    if (correct && S.streak >= 3) { const st = $('#streak'); st.classList.remove('bump'); void st.offsetWidth; st.classList.add('bump'); }

    const proceed = () => {
      if (!R || R.ch !== ch) return;
      release('feedback');
      if (R.clock.elapsed() >= S.duration) endCategory(); else nextChallenge();
    };
    if (!correct && S.mode === 'practice') {
      setTimeout(() => explainPanel(ch, review, proceed), 350);
    } else {
      const wait = correct ? (ch.kind === 'custom' && R.cat === 'memory' ? 420 : 260) : (ch.kind === 'custom' && R.cat === 'memory' ? 1000 : 700);
      setTimeout(proceed, reduced() ? Math.min(wait, 500) : wait);
    }
  }

  function explainPanel(ch, review, done, heading) {
    const p = document.createElement('div');
    p.className = 'explain';
    p.innerHTML = '<div class="explain-h">' + (heading || '✗ Not quite') + '</div>' +
      (review.correct ? '<div class="explain-ans"><span class="muted">Answer</span> <span class="ans-v">' + review.correct + '</span></div>' : '') +
      '<p>' + C.esc(ch.explanation || '') + '</p><button class="btn btn-primary" id="cont"><span>Continue</span></button>';
    $('#play').appendChild(p);
    const btn = $('#cont', p);
    btn.focus({ preventScroll: true });
    const go = () => { p.remove(); R && (R.keyHandler = null); done(); };
    btn.addEventListener('click', go);
    R.keyHandler = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  }

  function toast(text) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = text;
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }

  function endCategory() {
    if (!R || R.ended) return;
    R.ended = true;
    R.clock.pause();
    R.clock.clearTimers();
    R.keyHandler = null;
    stopLoop();
    const scale = S.duration / 60000;
    const res = C.Scoring.category(R.cat, R.answers, scale);
    res.maxLevel = Math.max(res.maxLevel, 0);
    res.reachedLevel = R.diff.max;
    S.results[R.cat] = res;
    C.Sound.play('end');
    const ov = $('#overlay');
    ov.className = 'overlay timeup show';
    ov.innerHTML = '<div class="tu"><div class="tu-big">TIME</div><div class="tu-sub">' + res.correct + ' correct · ' + res.wrong + ' wrong</div></div>';
    setTimeout(() => {
      ov.className = 'overlay'; ov.innerHTML = '';
      R = null;
      S.ci++;
      if (S.ci < S.cats.length) intro(); else finish();
    }, reduced() ? 900 : 1300);
  }

  /* ================= Pause ================= */
  function userPause() {
    if (!R || R.ended || R.holds.has('user')) return;
    hold('user');
    const ov = $('#overlay');
    ov.className = 'overlay pause show';
    ov.innerHTML = '<div class="pause-box"><div class="eyebrow">Paused</div><h2>Timer stopped</h2>' +
      '<p class="muted">The challenge is hidden while paused.</p>' +
      '<button class="btn btn-primary" id="resume" autofocus><span>Resume</span></button>' +
      '<button class="btn" id="quit"><span>Quit session</span><small>This session will not be saved</small></button></div>';
    $('#resume').focus({ preventScroll: true });
    $('#resume').addEventListener('click', () => { ov.className = 'overlay'; ov.innerHTML = ''; release('user'); });
    $('#quit').addEventListener('click', () => { ov.className = 'overlay'; ov.innerHTML = ''; home(); });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) userPause(); });
  window.addEventListener('pagehide', () => userPause());

  /* ================= Keyboard ================= */
  document.addEventListener('keydown', (e) => {
    const scr = document.body.dataset.screen;
    if (scr === 'scr-intro' && (e.key === 'Enter' || e.key === ' ') && !$('#overlay').classList.contains('show')) {
      e.preventDefault(); const go = $('#go'); if (go) go.click(); return;
    }
    if (scr !== 'scr-game' || !R) return;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (R.holds.has('user')) { const r = $('#resume'); if (r) r.click(); } else userPause(); return; }
    if (R.holds.has('user')) return;
    if ((e.key === 's' || e.key === 'S') && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); skipChallenge(); return; }
    if (R.keyHandler) R.keyHandler(e);
  });

  /* ================= Results ================= */
  function finish() {
    setCat(null);
    const cats = S.cats;
    let correct = 0, wrong = 0, skipped = 0, rtSum = 0, rtN = 0, maxLevel = 0;
    cats.forEach((c) => {
      const r = S.results[c];
      correct += r.correct; wrong += r.wrong; skipped += r.skipped; maxLevel = Math.max(maxLevel, r.maxLevel);
      S.answers[c].forEach((a) => { if (!a.skipped) { rtSum += a.rt; rtN++; } });
    });
    const rec = {
      id: Date.now().toString(36), date: new Date().toISOString(), day: C.dayKey(), mode: S.mode, seed: S.seed,
      total: cats.reduce((s, c) => s + S.results[c].score, 0),
      cats: {}, correct, wrong, skipped,
      accuracy: correct + wrong ? correct / (correct + wrong) : 0,
      avgRt: rtN ? Math.round(rtSum / rtN) : 0, maxLevel, bestStreak: S.bestStreak,
    };
    cats.forEach((c) => { const r = S.results[c]; rec.cats[c] = { score: r.score, correct: r.correct, wrong: r.wrong, skipped: r.skipped, accuracy: r.accuracy, avgRt: r.avgRt, maxLevel: r.maxLevel }; });

    if (S.mode === 'practice') {
      St.data.practice[cats[0]] = (St.data.practice[cats[0]] || 0) + 1;
      St.data.stats.practiceSessions++;
      St.save();
      const ach = C.checkAchievements(null, 0);
      return practiceResults(rec, ach);
    }
    const prev = St.last();
    const prevBest = St.best();
    const prevDailyCount = St.data.daily[rec.day];
    St.addSession(rec);
    const ach = C.checkAchievements(rec, prevBest);
    results(rec, prev, prevBest, ach, prevDailyCount != null);
  }

  function feedbackLines(rec) {
    const cats = C.categories.slice().sort((a, b) => rec.cats[b.id].score - rec.cats[a.id].score);
    const strong = cats[0], weak = cats[cats.length - 1];
    const lines = [];
    lines.push('Your strongest area this session was <b>' + strong.name + '</b>.');
    if (rec.cats[weak.id].score < rec.cats[strong.id].score) lines.push('<b>' + weak.name + '</b> has the most room to grow — a few Practice rounds there can help.');
    if (rec.accuracy < 0.65) lines.push('Wrong answers cost points, so when you are unsure it is worth taking an extra moment rather than guessing.');
    else if (rec.accuracy > 0.9) lines.push('Excellent accuracy. You could try answering a little faster to reach higher levels.');
    if (rec.cats.memory && rec.cats.memory.wrong > rec.cats.memory.correct) lines.push('Memory tip: say the digits to yourself in small groups (e.g. 3-3-2).');
    return { strong, weak, lines };
  }

  function results(rec, prev, prevBest, ach, dailyRepeat) {
    const fb = feedbackLines(rec);
    const isPB = rec.total > prevBest;
    const delta = (a, b) => { const d = a - b; return '<span class="delta ' + (d > 0 ? 'up' : d < 0 ? 'down' : '') + '">' + (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d) + '</span>'; };
    const scores = {}; C.categories.forEach((c) => { scores[c.id] = rec.cats[c.id].score; });
    const prevScores = prev ? (function () { const o = {}; C.categories.forEach((c) => { o[c.id] = prev.cats[c.id] ? prev.cats[c.id].score : 0; }); return o; })() : null;
    show('scr-results',
      '<div class="res">' +
      '<div class="eyebrow">' + (rec.mode === 'daily' ? 'Daily Challenge · ' + fmtDate(rec.date) + (dailyRepeat ? ' · replay' : '') : 'Quick Play') + '</div>' +
      '<div class="cs-label">Cognitive Score</div>' +
      '<div class="cs-big"><span id="cscount">0</span><small>/1000</small></div>' +
      '<div class="cs-tags">' + (isPB ? '<span class="tag-pb">★ New personal best</span>' : '') + '</div>' +
      '<div class="radar-wrap">' + C.Charts.radar(scores, prevScores) + (prevScores ? '<div class="legend"><i class="lg-now"></i>This session <i class="lg-prev"></i>Previous</div>' : '') + '</div>' +
      '<div class="cat-bars">' + C.categories.map((c, i) => {
        const r = rec.cats[c.id];
        return '<div class="cb" style="--col:var(--c-' + c.id + ');--d:' + (i * 120) + 'ms"><div class="cb-top"><span class="cb-name"><i></i>' + c.name + '</span><span class="cb-val"><b>' + r.score + '</b>/200</span></div>' +
          '<div class="cb-track"><div class="cb-fill" data-w="' + (r.score / 2) + '"></div></div>' +
          '<div class="cb-sub">' + r.correct + ' correct · ' + r.wrong + ' wrong' + (r.skipped ? ' · ' + r.skipped + ' skipped' : '') + ' · max level ' + r.maxLevel + (c.id === fb.strong.id ? ' · <b>strongest</b>' : c.id === fb.weak.id ? ' · focus area' : '') + '</div></div>';
      }).join('') + '</div>' +
      '<div class="stat-grid">' +
      stat('Accuracy', Math.round(rec.accuracy * 100) + '%') + stat('Correct', rec.correct) + stat('Incorrect', rec.wrong) +
      stat('Avg response', (rec.avgRt / 1000).toFixed(1) + 's') + stat('Skipped', rec.skipped) + stat('Highest level', rec.maxLevel) +
      '</div>' +
      '<div class="compare">' +
      '<div><span class="eyebrow">Previous session</span><b>' + (prev ? prev.total : '—') + '</b>' + (prev ? delta(rec.total, prev.total) : '') + '</div>' +
      '<div><span class="eyebrow">Personal best</span><b>' + Math.max(prevBest, rec.total) + '</b>' + (prevBest ? delta(rec.total, prevBest) : '') + '</div></div>' +
      '<div class="insight">' + fb.lines.map((l) => '<p>' + l + '</p>').join('') + '</div>' +
      (ach.length ? '<div class="ach-new"><div class="eyebrow">Achievements unlocked</div>' + ach.map((a) => '<div class="ach on"><b>★ ' + a.name + '</b><span>' + a.desc + '</span></div>').join('') + '</div>' : '') +
      '<div class="res-actions">' +
      '<button class="btn" id="review" ' + (S.review.length ? '' : 'disabled') + '><span>Review mistakes</span><small>' + S.review.length + ' to review, including skips</small></button>' +
      '<button class="btn btn-primary" id="again"><span>Play again</span><small>Quick Play</small></button>' +
      '<button class="btn-link" data-act="home">Menu</button></div>' +
      '<p class="disclaimer">The Cognitive Score is a game-specific performance measure inspired by cognitive assessments. It is not a scientifically validated intelligence test or a clinical IQ score.</p>' +
      '</div>');
    bindActs($('#scr-results'));
    $('#again').addEventListener('click', () => startSession('quick'));
    const sess = S;
    $('#review').addEventListener('click', () => review(sess, () => results(rec, prev, prevBest, [], dailyRepeat), true));
    reveal(rec.total, ach.length);
  }
  const stat = (k, v) => '<div class="stat"><span class="eyebrow">' + k + '</span><b>' + v + '</b></div>';

  function reveal(total, achN) {
    const el = $('#cscount');
    const fills = $$('.cb-fill');
    if (reduced()) {
      el.textContent = total;
      fills.forEach((f) => { f.style.width = f.dataset.w + '%'; });
      return;
    }
    C.Sound.play('reveal');
    const t0 = performance.now(), dur = 1500;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(total * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
      else { $('.cs-big').classList.add('landed'); if (achN) setTimeout(() => C.Sound.play('achieve'), 200); }
    };
    requestAnimationFrame(step);
    requestAnimationFrame(() => fills.forEach((f) => { f.style.width = f.dataset.w + '%'; }));
  }

  function practiceResults(rec, ach) {
    const c = C.cat(S.cats[0]);
    const r = rec.cats[c.id];
    setCat(c.id);
    const sess = S;
    show('scr-results',
      '<div class="res">' +
      '<div class="eyebrow">Practice · ' + c.name + '</div>' +
      '<div class="cs-label">Practice score (not recorded)</div>' +
      '<div class="cs-big small"><span>' + r.score + '</span><small>/200</small></div>' +
      '<div class="stat-grid">' + stat('Accuracy', Math.round(r.accuracy * 100) + '%') + stat('Correct', r.correct) + stat('Incorrect', r.wrong) +
      stat('Avg response', (r.avgRt / 1000).toFixed(1) + 's') + stat('Skipped', r.skipped) + stat('Highest level', r.maxLevel) + '</div>' +
      (ach.length ? '<div class="ach-new"><div class="eyebrow">Achievements unlocked</div>' + ach.map((a) => '<div class="ach on"><b>★ ' + a.name + '</b><span>' + a.desc + '</span></div>').join('') + '</div>' : '') +
      '<div class="res-actions">' +
      '<button class="btn" id="review" ' + (S.review.length ? '' : 'disabled') + '><span>Review mistakes</span><small>' + S.review.length + ' to review, including skips</small></button>' +
      '<button class="btn btn-primary" id="again"><span>Practice again</span></button>' +
      '<button class="btn-link" data-act="home">Menu</button></div></div>');
    bindActs($('#scr-results'));
    $('#again').addEventListener('click', () => practiceMenu(c.id));
    $('#review').addEventListener('click', () => review(sess, () => practiceResults(rec, [])));
    if (ach.length) C.Sound.play('achieve');
  }

  /* ================= Review ================= */
  function review(sess, back) {
    setCat(null);
    show('scr-review',
      '<div class="page"><div class="page-head"><button class="back" id="back" aria-label="Back">←</button><h2 tabindex="-1">Review</h2></div>' +
      '<p class="muted">Each mistake or skip, the correct answer, and why.</p>' +
      sess.review.map((r) => {
        const c = C.cat(r.cat);
        return '<article class="rv" style="--col:var(--c-' + r.cat + ')"><div class="rv-tag"><i></i>' + c.short + ' · ' + r.game + ' · LV ' + r.level + '</div>' +
          '<div class="rv-q">' + r.question + '</div>' +
          '<div class="rv-row"><div class="rv-a ' + (r.skipped ? 'skip' : 'bad') + '"><span class="eyebrow">' + (r.skipped ? '» Skipped' : '✗ Your answer') + '</span><div>' + (r.skipped ? '—' : r.given) + '</div></div>' +
          (r.correct ? '<div class="rv-a ok"><span class="eyebrow">✓ Correct</span><div>' + r.correct + '</div></div>' : '') + '</div>' +
          '<p class="rv-why">' + C.esc(r.explanation) + '</p></article>';
      }).join('') + '</div>');
    $('#back').addEventListener('click', back);
  }

  /* ================= Practice menu ================= */
  function practiceMenu(sel) {
    setCat(null);
    let cat = sel || null, level = 1;
    show('scr-practice',
      '<div class="page"><div class="page-head"><button class="back" data-act="home" aria-label="Back">←</button><h2 tabindex="-1">Practice</h2></div>' +
      '<p class="muted">Two minutes on a single category. Explanations after every mistake. Results are not added to your records.</p>' +
      '<div class="pcats">' + C.categories.map((c) => '<button class="pcat" data-cat="' + c.id + '" style="--col:var(--c-' + c.id + ')"><span class="pnum">' + c.num + '</span><span class="pname">' + c.name + '</span><span class="pcount">' + (St.data.practice[c.id] || 0) + '×</span></button>').join('') + '</div>' +
      '<div class="eyebrow mt">Starting level</div><div class="levels">' + C.range(10).map((i) => '<button class="lvb' + (i === 0 ? ' on' : '') + '" data-l="' + (i + 1) + '">' + (i + 1) + '</button>').join('') + '</div>' +
      '<button class="btn btn-primary mt" id="pstart" disabled><span>Start practice</span><small>Choose a category</small></button></div>');
    bindActs($('#scr-practice'));
    const upd = () => {
      $$('.pcat').forEach((b) => b.classList.toggle('on', b.dataset.cat === cat));
      $$('.lvb').forEach((b) => b.classList.toggle('on', +b.dataset.l === level));
      const s = $('#pstart'); s.disabled = !cat;
      $('small', s).textContent = cat ? C.cat(cat).short + ' · level ' + level : 'Choose a category';
    };
    $$('.pcat').forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat; upd(); }));
    $$('.lvb').forEach((b) => b.addEventListener('click', () => { level = +b.dataset.l; upd(); }));
    $('#pstart').addEventListener('click', () => { C.Sound.unlock(); startSession('practice', { cat, level }); });
    upd();
  }

  /* ================= Progress ================= */
  function progress() {
    setCat(null);
    const ss = St.data.sessions;
    const last = ss.slice(-40);
    const unlocked = C.Achievements.filter((a) => St.data.achievements[a.id]).length;
    show('scr-progress',
      '<div class="page"><div class="page-head"><button class="back" data-act="home" aria-label="Back">←</button><h2 tabindex="-1">Progress</h2></div>' +
      '<div class="stat-grid four">' + stat('Personal best', St.best() || '—') + stat('Average', St.average() || '—') + stat('Sessions', ss.length) + stat('Day streak', St.dayStreak()) + '</div>' +
      '<section class="sec"><div class="sec-h"><h3>Cognitive Score</h3><span class="muted">last ' + last.length + ' sessions</span></div>' +
      '<div class="chart">' + C.Charts.line(last.map((s) => s.total), { max: 1000, label: 'Cognitive Score history' }) + '</div></section>' +
      '<section class="sec"><div class="sec-h"><h3>Categories</h3><span class="muted">best / 200</span></div><div class="mini-charts">' +
      C.categories.map((c) => {
        const vals = last.map((s) => (s.cats[c.id] ? s.cats[c.id].score : 0));
        const first = vals.slice(0, 3), recent = vals.slice(-3);
        const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
        const imp = vals.length >= 4 ? Math.round(avg(recent) - avg(first)) : null;
        return '<div class="mini" style="--col:var(--c-' + c.id + ')"><div class="mini-h"><span><i></i>' + c.short + '</span><b>' + St.bestFor(c.id) + '</b></div>' +
          C.Charts.line(vals, { max: 200, w: 150, h: 54, color: 'var(--c-' + c.id + ')', label: c.name + ' history' }) +
          '<div class="mini-sub">' + (imp == null ? 'Play more to see trends' : (imp >= 0 ? '+' : '−') + Math.abs(imp) + ' vs your first sessions') + '</div></div>';
      }).join('') + '</div></section>' +
      '<section class="sec"><div class="sec-h"><h3>Statistics</h3></div><div class="stat-grid">' +
      stat('Answers given', St.data.stats.totalAnswers) + stat('Best streak', St.data.stats.bestStreak) + stat('Practice rounds', St.data.stats.practiceSessions) +
      stat('Daily challenges', Object.keys(St.data.daily).length) + stat('Days played', St.playedDays().length) +
      stat('Avg accuracy', ss.length ? Math.round((ss.reduce((x, s) => x + s.accuracy, 0) / ss.length) * 100) + '%' : '—') + '</div></section>' +
      '<section class="sec"><div class="sec-h"><h3>Achievements</h3><span class="muted">' + unlocked + ' / ' + C.Achievements.length + '</span></div><div class="ach-grid">' +
      C.Achievements.map((a) => '<div class="ach ' + (St.data.achievements[a.id] ? 'on' : '') + '"><b>' + (St.data.achievements[a.id] ? '★ ' : '☆ ') + a.name + '</b><span>' + a.desc + '</span></div>').join('') + '</div></section>' +
      (ss.length ? '<section class="sec"><div class="sec-h"><h3>Recent sessions</h3></div><ol class="hist">' +
        ss.slice(-10).reverse().map((s) => '<li><span>' + fmtDate(s.date) + ' · ' + (s.mode === 'daily' ? 'Daily' : 'Quick') + '</span><b>' + s.total + '</b></li>').join('') + '</ol></section>' : '') +
      '</div>');
    bindActs($('#scr-progress'));
  }

  /* ================= Settings ================= */
  function settings() {
    setCat(null);
    const s = St.data.settings;
    const tog = (id, label, on, sub) => '<div class="set-row"><div><b>' + label + '</b>' + (sub ? '<span class="muted">' + sub + '</span>' : '') + '</div><button class="switch' + (on ? ' on' : '') + '" id="' + id + '" role="switch" aria-checked="' + on + '" aria-label="' + label + '"><i></i></button></div>';
    show('scr-settings',
      '<div class="page"><div class="page-head"><button class="back" data-act="home" aria-label="Back">←</button><h2 tabindex="-1">Settings</h2></div>' +
      tog('s-sound', 'Sound effects', s.sound) +
      tog('s-motion', 'Reduced motion', s.reducedMotion, 'Shorter, calmer animations') +
      '<div class="set-row col"><b>Appearance</b><div class="segmented">' + ['system', 'light', 'dark'].map((t) => '<button data-theme="' + t + '" class="' + (s.theme === t ? 'on' : '') + '">' + t[0].toUpperCase() + t.slice(1) + '</button>').join('') + '</div></div>' +
      '<div class="set-row col"><b>Data</b><span class="muted">All progress is stored only in this browser.</span><button class="btn btn-danger" id="s-reset"><span>Reset local gameplay data</span></button></div>' +
      '<div class="about"><b>' + C.esc(C.config.title) + '</b> v' + C.config.version + '<br>Controls: tap / click, number keys 1–6 for answers, ← → for two-choice games, S to skip, Esc to pause.<br>' +
      'The Cognitive Score is a game measurement, not a clinical IQ score.</div></div>');
    bindActs($('#scr-settings'));
    $('#s-sound').addEventListener('click', (e) => { s.sound = !s.sound; St.save(); e.currentTarget.classList.toggle('on', s.sound); e.currentTarget.setAttribute('aria-checked', s.sound); C.Sound.unlock(); C.Sound.play('correct'); });
    $('#s-motion').addEventListener('click', (e) => { s.reducedMotion = !s.reducedMotion; St.save(); applySettings(); e.currentTarget.classList.toggle('on', s.reducedMotion); e.currentTarget.setAttribute('aria-checked', s.reducedMotion); });
    $$('.segmented button').forEach((b) => b.addEventListener('click', () => { s.theme = b.dataset.theme; St.save(); applySettings(); $$('.segmented button').forEach((x) => x.classList.toggle('on', x === b)); }));
    let armed = false;
    $('#s-reset').addEventListener('click', (e) => {
      const b = e.currentTarget;
      if (!armed) { armed = true; $('span', b).textContent = 'Tap again to erase everything'; return; }
      St.reset(); $('span', b).textContent = 'Data erased'; b.disabled = true;
    });
  }

  /* ================= Boot ================= */
  function boot() {
    St.load();
    applySettings();
    document.title = C.config.title;
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq.addEventListener) mq.addEventListener('change', applySettings);
    }
    // Prevent double-tap zoom / overscroll during play on iOS.
    document.addEventListener('touchmove', (e) => { if (document.body.classList.contains('playing')) e.preventDefault(); }, { passive: false });
    document.addEventListener('dblclick', (e) => { if (document.body.classList.contains('playing')) e.preventDefault(); });
    home();
  }
  C.App = { home, startSession, get session() { return S; }, get run() { return R; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
