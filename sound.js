/* 뽑기 소리: 파일 없이 브라우저가 그 자리에서 만들어요. 세트마다 연출 시각(초)에 맞춘 소리 목록이 있어요. */
(() => {
let ac, bus, wet, grp, grpW, NOISE;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function wire(ctx) {
  ac = ctx; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = .004; comp.release.value = .18;
  bus = ac.createGain(); bus.connect(comp); comp.connect(ac.destination);
  const n = ac.sampleRate * 2.6 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const p = i / n, k = .55 - .47 * p; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - p, 2.6); } }
  wet = ac.createConvolver(); wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = .9; wet.connect(wg); wg.connect(bus);
  NOISE = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  group();
}
function group() { grp = ac.createGain(); grpW = ac.createGain(); grp.connect(bus); grpW.connect(wet); }
/* 지금까지 울리던 소리를 끊음 (정전, 건너뛰기) */
function cut(T, k = .03) { for (const g of [grp, grpW]) { g.gain.setValueAtTime(1, T); g.gain.setTargetAtTime(0, T, k); } group(); }
const CURVE = (() => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * 3); return c; })();
/* 소리 길: 원음 → (찌그러뜨림) → (필터) → 크기 → 출력 + 울림 */
function path(src, T, o) {
  let x = src; if (o.drive) { const w = ac.createWaveShaper(); w.curve = CURVE; x.connect(w); x = w; }
  if (o.lp || o.bp || o.hp) { const f = ac.createBiquadFilter(), v = o.lp || o.bp || o.hp; f.type = o.lp ? 'lowpass' : o.bp ? 'bandpass' : 'highpass'; f.Q.value = o.q || .7; const [a, b] = [].concat(v); f.frequency.setValueAtTime(a, T); if (b) f.frequency.exponentialRampToValueAtTime(b, T + (o.ft || o.len)); x.connect(f); x = f; }
  const g = ac.createGain(), at = o.at || .004, G = g.gain; G.setValueAtTime(.0001, T);
  if (o.rise) { G.exponentialRampToValueAtTime(o.v, T + o.len - .03); G.linearRampToValueAtTime(.0001, T + o.len); }
  else { G.exponentialRampToValueAtTime(o.v, T + at); if (o.hold) G.setValueAtTime(o.v, T + at + o.hold); G.exponentialRampToValueAtTime(.0001, T + o.len); }
  x.connect(g); g.connect(grp); if (o.rev) { const r = ac.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(grpW); }
}
function osc(T, f, o) { const s = ac.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, T); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, T + (o.glide || o.len)); if (o.det) s.detune.value = o.det; path(s, T, o); s.start(T); s.stop(T + o.len + .05); }
function noise(T, o) { const s = ac.createBufferSource(); s.buffer = NOISE; s.loop = true; path(s, T, o); s.start(T, Math.random() * 2); s.stop(T + o.len + .05); }

