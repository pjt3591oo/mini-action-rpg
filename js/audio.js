'use strict';
// 효과음과 음악: WebAudio로 실시간 합성한다. 외부 파일이 없다. 악보는 music.js
const SND = {
  ctx: null, vol: { sfx: .7, mus: .6, amb: .6 }, cur: null, heat: 0, fire: 0, at: null, last: {}, k: 1,
  // 브라우저는 첫 입력이 있어야 소리를 허락한다
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.init(new AC()); if (this.cur) { const n = this.cur; this.cur = null; this.music(n); } setInterval(() => this.tick(), 60);
    document.addEventListener('visibilitychange', () => document.hidden ? this.ctx.suspend() : this.ctx.resume());
  },
  init(c) {
    this.ctx = c; const G0 = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .18;
    // 소리가 한꺼번에 몰려도 찢어지지 않게 끝에서 둥글게 눌러 준다
    const ws = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .6 ? a : .6 + .34 * Math.tanh((a - .6) / .34)); } ws.curve = cv; lim.connect(ws); ws.connect(c.destination);
    this.master = G0(1, lim); this.sfx = G0(.7, this.master); this.mus = G0(.5); this.amb = G0(.5, this.master);
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 16000; this.mus.connect(this.tone); this.tone.connect(this.master);
    const n = c.sampleRate, b = this.noise = c.createBuffer(1, n * 2, n), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    // 울림: 잦아드는 잡음으로 만든 공간
    const L = Math.floor(n * 2.1), ir = c.createBuffer(2, L, n); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < L; i++) { y += ((Math.random() * 2 - 1) - y) * .45; d[i] = y * Math.pow(1 - i / L, 2.8); } }
    const rv = c.createConvolver(); rv.buffer = ir; const back = G0(.5, this.master); rv.connect(back); G0(.4, rv); this.tone.connect(this.sendM = G0(.42, rv)); this.sfx.connect(this.sendS = G0(.14, rv));
    // 주변 소리의 바탕
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; this.ambF = c.createBiquadFilter(); this.ambG = G0(0, this.amb); s.connect(this.ambF); this.ambF.connect(this.ambG); s.start();
    this.next = c.currentTime + .1; this.setVol(true);
  },
  setVol(now) { if (!this.ctx) return; const t = this.ctx.currentTime, v = this.vol, on = v.off ? 0 : 1, set = (p, x) => now ? p.value = x : p.setTargetAtTime(x, t, .03); set(this.sfx.gain, v.sfx * 1.15 * on); set(this.mus.gain, v.mus * .62 * on); set(this.amb.gain, (v.amb ?? .6) * 1.3 * on); },
  toggle() { this.vol.off = this.vol.off ? 0 : 1; this.setVol(); UI.saveOpt(); UI.toast(this.vol.off ? '소리를 껐다 (N)' : '소리를 켰다 (N)'); },

  // ── 효과음 재료 ──
  osc(type, f0, f1, dur, g, t = 0, out) {
    const c = this.ctx, o = c.createOscillator(), a = c.createGain(), s = c.currentTime + Math.max(0, t), k = this.k; o.type = type;
    o.frequency.setValueAtTime(f0 * k, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), s + dur);
    a.gain.setValueAtTime(.0001, s); a.gain.linearRampToValueAtTime(g, s + Math.min(.006, dur * .2)); a.gain.exponentialRampToValueAtTime(.0006, s + dur);
    o.connect(a); a.connect(out || this.out || this.sfx); o.start(s); o.stop(s + dur + .02);
  },
  hiss(dur, g, f0, f1, t = 0, type = 'bandpass', out, q0 = 1.2, att = .003) {
    const c = this.ctx, o = c.createBufferSource(), a = c.createGain(), q = c.createBiquadFilter(), s = c.currentTime + Math.max(0, t), k = this.k;
    o.buffer = this.noise; o.loop = true; q.type = type; q.Q.value = q0;
    q.frequency.setValueAtTime(f0 * k, s); q.frequency.exponentialRampToValueAtTime(f1 * k, s + dur);
    a.gain.setValueAtTime(.0001, s); a.gain.linearRampToValueAtTime(g, s + Math.min(att, dur * .6)); a.gain.exponentialRampToValueAtTime(.0006, s + dur);
    o.connect(q); q.connect(a); a.connect(out || this.out || this.sfx); o.start(s, Math.random() * 1.5); o.stop(s + dur + .02);
  },
  // n: 소리 이름, o: { x, y 나는 자리, k 높낮이, g 크기 }
  play(n, o) {
    const f = this.fx[n]; if (!f || !this.ctx || this.vol.off || this.ctx.state === 'suspended') return; o = o || (/^(hurt|dead|perfect|heart)$/.test(n) ? null : this.at) || {};
    const now = this.ctx.currentTime; if (now - (this.last[n] ?? -9) < (this.gap[n] || .03)) return; this.last[n] = now;
    let g = o === this.at || o.def ? 1 : o.g ?? 1, pan = 0; if (o.x !== undefined && G.p) { const dx = o.x - G.p.x, d = hyp(dx, o.y - G.p.y); g *= 1 / (1 + Math.pow(d / (o.def && o.def.boss ? 330 : 150), 2)); pan = clamp(dx / 190, -.8, .8); if (g < .05) return; }
    g *= this.lift[n] || 1; if (g !== 1 || pan) { const a = this.ctx.createGain(); a.gain.value = g; if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; a.connect(p); p.connect(this.sfx); } else a.connect(this.sfx); this.out = a; }
    this.k = (o.def ? 1 : o.k || 1) * rand(.96, 1.04); f.call(this, this.osc.bind(this), this.hiss.bind(this)); this.k = 1; this.out = null;
  },
  gap: { coin: .05, hit: .04, kill: .05, shoot: .06, warn: .12, notice: .35, text: .045, drop: .05, boom: .06, roar: .5, step: .1 },
  // 소리마다의 크기 보정. 측정한 크기로 맞췄다: 타격 -20dB 안팎, 걸음 -36dB 안팎, 음악은 평균 -22dB
  lift: { swing: 3.4, swing3: 2.4, hit: 3.2, crit: 2.2, block: 2.8, kill: 2.1, hurt: 2.4, dash: 2.8, perfect: 1.6, shoot: 3, warn: 3.2, notice: 2.8, ember: 2.2, vine: 2, frost: 1.6, meteor: 1.8, beam: 2, boom: 1.2, poof: 2, pot: 2.5,
    splash: 1.4, grass: 4, stone: 4, snow: 1.8, sand: 3.2, coin: 2.8, drop: 2.8, get: 1.5, buy: 2.8, equip: 2.6, open: 2.8, close: 2.8, ui: 4.2, ok: 2.4, no: 1.7, text: 3, toll: .6, bell: .7, level: .8, anvil: .8, crackle: 2.5, rock: 2 },
  fx: {
    // 전투
    swing: (o, h) => { h(.15, .5, 1500, 420); h(.07, .18, 4200, 2200); },
    swing3: (o, h) => { h(.26, .62, 1300, 220); h(.1, .22, 4600, 1800, .03); o('triangle', 240, 80, .2, .16); },
    hit: (o, h) => { h(.09, .6, 1100, 260); o('square', 190, 70, .08, .16); o('sine', 130, 50, .11, .3); },
    crit: (o, h) => { h(.14, .65, 2600, 300); o('square', 440, 90, .13, .16); o('sine', 160, 45, .18, .4); o('triangle', 1480, 1980, .22, .12, .02); },
    block: (o, h) => { o('triangle', 1500, 1150, .2, .2); o('square', 2330, 2050, .1, .05); o('sine', 3110, 2900, .25, .07); h(.04, .3, 5200, 3000); },
    kill: (o, h) => { h(.34, .42, 900, 130); o('triangle', 320, 55, .3, .26); o('sine', 660, 1320, .25, .06, .06); },
    hurt: (o, h) => { o('sawtooth', 230, 70, .22, .24); h(.16, .5, 620, 160); o('sine', 110, 45, .22, .35); },
    dash: (o, h) => { h(.22, .42, 600, 3000, 0, 'bandpass', null, .9, .03); },
    perfect: (o, h) => { o('sine', 880, 1760, .4, .18); o('sine', 1320, 2640, .5, .1, .05); o('triangle', 2640, 2600, .6, .05, .1); h(.5, .12, 6000, 2400); },
    shoot: (o, h) => { o('triangle', 620, 260, .14, .15); h(.06, .12, 2600, 1200); },
    warn: o => { o('triangle', 392, 440, .1, .12); o('triangle', 587, 622, .16, .12, .08); },
    notice: o => { o('square', 300, 420, .07, .045); o('square', 440, 380, .1, .045, .08); },
    roar: (o, h) => { o('sawtooth', 92, 48, 1.1, .34); o('sawtooth', 97, 52, 1.05, .28); o('square', 61, 38, .9, .14); h(1.1, .5, 420, 130, 0, 'bandpass', null, .8, .12); h(.7, .16, 1800, 500, .05); },
    phase: (o, h) => { [110, 165, 233].forEach((f, i) => o('sawtooth', f, f * .5, .9, .13, i * .04)); h(.8, .5, 2000, 120, 0, 'lowpass'); o('sine', 90, 30, .7, .5); },
    heart: o => { o('sine', 78, 46, .13, .5); o('sine', 70, 42, .15, .38, .19); o('triangle', 156, 92, .08, .08); },
    // 불꽃
    ember: (o, h) => { h(.34, .5, 400, 1700, 0, 'bandpass', null, .9, .04); o('sine', 200, 440, .22, .18); h(.2, .12, 3800, 2200, .05); },
    boom: (o, h) => { h(.5, .85, 900, 70, 0, 'lowpass'); o('sine', 140, 34, .42, .6); h(.12, .3, 2600, 900); },
    vine: (o, h) => { h(.45, .4, 300, 900); o('triangle', 110, 230, .35, .22); o('triangle', 165, 330, .3, .1, .08); },
    frost: (o, h) => { for (let i = 0; i < 6; i++) o('sine', 1180 + i * 310, 900 + i * 300, .4, .07, i * .03); h(.45, .3, 6000, 1800); },
    meteor: (o, h) => { h(.6, .4, 3000, 400); o('sine', 1100, 180, .5, .14); },
    beam: (o, h) => { o('sawtooth', 165, 880, .3, .12); h(.4, .4, 3400, 900); o('sine', 1320, 1320, .5, .09); o('sine', 1980, 1980, .4, .05); },
    echo: o => [0, .16, .32].forEach((t, i) => { o('sine', 660, 640, .55, .17 - i * .04, t); o('sine', 990, 975, .4, .06 - i * .015, t); }),
    // 세계
    wind: (o, h) => { h(2.6, .55, 300, 1300, 0, 'bandpass', null, .8, .8); h(2.2, .3, 900, 300, .4, 'bandpass', null, .8, .6); },
    toll: o => [0, 1.1, 2.2].forEach(t => [98, 196, 233, 294, 392].forEach((f, i) => o('sine', f, f * .995, 1.9 - i * .2, .26 / (i + 1), t))),
    bell: o => [110, 221, 262, 331, 452].forEach((f, i) => o('sine', f, f * .99, 1.7 - i * .2, .28 / (i + 1))),
    gate: (o, h) => { h(.9, .7, 130, 420, 0, 'lowpass', null, 1.2, .1); o('sawtooth', 62, 84, .7, .14); h(.12, .5, 500, 160, .75); o('sine', 90, 40, .25, .4, .75); },
    travel: (o, h) => { h(.7, .4, 300, 2200, 0, 'bandpass', null, .8, .25); [330, 494, 659].forEach((f, i) => o('sine', f, f * 1.01, .5, .08, i * .07)); },
    stairs: (o, h) => [0, .16, .32, .48].forEach((t, i) => { h(.07, .4 - i * .07, 420 - i * 60, 160, t); o('sine', 120 - i * 14, 60, .08, .25, t); }),
    lamp: (o, h) => { h(.5, .42, 300, 1600, 0, 'bandpass', null, .9, .05); [392, 494, 587, 784, 988].forEach((f, i) => { o('triangle', f, f, 1, .13, .1 + i * .1); o('sine', f * 2, f * 2, .6, .04, .1 + i * .1); }); },
    candle: (o, h) => { h(.25, .35, 600, 2200); [587, 880].forEach((f, i) => o('triangle', f, f, .5, .13, .06 + i * .1)); },
    vigil: (o, h) => { h(.7, .5, 250, 1400, 0, 'bandpass', null, .9, .1); o('sawtooth', 73, 78, 1.2, .12); o('sine', 147, 139, 1.2, .16, .1); },
    wave: (o, h) => { h(1, .45, 160, 600, 0, 'lowpass', null, 1, .3); [73, 78, 110].forEach(f => o('sawtooth', f * 2, f * 1.9, .8, .08)); o('sine', 100, 42, .4, .5); },
    poof: (o, h) => { h(.3, .35, 260, 900, 0, 'bandpass', null, 1, .08); o('sine', 90, 180, .25, .12); },
    pot: (o, h) => { h(.12, .6, 2400, 900); [1250, 1730, 2210].forEach((f, i) => o('triangle', f, f * .8, .09, .09, i * .025)); h(.16, .25, 3600, 2000, .06); },
    chest: (o, h) => { h(.16, .35, 300, 700); o('triangle', 130, 170, .16, .18); [523, 659, 784, 1047].forEach((f, i) => o('triangle', f, f, .35, .13, .16 + i * .07)); },
    page: (o, h) => { h(.16, .32, 2600, 5200, 0, 'bandpass', null, .7, .05); h(.2, .26, 4800, 2400, .14, 'bandpass', null, .7, .05); },
    splash: (o, h) => { h(.14, .24, 1500, 600, 0, 'bandpass', null, .8, .01); o('sine', 380, 620, .08, .06, .03); },
    grass: (o, h) => h(.07, .17, 1700, 900, 0, 'bandpass', null, .7, .01),
    stone: (o, h) => { h(.04, .22, 900, 420); o('sine', 170, 90, .04, .08); },
    snow: (o, h) => { h(.09, .22, 2600, 1300, 0, 'bandpass', null, .8, .02); h(.04, .1, 5200, 4000, .03); },
    sand: (o, h) => h(.1, .17, 1100, 600, 0, 'bandpass', null, .6, .02),
    cat: o => { o('triangle', 620, 880, .16, .16); o('triangle', 860, 520, .3, .16, .15); },
    // 얻기와 쓰기
    get: o => { o('triangle', 659, 659, .12, .17); o('triangle', 988, 988, .28, .17, .08); o('sine', 1976, 1976, .2, .04, .08); },
    coin: o => { o('square', 1319, 1319, .05, .05); o('square', 1760, 1760, .12, .05, .05); },
    drop: o => o('sine', 480, 860, .1, .16),
    shard: o => [1568, 2093, 2637].forEach((f, i) => o('sine', f, f, .4, .1, i * .05)),
    rare: o => [523, 784, 1047, 1319, 1568].forEach((f, i) => { o('triangle', f, f, .6, .13, i * .07); o('sine', f * 2, f * 2, .5, .04, i * .07); }),
    drink: (o, h) => { [0, .12, .24].forEach((t, i) => o('sine', 260 + i * 50, 460 + i * 60, .1, .24, t)); [523, 784].forEach((f, i) => o('triangle', f, f, .4, .1, .36 + i * .08)); },
    pour: (o, h) => { h(.4, .25, 700, 1600, 0, 'bandpass', null, 2, .06); [0, .09, .18, .27].forEach((t, i) => o('sine', 300 + i * 70, 420 + i * 80, .08, .14, t)); },
    level: o => [523, 659, 784, 1047, 1319].forEach((f, i) => { o('triangle', f, f, .55, .16, i * .08); o('sine', f / 2, f / 2, .5, .1, i * .08); }),
    quest: o => [[392, 0], [523, .12], [659, .24], [784, .36], [659, .5], [1047, .62]].forEach(([f, t]) => { o('triangle', f, f, .5, .15, t); o('sine', f * 1.5, f * 1.5, .3, .04, t); }),
    anvil: (o, h) => [0, .32, .64].forEach((t, i) => { [1180, 1870, 2960].forEach((f, j) => o('triangle', f, f * .99, .5 - j * .1, .16 / (j + 1), t)); h(.05, .5, 3600, 1500, t); o('sine', 150, 70, .08, .3, t); }),
    buy: (o, h) => { [0, .07, .14].forEach((t, i) => o('square', 1175 + i * 220, 1175 + i * 220, .09, .05, t)); h(.08, .15, 2400, 1600, .02); },
    equip: (o, h) => { h(.08, .3, 1800, 900); o('triangle', 440, 660, .12, .16); o('triangle', 990, 985, .22, .08, .07); },
    melt: (o, h) => { h(.5, .45, 900, 2600, 0, 'bandpass', null, .8, .05); o('sine', 520, 180, .3, .12); },
    // 화면
    open: (o, h) => { h(.12, .22, 900, 2400, 0, 'bandpass', null, .8, .02); o('triangle', 330, 494, .1, .1); },
    close: (o, h) => { h(.12, .2, 2200, 800, 0, 'bandpass', null, .8, .02); o('triangle', 494, 330, .1, .09); },
    ui: o => o('triangle', 660, 700, .05, .1),
    ok: o => { o('triangle', 523, 523, .06, .13); o('triangle', 784, 784, .12, .13, .05); },
    no: o => { o('square', 175, 165, .1, .08); o('square', 139, 131, .16, .08, .1); },
    tip: o => { o('sine', 784, 784, .25, .13); o('sine', 1175, 1175, .4, .12, .12); },
    text: o => o('triangle', 330, 300, .045, .1),
    dead: (o, h) => { [392, 330, 262, 196].forEach((f, i) => { o('triangle', f, f * .98, .9, .2, i * .3); o('sine', f / 2, f / 2, .9, .15, i * .3); }); h(1.4, .3, 900, 120, 0, 'lowpass', null, 1, .05); },
    // 주변
    cricket: o => { for (let i = 0; i < 5; i++) o('sine', 4300, 4250, .035, .035, i * .065); },
    owl: o => { o('sine', 390, 370, .28, .1); o('sine', 400, 340, .5, .1, .42); },
    frogs: o => { for (let i = 0; i < 3; i++) { o('square', 190, 150, .05, .035, i * .08); o('square', 240, 180, .04, .02, i * .08 + .04); } },
    drip: o => { o('sine', 900, 1500, .06, .1); o('sine', 1300, 1250, .3, .025, .05); },
    creak: o => { o('sawtooth', 140, 190, .35, .025); o('triangle', 280, 350, .3, .03, .05); },
    rustle: (o, h) => h(.6, .12, 1800, 3200, 0, 'bandpass', null, .6, .25),
    crackle: (o, h) => h(.03, .3, 2600, 1500, 0, 'bandpass', null, 1.5, .002),
    rock: (o, h) => { h(.25, .4, 240, 90, 0, 'lowpass'); h(.12, .2, 500, 200, .22, 'lowpass'); },
    clank: o => { o('triangle', 870, 860, .5, .05); o('sine', 1390, 1380, .4, .03); },
    buoy: o => [0, .9].forEach(t => [523, 1300].forEach((f, i) => o('sine', f, f, 1.2, .05 / (i + 1), t))),
    chime: o => { for (let i = 0; i < 4; i++) { const f = 1047 * Math.pow(2, pick([0, 2, 4, 7, 9]) / 12); o('sine', f, f, 1.2, .03, i * .16); } },
    murmur: (o, h) => { for (let i = 0; i < 4; i++) h(.16, .16, rand(350, 620), rand(300, 520), i * .17, 'bandpass', null, 5, .05); },
  },

  // ── 악기 ── f: 높이, t: 시작까지 남은 시간, d: 길이, g: 크기
  note(type, f, t, d, g, o = {}) {
    const c = this.ctx, s = c.currentTime + Math.max(0, t), a = c.createGain(), A = o.a || .01, R = o.r || .12, end = s + d + R;
    let out = a; if (o.lp) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(o.lp, s); if (o.lp2) q.frequency.exponentialRampToValueAtTime(o.lp2, s + Math.min(d, .5)); q.Q.value = .6; q.connect(a); out = q; }
    for (const dt of o.det || [0]) {
      const x = c.createOscillator(); x.type = type; x.frequency.value = f; x.detune.value = dt;
      if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.1; lg.gain.setValueAtTime(0, s); lg.gain.linearRampToValueAtTime(o.vib, s + .5); l.connect(lg); lg.connect(x.detune); l.start(s); l.stop(end); }
      x.connect(out); x.start(s); x.stop(end + .02);
    }
    a.gain.setValueAtTime(.0001, s); a.gain.linearRampToValueAtTime(g, s + A);
    if (o.dec) a.gain.exponentialRampToValueAtTime(.0005, s + Math.max(A + .05, o.dec)); else { a.gain.setValueAtTime(g, Math.max(s + A, s + d - .02)); a.gain.linearRampToValueAtTime(.0001, end); }
    a.connect(this.bus);
  },
  inst: {
    box(f, t, d, g) { this.note('sine', f * 2, t, d, g * .9, { dec: 1.5 }); this.note('sine', f * 8.02, t, .1, g * .16, { dec: .25 }); this.note('triangle', f, t, d, g * .35, { dec: 1.1 }); },
    bell(f, t, d, g) { this.note('sine', f, t, d, g * .85, { dec: 2.4 }); this.note('sine', f * 2.76, t, d, g * .26, { dec: 1.3 }); this.note('sine', f * 5.4, t, d, g * .1, { dec: .6 }); },
    flute(f, t, d, g) { this.note('triangle', f, t, d, g * .95, { a: .05, r: .18, vib: 9 }); this.note('sine', f * 2, t, d, g * .2, { a: .07, r: .15 }); this.hiss(Math.min(.25, d), g * .22, f * 3, f * 2.4, t, 'bandpass', this.bus, 2, .04); },
    reed(f, t, d, g) { this.note('sawtooth', f, t, d, g * .5, { a: .06, r: .16, vib: 12, lp: 1700, det: [-5, 5] }); this.note('triangle', f, t, d, g * .4, { a: .04, r: .16 }); },
    pluck(f, t, d, g) { this.note('sawtooth', f, t, d, g * .55, { dec: .7, lp: 3200, lp2: 500 }); this.note('triangle', f, t, d, g * .5, { dec: .9 }); },
    string(f, t, d, g) { this.note('sawtooth', f, t, d, g * .42, { a: .07, r: .22, vib: 10, lp: 2600, det: [-8, 0, 8] }); },
    brass(f, t, d, g) { this.note('sawtooth', f, t, d, g * .5, { a: .025, r: .1, lp: 1300, lp2: 2600, det: [-6, 6] }); this.note('square', f / 2, t, d, g * .16, { a: .02, r: .1, lp: 900 }); },
  },
  drum: {
    k(t, g) { this.osc('sine', 150, 42, .24, .8 * g, t, this.bus); this.hiss(.02, .3 * g, 1800, 900, t, 'bandpass', this.bus); },
    s(t, g) { this.hiss(.16, .5 * g, 2200, 1200, t, 'bandpass', this.bus, .7); this.osc('triangle', 210, 140, .1, .3 * g, t, this.bus); },
    h(t, g) { this.hiss(.05, .2 * g, 7500, 6500, t, 'highpass', this.bus, .7); },
    t(t, g) { this.osc('sine', 190, 95, .3, .42 * g, t, this.bus); this.osc('triangle', 260, 150, .07, .12 * g, t, this.bus); },
  },
  songs: SONGS,
  // 곡 바꾸기: 앞 곡은 잦아들고 새 곡이 들어온다
  music(n) {
    if (this.cur === n) return; this.cur = n; if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, old = this.bus; if (old) { old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(.0001, t, .3); if (window.setTimeout) setTimeout(() => old.disconnect(), 2600); }
    this.bus = c.createGain(); this.bus.gain.setValueAtTime(.0001, t); this.bus.gain.linearRampToValueAtTime(1, t + (SONGS[n].hot ? .15 : 1)); this.bus.connect(this.mus); this.step = 0; this.next = t + .12;
  },
  // 앞으로 ahead초 안에 울릴 음을 예약한다
  tick(ahead = .25) {
    const c = this.ctx, now = c.currentTime; if (!this.cur || !this.bus || c.state === 'suspended' && ahead < 1) { this.next = now + .1; return; } if (this.next < now - .4) this.next = now + .05;
    const s = SONGS[this.cur]; while (this.next < now + ahead) { this.beat(s, this.step++, this.next - now); this.next += 30 / s.bpm; }
    if (ahead < 1) this.ambience();
  },
  beat(s, i, t) {
    const sc = SCALE[s.s], sl = 30 / s.bpm, hz = m => 440 * Math.pow(2, (m - 69) / 12), deg = (d, o = 0) => hz(s.r + o * 12 + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)), num = ch => parseInt(ch, 36);
    const B = s.bar, per = B * 4, pass = Math.floor(i / per) % FORM.length, j = i % per, q = j % B, sec = s[FORM[pass]], ch = num(sec[0][Math.floor(j / B)]), mel = sec.m || (sec.m = sec[1].replace(/\|/g, '')), hot = s.hot, lead = LEADS[pass], T = [ch, ch + 2, ch + 4];
    // 화음
    if (!q) T.forEach((d, k) => { let v = d; while (v > 6) v -= 7; this.note('sawtooth', deg(v), t, sl * B * .96, hot ? .035 : .042, { a: hot ? .05 : sl * 1.6, r: .7, lp: hot ? 1100 : 780, det: [-7, 7] }); });
    // 낮은음
    const b = s.bass, bn = b === 3 ? 1 : b === 2 ? q === 0 || q === B / 2 || q === B - 2 && i % 2 === 0 : q === 0; if (bn) { const f = deg(b === 2 && q === B / 2 ? ch + 4 : ch, -1), d = b === 3 ? sl * .7 : b === 2 ? sl * 2.2 : sl * B * .8; this.note('triangle', f, t, d, hot ? .2 : .17, { a: .01, r: .1 }); this.note('sawtooth', f, t, d, hot ? .09 : .05, { a: .01, r: .1, lp: 620 }); }
    // 풀어 치는 화음
    const ar = s.arp[q % s.arp.length]; if (ar !== '.' && !(pass === 0 && j < B * 2)) this.inst.pluck.call(this, deg(T[+ar], 0), t, sl, (hot ? .07 : .06) * (lead === 9 ? 1.6 : 1));
    // 가락: 마디 첫 음은 화음에 맞춘다
    const m = mel[j]; if (lead !== 9 && m !== '-' && m !== '.') { let d = num(m), len = 1; while (j + len < per && mel[j + len] === '-') len++; if (!q && !T.some(v => (v - d) % 7 === 0)) d = [d - 1, d + 1].find(x => T.some(v => (v - x) % 7 === 0)) ?? d; const low = s.r < 52, up = low ? 1 : 0; this.inst[s.lead[lead]].call(this, deg(d, up), t, sl * len * .95, hot ? .15 : .17); }
    // 북. 싸움이 붙으면 어느 곡에나 북이 얹힌다
    if (s.beat) { const k = s.beat[q % s.beat.length]; if (k !== '.') this.drum[k].call(this, t, hot ? .5 : .34); }
    if (!hot && this.heat > .12) { const h = this.heat; if (q === 0 || q === 3 && B === 8) this.drum.k.call(this, t, .42 * h); if (q % 2 === 0) this.drum.h.call(this, t, .6 * h); if (q === (B === 8 ? 4 : 3)) this.drum.t.call(this, t, .6 * h); if (q >= B - 2) this.drum.t.call(this, t, .35 * h); this.note('sawtooth', deg(ch, -1), t, sl * .45, .05 * h, { lp: 800, r: .05 }); }
  },
  // ── 주변 소리 ──
  ambience() {
    const D = AMBI[this.place]; if (!D) return; const t = this.ctx.currentTime, [ty, f, g, w] = D.n; this.ambF.type = ty;
    const u = Math.sin(t * .37) * .6 + Math.sin(t * .83 + 1) * .4; this.ambF.frequency.setTargetAtTime(f * (1 + u * w * .45), t, .3); this.ambG.gain.setTargetAtTime(g * 2.4 * (1 + u * w * .7), t, .4);
    const ev = (n, o) => { const a = this.sfx; this.sfx = this.amb; this.play(n, o); this.sfx = a; };
    for (const n in D.ev) if (Math.random() < D.ev[n] * .06) ev(n, { g: rand(.5, 1), k: rand(.9, 1.1) }); if (this.fire > .05 && Math.random() < this.fire * .5) ev('crackle', { g: this.fire * rand(.4, 1), k: rand(.7, 1.5) });
  },
  // 프레임마다: 싸움의 열기, 가까운 불, 발소리, 위급한 심장 소리
  scene(dt) {
    if (!this.ctx || !G.map) return; const p = G.p, m = G.map, play = G.mode === 'play'; this.place = G.mode === 'title' ? 'title' : AMBI[m.id] ? m.id : regOf(m.id);
    if (!p || G.mode === 'title') { this.heat = 0; this.fire = 0; return; }
    let n = 0; for (const e of G.ents) if (!e.prop && e.awake && e.hp > 0 && hyp(e.x - p.x, e.y - p.y) < 170) { n += e.elite ? 2 : 1; if (!e.seen && play) { e.seen = 1; if (!e.def.boss) this.play('notice', { x: e.x, y: e.y, k: clamp(1.9 - e.r * .12, .6, 1.5) }); } }
    const want = G.boss ? 0 : Math.min(1, n * .34); this.heat += (want - this.heat) * Math.min(1, dt * (want > this.heat ? 2.5 : .45));
    let f = 0; for (const l of m.lamps) if (S.lamps[l.id]) f = Math.max(f, 1 - hyp(l.x - p.x, l.y - p.y) / 110); for (const l of m.braziers || []) f = Math.max(f, 1 - hyp(l.x - p.x, l.y - p.y) / 110); this.fire = Math.max(0, f);
    const dim = S.oil <= 0 || G.snuff > 0 ? 700 : G.mode === 'ui' ? 5200 : 16000; if (dim !== this.dim) { this.dim = dim; this.tone.frequency.setTargetAtTime(dim, this.ctx.currentTime, .25); }
    if (!play) return; const low = S.hp / p.st.maxhp; if (low < .3) { if ((this.ht = (this.ht || 0) - dt) <= 0) { this.ht = .75 + low; this.play('heart', { g: 1 - low * 1.5 }); } } else this.ht = 0;
    if (p.walk && p.dashT <= 0) { const w = Math.floor(p.walk * 4); if (w !== this.foot) { this.foot = w; const s = this.floor(); this.play(s, { g: .75, k: w & 1 ? 1.08 : .94 }); } } else this.foot = -1;
  },
  floor() {
    const p = G.p, m = G.map, id = m.id, r = AMBI[id] ? id : regOf(id), sp = m.T.sp; if (sp && tileAt(p.x, p.y) === 3) { if (sp.k === 'slow') return 'splash'; if (sp.k === 'ice') return 'stone'; if (sp.k === 'hot') return 'sand'; }
    return { hub: 'grass', forest: 'grass', marsh: 'grass', snow: id === 'snow' ? 'snow' : 'stone', dune: id === 'dune' ? 'sand' : 'stone', harbor: 'sand' }[r] || 'stone';
  },
};
