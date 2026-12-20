/* CORTEX — engine services: pause-aware clock, adaptive difficulty,
 * scoring, local storage, achievements and synthesized sound. */
(function () {
  'use strict';
  const C = window.CORTEX;

  /* =====================================================================
   * Clock — measures *active* elapsed time from performance.now().
   * Pausing (tab hidden, pause menu, feedback) freezes elapsed time, so
   * interruptions never corrupt timers or response times. Scheduled
   * callbacks (memory study phases etc.) use active time too.
   * ===================================================================== */
  C.Clock = class {
    constructor() { this.reset(); }
    reset() { this.acc = 0; this.running = false; this.t0 = 0; this.timers = []; this.seq = 0; }
    now() { return (typeof performance !== 'undefined' ? performance.now() : Date.now()); }
    start() { if (!this.running) { this.running = true; this.t0 = this.now(); } }
    pause() { if (this.running) { this.acc += this.now() - this.t0; this.running = false; } }
    elapsed() { return this.acc + (this.running ? this.now() - this.t0 : 0); }
    after(ms, fn) { const id = ++this.seq; this.timers.push({ id, at: this.elapsed() + ms, fn }); return id; }
    cancel(id) { this.timers = this.timers.filter((t) => t.id !== id); }
    clearTimers() { this.timers = []; }
    tick() {
      if (!this.running || !this.timers.length) return;
      const e = this.elapsed();
      const due = this.timers.filter((t) => t.at <= e);
      if (!due.length) return;
      this.timers = this.timers.filter((t) => t.at > e);
      due.forEach((t) => t.fn());
    }
  };

  /* =====================================================================
   * Adaptive difficulty (per category, levels 1–10).
   * Every official session starts each category at level 1, so a score
   * never depends on previous history. A fast-start ramp (+1 per correct
   * answer until the first mistake, up to level 5) gets strong players to
   * their level quickly. After that: 2 correct in a row → +1;
   * 2 errors within the last 3 answers → −1.
   * ===================================================================== */
  C.Difficulty = class {
    constructor(start) {
      this.level = C.clamp(start || 1, 1, C.config.maxLevel);
      this.max = this.level;
      this.ramp = this.level < 5;
      this.run = 0;
      this.recent = [];
    }
    skip() { this.ramp = false; this.run = 0; }
    record(correct) {
      const before = this.level;
      this.recent.push(correct);
      if (this.recent.length > 3) this.recent.shift();
      if (correct) {
        if (this.ramp) { this.level++; if (this.level >= 5) this.ramp = false; }
        else if (++this.run >= 2) { this.level++; this.run = 0; }
      } else {
        this.ramp = false;
        this.run = 0;
        if (this.recent.filter((x) => !x).length >= 2) { this.level--; this.recent = []; }
      }
      this.level = C.clamp(this.level, 1, C.config.maxLevel);
      this.max = Math.max(this.max, this.level);
      return this.level - before;
    }
  };

  /* =====================================================================
   * Scoring — the Cognitive Score (CS). See docs/SCORING.md.
   * ===================================================================== */
  const S = (C.Scoring = {
    // Points an excellent player can reach in 60 s; 100 % performance cap.
    targets: { verbal: 90, spatial: 65, fluid: 50, memory: 52, speed: 280 },
    perfWeight: 0.8,
    accWeight: 0.2,
    accConfidenceN: 6,
    skipFactor: 0.4, // a skip costs 40% of what a wrong answer would


    // Speed factor: 1 everywhere except Processing Speed, where a response
    // between the challenge's `fast` and `slow` reference times maps to 0.5–1.5.
    speedFactor(cat, rt, ref) {
      if (cat !== 'speed' || !ref) return 1;
      const t = C.clamp((ref.slow - rt) / (ref.slow - ref.fast), 0, 1);
      return 0.5 + t;
    },
    // Penalty for an error scales with how easy guessing is (k = choices).
    penalty(level, k) {
      return level * C.clamp(1.5 / Math.max(1, (k || 4) - 1), 0.25, 1.5);
    },
    answerPoints(cat, a) {
      if (a.skipped) return -S.skipFactor * S.penalty(a.level, a.k);
      return a.correct ? a.level * S.speedFactor(cat, a.rt, a.ref) : -S.penalty(a.level, a.k);
    },
    category(cat, answers, durationScale) {
      const correct = answers.filter((a) => a.correct).length;
      const skipped = answers.filter((a) => a.skipped).length;
      const wrong = answers.length - correct - skipped;
      let pts = 0;
      answers.forEach((a) => { pts += S.answerPoints(cat, a); });
      pts = Math.max(0, pts);
      const target = S.targets[cat] * (durationScale || 1);
      const performance = Math.min(1, pts / target);
      const accuracy = correct + wrong ? correct / (correct + wrong) : 0; // skips are not counted as errors
      const confidence = Math.min(1, correct / S.accConfidenceN);
      const score = Math.round(200 * (S.perfWeight * performance + S.accWeight * accuracy * confidence));
      const rts = answers.filter((a) => !a.skipped).map((a) => a.rt).filter((x) => x > 0);
      return {
        score, points: Math.round(pts * 10) / 10, performance, accuracy, correct, wrong, skipped,
        attempts: correct + wrong,
        avgRt: rts.length ? Math.round(rts.reduce((x, y) => x + y, 0) / rts.length) : 0,
        maxLevel: answers.reduce((m, a) => Math.max(m, a.correct ? a.level : 0), 0),
      };
    },
  });

  /* =====================================================================
   * Storage — localStorage with an in-memory fallback.
   * ===================================================================== */
  const KEY = 'cortex.save.v1';
  const fresh = () => ({
    v: 1,
    settings: { sound: true, reducedMotion: false, theme: 'system' },
    sessions: [], // official sessions only (daily + quick)
    daily: {}, // dayKey -> first-attempt total
    practice: {}, // category -> count
    achievements: {}, // id -> ISO date unlocked
    stats: { bestStreak: 0, totalAnswers: 0, practiceSessions: 0 },
  });
  let mem = null;
  const St = (C.Store = {
    data: fresh(),
    load() {
      try {
        const raw = window.localStorage.getItem(KEY);
        if (raw) {
          const d = JSON.parse(raw);
          const f = fresh();
          St.data = Object.assign(f, d, { settings: Object.assign(f.settings, d.settings), stats: Object.assign(f.stats, d.stats) });
        }
      } catch (e) { if (mem) St.data = mem; }
      return St.data;
    },
    save() {
      try { window.localStorage.setItem(KEY, JSON.stringify(St.data)); } catch (e) { mem = St.data; }
    },
    reset() { const s = St.data.settings; St.data = fresh(); St.data.settings = s; St.save(); },
    best() { return St.data.sessions.reduce((m, s) => Math.max(m, s.total), 0); },
    bestFor(cat) { return St.data.sessions.reduce((m, s) => Math.max(m, s.cats[cat] ? s.cats[cat].score : 0), 0); },
    last() { return St.data.sessions[St.data.sessions.length - 1] || null; },
    average() {
      const s = St.data.sessions;
      return s.length ? Math.round(s.reduce((x, y) => x + y.total, 0) / s.length) : 0;
    },
    playedDays() {
      return Array.from(new Set(St.data.sessions.map((s) => s.day))).sort();
    },
    dayStreak() {
      const days = new Set(St.playedDays());
      let n = 0;
      const d = new Date();
      if (!days.has(C.dayKey(d))) d.setDate(d.getDate() - 1); // streak still alive until today ends
      while (days.has(C.dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
      return n;
    },
    addSession(rec) {
      St.data.sessions.push(rec);
      if (St.data.sessions.length > 1000) St.data.sessions.shift();
      if (rec.mode === 'daily' && St.data.daily[rec.day] == null) St.data.daily[rec.day] = rec.total;
      St.data.stats.bestStreak = Math.max(St.data.stats.bestStreak, rec.bestStreak || 0);
      St.data.stats.totalAnswers += rec.correct + rec.wrong;
      St.save();
    },
  });

  /* =====================================================================
   * Achievements — rewards are kept entirely separate from the score.
   * ===================================================================== */
  C.Achievements = [
    { id: 'first', name: 'First Steps', desc: 'Complete your first session.', test: (s) => !!s },
    { id: 'daily', name: 'Daily Thinker', desc: 'Complete a Daily Challenge.', test: (s) => s && s.mode === 'daily' },
    { id: 'cs500', name: 'Half Way There', desc: 'Score 500+ CS.', test: (s) => s && s.total >= 500 },
    { id: 'cs700', name: 'Sharp', desc: 'Score 700+ CS.', test: (s) => s && s.total >= 700 },
    { id: 'cs850', name: 'Brilliant', desc: 'Score 850+ CS.', test: (s) => s && s.total >= 850 },
    { id: 'cat180', name: 'Specialist', desc: 'Score 180+ in any category.', test: (s) => s && C.categories.some((c) => s.cats[c.id].score >= 180) },
    { id: 'balanced', name: 'All-Rounder', desc: 'Score 120+ in every category.', test: (s) => s && C.categories.every((c) => s.cats[c.id].score >= 120) },
    { id: 'streak10', name: 'On Fire', desc: 'Answer 10 in a row correctly.', test: (s) => s && s.bestStreak >= 10 },
    { id: 'streak25', name: 'Unstoppable', desc: 'Answer 25 in a row correctly.', test: (s) => s && s.bestStreak >= 25 },
    { id: 'lv10', name: 'Summit', desc: 'Reach difficulty level 10.', test: (s) => s && s.maxLevel >= 10 },
    { id: 'flawless', name: 'Flawless', desc: '100% accuracy, no skips, in a category (8+ answers).', test: (s) => s && C.categories.some((c) => s.cats[c.id].wrong === 0 && !s.cats[c.id].skipped && s.cats[c.id].correct >= 8) },
    { id: 'days3', name: 'Habit', desc: 'Play 3 days in a row.', test: () => St.dayStreak() >= 3 },
    { id: 'days7', name: 'Dedicated', desc: 'Play 7 days in a row.', test: () => St.dayStreak() >= 7 },
    { id: 'sessions10', name: 'Regular', desc: 'Complete 10 sessions.', test: () => St.data.sessions.length >= 10 },
    { id: 'practice5', name: 'Well Rounded Practice', desc: 'Practice all five categories.', test: () => C.categories.every((c) => St.data.practice[c.id] > 0) },
    { id: 'improve', name: 'Personal Growth', desc: 'Beat your previous best.', test: (s, prevBest) => s && prevBest > 0 && s.total > prevBest },
  ];
  C.checkAchievements = function (session, prevBest) {
    const got = [];
    C.Achievements.forEach((a) => {
      if (St.data.achievements[a.id]) return;
      let ok = false;
      try { ok = a.test(session, prevBest); } catch (e) { ok = false; }
      if (ok) { St.data.achievements[a.id] = new Date().toISOString(); got.push(a); }
    });
    if (got.length) St.save();
    return got;
  };

  /* =====================================================================
   * Sound — tiny WebAudio synth, no audio files needed.
   * ===================================================================== */
  let ctx = null;
  const A = (C.Sound = {
    unlock() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } catch (e) { ctx = null; }
    },
    tone(freq, dur, type, vol, when) {
      if (!ctx || !St.data.settings.sound) return;
      const t = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    },
    play(name, n) {
      switch (name) {
        case 'correct': { const b = 660 * Math.pow(1.0595, Math.min(n || 0, 12)); A.tone(b, 0.08, 'square', 0.045); A.tone(b * 1.5, 0.11, 'square', 0.045, 0.06); break; }
        case 'wrong': A.tone(150, 0.16, 'triangle', 0.09); break;
        case 'tick': A.tone(880, 0.05, 'square', 0.04); break;
        case 'go': A.tone(1320, 0.18, 'square', 0.05); break;
        case 'up': A.tone(523, 0.07, 'square', 0.04); A.tone(784, 0.07, 'square', 0.04, 0.07); A.tone(1047, 0.1, 'square', 0.04, 0.14); break;
        case 'tap': A.tone(1200, 0.03, 'sine', 0.03); break;
        case 'skip': A.tone(440, 0.05, 'triangle', 0.05); A.tone(330, 0.07, 'triangle', 0.05, 0.05); break;
        case 'end': A.tone(392, 0.12, 'square', 0.05); A.tone(262, 0.2, 'square', 0.05, 0.12); break;
        case 'reveal': [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, 0.14, 'square', 0.04, i * 0.09)); break;
        case 'achieve': [784, 988, 1175, 1568].forEach((f, i) => A.tone(f, 0.12, 'triangle', 0.06, i * 0.08)); break;
      }
    },
  });
})();