/* ===== 재료 ===== */
const knock = T => { for (const d of [0, .28]) { osc(T + d, 205, { to: 125, len: .09, v: .3, type: 'triangle', rev: .25 }); noise(T + d, { len: .03, v: .12, bp: 850, q: 1.2, rev: .2 }); } };
const latch = T => { noise(T, { len: .025, v: .22, bp: 2300, q: 3, rev: .15 }); noise(T + .07, { len: .035, v: .28, bp: 1300, q: 3, rev: .2 }); osc(T + .07, 170, { to: 90, len: .08, v: .2, type: 'triangle' }); };
const whoosh = (T, len = .8, v = .14) => noise(T, { len, v, at: len * .4, bp: [350, 1500], q: .8, ft: len * .5, rev: .4 });
/* 휴대폰 스피커에서도 들리게 낮은 소리에 중간 소리를 섞음 */
const beat = (T, v = 1) => { for (const [d, k] of [[0, 1], [.17, .65]]) { osc(T + d, 95, { to: 44, len: .24, v: .75 * v * k }); osc(T + d, 190, { to: 80, len: .13, v: .34 * v * k, type: 'triangle', drive: 1, lp: 520, rev: .12 }); } };
const boom = (T, v = 1) => { osc(T, 115, { to: 34, len: 1.7, glide: .5, v: .85 * v, rev: .15 }); osc(T, 230, { to: 62, len: .75, glide: .3, v: .42 * v, type: 'triangle', drive: 1, lp: [900, 140], rev: .4 }); noise(T, { len: .5, v: .5 * v, lp: [3800, 160], rev: .7 }); };
const riser = (T, len, v = .2, lo = 50) => { noise(T, { len, v, rise: 1, bp: [260, 5200], q: 1.1, rev: .2 }); for (const d of [-9, 8]) osc(T, hz(lo), { to: hz(lo + 24), len, v: v * .5, rise: 1, type: 'sawtooth', det: d, lp: [320, 3200] }); };
const suck = (T, len, v = .2) => noise(T, { len, v, rise: 1, hp: [900, 3200], rev: .25 });
const strings = (T, notes, len, v = .1, o = {}) => notes.forEach(n => [-8, 7].forEach(d => osc(T, hz(n), { type: 'sawtooth', det: d + Math.random() * 3, len, v: v / Math.sqrt(notes.length), at: o.at || .12, hold: len * .35, lp: o.lp || [700, 2400], ft: o.ft || .5, rev: .7, rise: o.rise })));
const piano = (T, n, v = .3, len = 2.4) => { const f = hz(n); [[1, 1], [2, .5], [3, .24], [4.01, .12], [5.02, .06]].forEach(([k, a], i) => osc(T, f * k, { len: len / (1 + i * .45), v: v * a, at: .003, rev: .45 })); noise(T, { len: .02, v: v * .12, bp: 1900 }); };
const keys = (T, l, v, len) => l.forEach((n, i) => piano(T + i * .012, n, v, len));
const bass = (T, n, v = .5) => { osc(T, hz(n), { len: .7, v, at: .006 }); osc(T, hz(n), { len: .38, v: v * .6, type: 'sawtooth', lp: [1100, 220], q: 1.5, rev: .1 }); };
const tick = (T, hi = 1, v = .22) => { noise(T, { len: .022, v, bp: hi ? 3600 : 2500, q: 5, rev: .35 }); osc(T, hi ? 1850 : 1350, { len: .03, v: v * .22, rev: .3 }); };
const brush = (T, len = .3, v = .08) => noise(T, { len, v, at: len * .35, hp: 4200, rev: .2 });
const cymbal = (T, v = .16, len = 2.6) => noise(T, { len, v, hp: [5200, 2600], rev: .5 });
const drum = (T, v = 1, f = 92) => { osc(T, f * 1.7, { to: f * .62, len: .5, glide: .14, v: .7 * v, rev: .35 }); osc(T, f * 2.6, { to: f, len: .2, v: .3 * v, type: 'triangle', drive: 1, lp: 800, rev: .4 }); noise(T, { len: .07, v: .22 * v, bp: 480, rev: .4 }); };
const braam = (T, n = 38, len = 2.2, v = .3) => { for (const [k, d] of [[0, -11], [0, 9], [7, 4], [12, -5]]) osc(T, hz(n + k), { type: 'sawtooth', det: d, drive: 1, len, v: v * .55, at: .05, hold: len * .25, lp: [260, 1700], ft: .35, q: 1.2, rev: .6 }); };
const bell = (T, n, v = .2, len = 3) => { const f = hz(n); [[1, 1, 1], [2, .55, .8], [2.76, .35, .5], [5.4, .14, .25]].forEach(([k, a, l]) => osc(T, f * k, { len: len * l, v: v * a, at: .002, rev: .6 })); };
const sleigh = (T, v = .1) => { noise(T, { len: .11, v, bp: 7200, q: 3.5, rev: .3 }); for (const f of [4350, 5620, 6930]) osc(T, f, { len: .14, v: v * .22, rev: .25 }); };
const roll = (T, len, v) => { for (let x = 0; x < len; x += .075) drum(T + x, v * (.18 + .82 * Math.pow(x / len, 1.6)), 78); };
const ding = (T, l, v) => l.forEach((f, i) => osc(T + i * .08, f, { len: .9, v, at: .008 }));
const at = (list, f) => list.map(x => [x[0] ?? x, T => f(T, x[1])]);

/* ===== 세트 ===== */
const SOUNDS = {
  noir: { name: '누아르', desc: '똑딱이는 초침, 낮은 피아노와 베이스. 조용히 조여 오는 보스 느낌이에요.',
    R: [...at([1.3, 1.7, 2.02], (T) => tick(T, 0)), [1.35, T => bass(T, 38, .42)], [2.02, latch], [2.12, T => whoosh(T, .8, .1)], [2.75, T => brush(T, .5, .09)], [3.8, T => { bass(T, 38, .5); keys(T, [53, 57, 60, 64], .13, 1.9); }]],
    SR: [...at([[1.3, 1], [1.7, 0], [2.1, 1], [2.5, 0], [2.75, 1], [2.95, 0]], tick), [1.35, T => bass(T, 38, .42)], [2.1, T => { bass(T, 41, .5); keys(T, [65, 69, 72], .1, 1.6); }], [3.02, latch], [3.1, T => { strings(T, [50, 57, 62], .88, .16, { rise: 1, lp: [400, 2800], ft: .85 }); suck(T, .88, .13); }], [4, T => { boom(T, .55); keys(T, [38, 50, 53, 57, 60, 64], .2, 3); cymbal(T, .12); }], [5.1, T => { bass(T, 38, .5); keys(T, [69, 72, 76], .13, 2.2); }]],
    SSR: [...at([[1.3, 1], [1.7, 0], [2.1, 1], [2.5, 0]], tick), [1.35, T => bass(T, 38, .42)], [2.02, T => { bass(T, 41, .5); keys(T, [65, 69, 72], .1, 1.6); }], [2.75, cut], [2.95, T => piano(T, 33, .5, 2.6)], ...at([[3.75, 1], [4, 0], [4.25, 1], [4.42, 0], [4.58, 1], [4.7, 0], [4.8, 1], [4.89, 0]], (T, h) => tick(T, h, .3)), [3.8, T => { strings(T, [45, 52, 57, 58], 1.17, .24, { rise: 1, lp: [300, 3400], ft: 1.1 }); riser(T, 1.17, .12, 45); }], [5, T => { cut(T, .015); boom(T, 1); keys(T, [26, 38, 45, 50], .3, 3.4); cymbal(T, .16); }], [5.4, T => whoosh(T, 1.4, .13)], [6.95, T => { strings(T, [50, 57], 2, .06, { at: .5, lp: 700 }); piano(T, 57, .13, 1.6); }], ...at([[7.4, 1], [7.9, 0], [8.4, 1]], (T, h) => tick(T, h, .15)), [8.1, T => suck(T, .83, .22)], [8.95, T => { cut(T, .015); boom(T, .85); keys(T, [38, 45, 53, 57, 60, 64, 69], .2, 4.4); strings(T, [50, 57, 60, 64, 69], 4.2, .2); cymbal(T, .2, 3.4); }], [9.75, T => { boom(T, .75); bass(T, 38, .6); keys(T, [26, 38, 76], .22, 3); }]] },
  heart: { name: '심장박동', desc: '쿵쿵 뛰는 심장이 점점 빨라지다가 문이 열리며 터져요. 제일 긴박해요.',
    R: [...at([[1.35, .75], [1.95, .85]], beat), [2.02, latch], [2.12, T => whoosh(T, .8, .12)], [3.05, T => boom(T, .4)], [3.8, T => strings(T, [57, 61, 64], 1.3, .13)]],
    SR: [...at([[1.35, .75], [1.85, .85], [2.3, .95], [2.68, 1]], beat), [2.1, T => bell(T, 69, .1, 1.6)], [3.02, latch], [3.1, T => riser(T, .88, .24)], [4, T => { boom(T, .9); strings(T, [45, 57, 61, 64, 69], 2.6, .22); }], [5.1, T => { drum(T, .8); bell(T, 81, .1, 2); }]],
    SSR: [...at([[1.35, .75], [1.85, .85], [2.35, .95]], beat), [2.02, T => bell(T, 69, .1, 1.6)], [2.75, cut], ...at([[2.98, .6], [3.5, .75], [3.92, .9], [4.27, 1], [4.55, 1], [4.77, 1]], beat), [3.78, T => riser(T, 1.2, .32)], [5, T => { cut(T, .015); boom(T, 1.1); braam(T, 33, 1.7, .22); }], [5.4, T => whoosh(T, 1.4, .15)], [6.95, T => strings(T, [45, 52], 2, .08, { at: .5, lp: 500 })], ...at([[7, .55], [7.75, .6], [8.4, .7]], beat), [8.05, T => riser(T, .88, .24, 57)], [8.95, T => { cut(T, .015); boom(T, 1); strings(T, [45, 57, 61, 64, 69, 73], 4.4, .3); cymbal(T, .18, 3.2); }], [9.75, T => { boom(T, .9); drum(T, .9); bell(T, 81, .12, 3); }]] },
  epic: { name: '영화 예고편', desc: '큰북이 몰아치고 저음이 웅장하게 깔려요. 스케일이 제일 커요.',
    R: [[1.35, T => drum(T, .6)], [1.85, T => drum(T, .75)], [2.02, latch], [2.12, T => whoosh(T, .8, .13)], [3.05, T => drum(T, .9)], [3.8, T => { drum(T, .8, 78); strings(T, [50, 57, 62], 1.35, .16); }]],
    SR: [...at([[1.35, .6], [1.8, .7], [2.1, .95], [2.45, .6], [2.62, .7], [2.79, .85]], drum), [3.02, latch], [3.1, T => { riser(T, .88, .22); roll(T, .85, .55); }], [4, T => { boom(T, .9); braam(T, 38, 2, .3); cymbal(T, .16); }], [5.1, T => { drum(T, 1); strings(T, [62, 66, 69], 1.8, .15); }]],
    SSR: [...at([[1.35, .6], [1.8, .7], [2.02, .95], [2.4, .7]], drum), [2.75, cut], [2.95, T => braam(T, 26, 1.1, .16)], [3.75, T => { riser(T, 1.23, .3); roll(T, 1.2, .8); }], [5, T => { cut(T, .015); boom(T, 1.1); braam(T, 38, 2.4, .42); cymbal(T, .2); }], [5.75, T => drum(T, .8, 70)], [6.95, T => strings(T, [50, 57, 62], 2, .1, { at: .6, lp: 800 })], [7.9, T => drum(T, .4, 70)], [8.1, T => { roll(T, .82, .6); suck(T, .83, .22); }], [8.95, T => { cut(T, .015); boom(T, 1.1); strings(T, [38, 50, 57, 62, 66, 69, 74], 4.4, .36); braam(T, 38, 2.6, .26); cymbal(T, .24, 3.6); }], [9.75, T => { boom(T, 1); drum(T, 1.1, 74); }], [10.15, T => drum(T, .5)]] },
  xmas: { name: '크리스마스 밤', desc: '썰매 방울이 다가오다가 북이 몰아치고 큰 종이 울려요. 두근거리지만 무섭진 않아요.',
    R: [...at([1.3, 1.5, 1.7, 1.9], T => sleigh(T, .1)), [2.02, latch], [2.12, T => whoosh(T, .8, .1)], ...at([2.8, 2.95, 3.1, 3.25], T => sleigh(T, .08)), [3.8, T => { bell(T, 74, .15, 2); strings(T, [50, 57, 62], 1.35, .1); }]],
    SR: [...at([[1.3, .07], [1.5, .08], [1.7, .09], [1.9, .1], [2.1, .13], [2.3, .11], [2.5, .12], [2.7, .13], [2.9, .14]], sleigh), [2.1, T => bell(T, 69, .16, 2)], [3.02, latch], [3.1, T => { roll(T, .87, .55); strings(T, [57, 61, 64, 67], .88, .18, { rise: 1, ft: .85 }); }], [4, T => { boom(T, .55); bell(T, 62, .28, 3.2); strings(T, [50, 57, 62, 66, 69], 2.6, .22); cymbal(T, .13); }], [5.1, T => { bell(T, 74, .15, 2); bell(T + .18, 78, .11, 2); }]],
    SSR: [...at([[1.3, .08], [1.5, .09], [1.7, .1], [1.9, .11], [2.1, .13], [2.3, .13], [2.5, .14]], sleigh), [2.02, T => bell(T, 69, .16, 2)], [2.75, cut], [2.98, T => bell(T, 50, .24, 3)], ...at([[3.75, .07], [3.9, .08], [4.05, .1], [4.2, .11], [4.32, .12], [4.44, .14], [4.55, .15], [4.65, .16], [4.75, .17], [4.84, .18]], sleigh), [3.78, T => { roll(T, 1.18, .75); strings(T, [45, 57, 61, 64, 67], 1.2, .26, { rise: 1, ft: 1.15 }); }], [5, T => { cut(T, .015); boom(T, .9); bell(T, 50, .34, 3.6); bell(T, 62, .22, 3); cymbal(T, .17); }], [5.4, T => whoosh(T, 1.4, .11)], [6.95, T => strings(T, [55, 62, 66], 2, .08, { at: .6, lp: 900 })], ...at([[7, 74], [7.5, 78], [8, 81]], (T, n) => bell(T, n, .07, 1.6)), [8.1, T => { roll(T, .82, .45); suck(T, .83, .15); }], [8.95, T => { cut(T, .015); boom(T, .85); strings(T, [38, 50, 57, 62, 66, 69, 74], 4.4, .32); bell(T, 62, .28, 4); cymbal(T, .2, 3.4); }], ...at([[9.3, 74], [9.5, 78], [9.75, 81], [10.05, 86]], (T, n) => bell(T, n, .13, 2.6)), [9.75, T => boom(T, .6)]] },
  pop: { name: '뾰롱', desc: '원래 있던 밝고 가벼운 소리예요.',
    R: [[3, T => ding(T, [784, 1175], .06)]], SR: [[2.1, T => ding(T, [659, 988], .06)], [4, T => ding(T, [523, 659, 784, 1047], .08)]],
    SSR: [[2, T => ding(T, [659, 988], .06)], [3.8, T => osc(T, 110, { to: 440, len: 1.2, v: .1 })], [5, T => ding(T, [523, 659, 784, 1047, 1319], .09)], [9, T => ding(T, [784, 988, 1175, 1568, 1976], .08)]] }
};
/* 화면을 눌러 끝으로 넘겼을 때 짧게 나는 마무리 소리 */
const LAND = {
  noir: (T, r) => { if (r === 'SSR') boom(T, .8); bass(T, 38, .5); keys(T, r === 'R' ? [53, 57, 60] : [38, 53, 57, 60, 64], .16, 2.4); }, heart: (T, r) => { boom(T, r === 'R' ? .45 : .9); strings(T, [57, 61, 64], r === 'R' ? 1 : 2.4, .18); },
  epic: (T, r) => { drum(T, .9); if (r !== 'R') { boom(T, .9); braam(T, 38, 1.8, .26); } }, xmas: (T, r) => { bell(T, r === 'R' ? 74 : 62, .22, 2.6); if (r !== 'R') { boom(T, .6); strings(T, [50, 57, 62, 66], 2.2, .18); } }, pop: T => ding(T, [784, 1175], .06)
};
let sndTry = null;
const setOf = r => { const k = sndTry || (D.snd || {})[r]; return SOUNDS[k] ? k : 'pop'; };
const live = () => mem.snd && ac && ac.state !== 'closed';
function sndOn(ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; if (ctx && ctx !== ac) wire(ctx); if (!ac) wire(new (window.AudioContext || window.webkitAudioContext)()); if (ac.state !== 'running') ac.resume(); bus.gain.value = Math.min(150, Math.max(0, D.vol ?? 100)) / 100; } catch (e) { ac = null; } }
const evs = (k, r) => [[.65, knock], ...SOUNDS[k][r]].sort((a, b) => a[0] - b[0]);
function cue(r, a, b) { if (!live()) return; for (const [t, f] of evs(setOf(r), r)) if (a < t && b >= t) try { f(ac.currentTime + .01); } catch (e) {} }
function hush(k = .06) { if (ac) cut(ac.currentTime, k); }
function land(r) { if (live()) { hush(.03); LAND[setOf(r)](ac.currentTime + .02, r); } }
function deal(n) { if (live()) { hush(.15); for (let i = 0; i < n; i++) noise(ac.currentTime + .03 + i * .055, { len: .06, v: .1, bp: [1600, 3200], q: 1, rev: .2 }); } }
Object.assign(window, { cue, hush, land, deal, sndOn, trySound: k => { sndTry = k; }, sndTest: { wire, evs, off: () => { ac = null; } } });
})();
