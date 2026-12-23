/* 해일 가챠 본체. 글자·그림·확률은 data.json에 있고, edit.html에서 고쳐요. */
const EDIT = new URLSearchParams(location.search).has('edit') && parent !== window;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const src = v => /^(data:image\/|blob:|https?:\/\/|img\/)/.test(v) ? v : 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(v) + '=w1200';
const STARS = { SSR: 5, SR: 4, R: 3 }, RANK = { SSR: 0, SR: 1, R: 2 };
let D, theme = 0, mem = { own: {}, hist: [], snd: false };
const KEY = 'haeil-gacha-v2';
if (!EDIT) try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const save = () => { if (!EDIT) try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
const has = c => EDIT || !!mem.own[c.id];
const cardOf = id => D.cards.find(c => c.id === id);
/* 에디터에서 화면의 글자를 바로 고칠 수 있게 표시 */
const zkey = p => p.startsWith('text.') ? p.slice(5) : /\.sub$/.test(p) ? 'sub' : /\.line$/.test(p) ? 'bookLine' : /^themes/.test(p) ? 'theme' : 'name';
/* 글씨 크기: data.json의 size(%)를 --z-이름 값으로 넣음 */
const zc = v => Math.min(200, Math.max(50, +v || 100)) / 100;
function sizes() { const st = $('#stage').style; [...st].filter(k => k.startsWith('--z-')).forEach(k => st.removeProperty(k)); for (const [k, v] of Object.entries(D.size || {})) if (/^\w+$/.test(k)) st.setProperty('--z-' + k, zc(v)); }
const e = (path, v, z = zkey(path)) => { const f = ` data-z="${z}" style="font-size:calc(1em * var(--z-${z}, 1))"`; return EDIT ? `<span class="ed"${f} data-e="${path}" contenteditable="plaintext-only" spellcheck="false">${esc(v)}</span>` : `<span${f}>${esc(v)}</span>`; };
const T = (k, z) => e('text.' + k, D.text[k], z), idx = c => D.cards.indexOf(c);

const EMPTY = '<div class="empty"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 14l10 26 26 10-26 10-10 26-10-26-26-10 26-10z" fill="#c9995a"/></svg><span>그림 준비 중</span></div>';
function fit(c) {
  const x = c.x ?? 50, y = c.y ?? 20, z = c.z || 1;
  return c.mode === 'sil' ? `transform:translate(${(x - 50) * .6}%,${(y - 50) * .6}%) scale(${z})` : `object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%`;
}
function art(c) { return c.img ? `<img src="${esc(src(c.img))}" alt="${esc(c.name)}" draggable="false" style="${fit(c)}" data-c="${esc(c.id)}">` : EMPTY; }
document.addEventListener('error', ev => { const i = ev.target; if (i.tagName === 'IMG' && i.dataset.c) { i.outerHTML = EMPTY.replace('준비 중', '못 불러옴'); } }, true);

const ICON = { tk: '<path d="M3 8h18v3a1.500 1.500 0 0 0 0 3v3H3v-3a1.500 1.500 0 0 0 0-3zM14 8v9"/>', book: '<path d="M12 6Q8 3 3 4v14q5-1 9 2 4-3 9-2V4q-5-1-9 2zM12 6v14"/>', find: '<circle cx="11" cy="11" r="6"/><path d="M15.500 15.500L20 20"/>', log: '<path d="M6 4h12v16H6zM9 9h6M9 13h6M9 17h3"/>', on: '<path d="M4 10v4h4l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 10v4h4l5 4V6L8 10zM16.500 9.500l5 5M21.500 9.500l-5 5"/>', star: '<path d="M12 2l2.600 7.400L22 12l-7.400 2.600L12 22l-2.600-7.400L2 12l7.400-2.600z" fill="currentColor"/>', say: '<path d="M4 5h16v11h-9l-5 4v-4H4zM8 9h8M8 12h5"/>', set: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M5.600 18.400l2.200-2.200M16.200 7.800l2.200-2.200"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', down: '<path d="M5 9l7 7 7-7" stroke-width="3.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
const ic = (n, s = 20) => `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" style="width:${s}px;height:${s}px">${ICON[n]}</svg>`;
const tierHTML = (r, s) => `<span class="tr ${r}" style="font-size:${s}px">${r[0]}<small>${r.slice(1)}</small></span>`;
const plate = (w, id, stops, line) => `<svg class="pl" aria-hidden="true" viewBox="0 0 ${w} 68"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}</linearGradient></defs><path d="M14 2H${w - 2}V54L${w - 14} 66H2V14z" fill="url(#${id})" stroke="${line}" stroke-width="1.500"/><path d="M17 7H${w - 7}V52L${w - 16} 61H7V17z" fill="none" stroke="${line}" stroke-width=".8" opacity=".7"/></svg>`;

/* ===== 메인 ===== */
let open = false, view = null, si = 0, slideT;
const NONE = { id: '', rarity: 'R', name: '카드가 없어요', img: '' };
/* 메인에 보일 카드들: 처음에는 핀 꽂은 카드 전부, 테마를 고르면 그 테마의 핀 카드(없으면 대표 카드) */
function slides() {
  const pins = (D.pins || []).map(cardOf).filter(c => c && D.themes.some(t => t.id === c.theme)), t = D.themes.find(t => t.id === view), l = t ? pins.filter(c => c.theme === t.id) : pins; if (l.length) return l;
  const th = t || D.themes[0]; return [cardOf(th.hero) || D.cards.find(c => c.theme === th.id) || NONE];
}
const face = t => { const c = cardOf(t.hero) || D.cards.find(k => k.theme === t.id); return `<span class="disc">${c && c.img ? `<img src="${esc(src(c.img))}" alt="" data-c="${esc(c.id)}">` : EMPTY}</span>`; };
function home() {
  const l = slides(), own = D.cards.filter(c => mem.own[c.id]).length; if (si >= l.length) si = 0;
  $('#home').innerHTML = `<img class="bg" src="img/bg_black.webp" alt="">${l.map(c => `<div class="hero ${c.mode === 'sil' ? 'cut' : ''}">${art(c)}</div>`).join('')}<img class="bg" src="img/fg_snow.webp" alt="" draggable="false"><div class="vt"></div><div class="vb"></div>
    <div class="top"><h1>${T('title')}</h1><span class="chip">${ic('tk', 19)}${T('ticket')}</span><span class="chip">${ic('book', 18)}${own} / ${D.cards.length}</span></div>
    <div class="rail" id="rail"></div><div class="who"></div>
    <div class="go"><button class="one" data-pull="1">${plate(118, 'ga', ['#2c2420', '#1a1512', '#2c2420'], '#e9c48a')}<b>${T('one')}</b><small>${T('oneSub')}</small></button><button class="ten" data-pull="10">${plate(226, 'gb', ['#fff0c8', '#e3b458', '#b98326'], '#fff3d0')}<b>${T('ten')}</b><small>${T('tenSub')}</small></button></div>
    <div class="pills"><button data-pop="rate">${ic('find', 17)}${T('rate')}</button><button data-pop="hist">${ic('log', 17)}${T('hist')}</button><button class="snd" data-snd aria-pressed="${mem.snd}" aria-label="소리">${ic(mem.snd ? 'on' : 'off', 19)}</button></div>`;
  slide(si);
}
function slide(n) {
  const l = slides(); si = (n + l.length) % l.length; const h = l[si], ti = Math.max(0, D.themes.findIndex(t => t.id === (h.theme || view))), th = D.themes[ti]; theme = ti;
  $$('#home .hero').forEach((x, i) => { x.classList.toggle('on', i === si); x.setAttribute('aria-hidden', i !== si); });
  const rest = D.themes.map((t, i) => [t, i]).filter(([, i]) => i !== ti);
  $('#rail').innerHTML = `<button class="th cur" aria-expanded="false" aria-label="테마 바꾸기, 지금은 ${esc(th.name)}">${face(th)}<i>${ic('down', 13)}</i><b>${e(`themes.${ti}.name`, th.name)}</b></button>${rest.map(([t, i], n) => `<button class="th x" data-th="${i}" style="top:${(n % 4 + 1) * 92}px;right:${Math.floor(n / 4) * 74}px">${face(t)}<b><span style="font-size:calc(1em * var(--z-theme, 1))">${esc(t.name)}</span></b></button>`).join('')}`;
  const line = '<svg aria-hidden="true" viewBox="0 0 160 10" preserveAspectRatio="none"><path d="M0 5H160" stroke="#e9c48a"/></svg>';
  $('.who').innerHTML = `${tierHTML(h.rarity, 62)}<div class="nm1">${e(`cards.${idx(h)}.name`, h.name)}</div><div class="sb1">${e(`themes.${ti}.sub`, th.sub)}</div><div class="dots">${line}${l.length > 1 ? l.map((c, i) => `<button data-si="${i}" aria-label="${i + 1}번째 그림, ${esc(c.name)}" ${i === si ? 'aria-current="true"' : ''}><i></i></button>`).join('') : '<span><i></i></span>'}${line}</div>`;
  open = false; rail(false); clearTimeout(slideT); if (l.length > 1) slideT = setTimeout(auto, Math.max(2, +D.pinSec || 5) * 1000);
}
/* 자동 전환: 다른 걸 하고 있을 때는 기다림 */
function auto() { if (page === 'home' && !run && !open && !document.hidden && $('#pop').hidden && !document.activeElement.closest('.ed')) return slide(si + 1); clearTimeout(slideT); if (page === 'home') slideT = setTimeout(auto, 1000); }
function rail(o) {
  open = o; const c = $('.th.cur'); if (!c) return; c.setAttribute('aria-expanded', o); c.classList.toggle('open', o);
  const xs = $$('.th.x'); xs.forEach((b, i) => { const d = (o ? i : xs.length - 1 - i) * .07; b.style.transitionDelay = `${d}s,${d}s,${o ? 0 : .5}s`; b.style.transform = o ? 'none' : `translate(${Math.floor(i / 4) * 74}px,${-92 * (i % 4 + 1)}px) scale(.5)`; b.style.opacity = +o; b.style.visibility = o ? 'visible' : 'hidden'; });
}

/* ===== 도감 · 대사집 · 설정 ===== */
let bt = 'all', sure = 0;
const mini = (c, o = {}) => `<button class="mc ${c.rarity}" data-det="${esc(c.id)}" aria-label="${esc(c.name)} ${c.rarity}"><span class="pic2">${art(c)}</span>${tierHTML(c.rarity, 19)}${o.nw ? '<em>NEW</em>' : ''}${o.n > 1 ? `<u>×${o.n}</u>` : ''}<span class="mn">${esc(c.name)}</span></button>`;
function book() {
  const of = t => t === 'all' ? D.cards : D.cards.filter(c => c.theme === t), l = of(bt).slice().sort((a, b) => RANK[a.rarity] - RANK[b.rarity]), n = D.cards.filter(has).length;
  $('#book').innerHTML = `<header><h2>${T('nav2', 'head')}</h2><div class="mt"><i style="width:${n / Math.max(1, D.cards.length) * 100}%"></i></div><span>${n} / ${D.cards.length}</span></header><div class="tabs">${[{ id: 'all', name: '전체' }, ...D.themes].map(t => `<button data-bt="${esc(t.id)}" aria-pressed="${bt === t.id}">${esc(t.name)} ${of(t.id).filter(has).length}/${of(t.id).length}</button>`).join('')}</div><div class="scroll"><div class="grid">${l.map(c => has(c) ? mini(c, { n: mem.own[c.id] }) : `<div class="lk ${c.rarity}" aria-label="아직 못 뽑은 ${c.rarity} 카드">${tierHTML(c.rarity, 24)}<span>?</span></div>`).join('')}</div></div>`;
}
function lines() {
  const l = D.cards.filter(c => c.rarity === 'SSR');
  $('#lines').innerHTML = `<header><h2>${T('nav3', 'head')}</h2></header><div class="scroll">${l.map(c => has(c) ? `<div class="ln"><span class="disc">${c.img ? `<img src="${esc(src(c.img))}" alt="" data-c="${esc(c.id)}">` : EMPTY}</span><div><small>${esc(c.name)}</small><p>${e(`cards.${idx(c)}.line`, c.line || (EDIT ? '대사를 적어 주세요' : '…'))}</p></div><button data-re="${esc(c.id)}" aria-label="${esc(c.name)} 연출 다시 보기">${ic('play', 18)}</button></div>` : '<div class="ln no"><span class="disc"></span><div><small>SSR</small><p>아직 듣지 못한 대사예요</p></div></div>').join('')}</div>`;
}
function sets() {
  $('#sets').innerHTML = `<header><h2>${T('nav4', 'head')}</h2></header><div class="scroll"><div class="st1"><span>소리</span><button data-snd aria-pressed="${mem.snd}">${mem.snd ? '켜짐' : '꺼짐'}</button></div><div class="st1"><span>모은 카드와 기록</span><button data-reset>${sure ? '한 번 더 누르면 지워져요' : '지우기'}</button></div><p class="nt">카드는 지금 쓰는 브라우저에만 저장돼요. 다른 기기나 다른 브라우저에서는 처음부터 모으게 돼요.</p></div>`;
}
const PAGES = { home, book, lines, sets }; let page = 'home';
function go(p) {
  page = p; PAGES[p](); $$('.page').forEach(x => x.hidden = x.id !== p);
  $('#nav').innerHTML = [['home', 'star'], ['book', 'book'], ['lines', 'say'], ['sets', 'set']].map(([k, i], n) => `<button data-go="${k}" ${k === p ? 'aria-current="page"' : ''}>${ic(i, 24)}<span>${T('nav' + (n + 1))}</span></button>`).join('');
}

/* ===== 뽑기 ===== */
function roll(sureUp) { const r = D.rates, a = +r.SSR, b = +r.SR, x = Math.random() * (sureUp ? a + b : a + b + +r.R); return x < a ? 'SSR' : x < a + b ? 'SR' : 'R'; }
function pickCard(r) {
  const th = D.themes[theme], all = D.cards.filter(c => c.rarity === r), mine = D.onlyTheme && th ? all.filter(c => c.theme === th.id) : all, p = mine.length ? mine : all.length ? all : D.cards;
  return p[Math.floor(Math.random() * p.length)];
}
function draw(n) {
  const o = Array.from({ length: n }, () => pickCard(roll())); if (n === 10 && D.guarantee && o.every(c => c.rarity === 'R')) o[9] = pickCard(roll(true));
  const seen = new Set(Object.keys(mem.own)), l = o.map(c => { const nw = !seen.has(c.id); seen.add(c.id); return { c, nw }; });
  o.forEach(c => mem.own[c.id] = (mem.own[c.id] || 0) + 1); mem.hist = [{ t: Date.now(), l: o.map(c => [c.rarity, c.name]) }, ...mem.hist].slice(0, 30); save(); return l;
}
let run = null;
function start(list, o = {}) {
  end(); const w = $('#play'); w.hidden = false; run = { list, i: 0, n: o.n, solo: o.solo, s: null };
  w.innerHTML = `<div id="host"></div><div class="cnt"></div><button class="skip" data-skip>SKIP</button><div class="nx" hidden><span>${T('next')}</span></div><button class="allb" data-skip ${list.length > 1 ? '' : 'hidden'}>${T('all')}</button>`;
  step(o.at);
}
function step(at) {
  const { list, i } = run, { c, nw } = list[i]; $('#host').innerHTML = ''; const s = run.s = new Scene($('#host'), c);
  if (nw) s.el.querySelector('.nm').insertAdjacentHTML('beforeend', '<em class="nw">NEW</em>');
  $('.cnt').innerHTML = list.length > 1 ? list.map((x, k) => `<i class="${k < i ? x.c.rarity : k === i ? 'now' : ''}"></i>`).join('') : ''; $('.nx').hidden = true;
  s.done = () => { if (!run || run.s !== s) return; $('.nx').hidden = false; if (list.length === 1) $('.nx span').innerHTML = run.solo ? '화면을 눌러 닫기' : '화면을 눌러 계속'; const d = $('.cnt .now'); if (d) d.className = 'now ' + c.rarity; };
  if (at != null) { s.seek(at); s.stop(); } else s.play(i ? s.c.quick : 0);
}
function next() { if (!run) return; const s = run.s; if (s.on) { if (s.tier === 'SSR' && s.t < 6.9) return s.seek(6.9); return s.finish(); } if (s.t < s.c.end) return; if (++run.i < run.list.length) step(); else run.solo ? end(true) : result(); }
function end(home) { if (run && run.s) { run.s.done = null; run.s.stop(); } run = null; $('#play').hidden = true; $('#play').innerHTML = ''; if (home) go(page); }
function result() {
  const { list, n } = run; if (run.solo) return end(true); if (run.s) { run.s.done = null; run.s.stop(); } let k = 0;
  $('#play').innerHTML = `<div class="res"><h2>${T('result')}</h2><div class="rows${list.length === 1 ? ' one1' : ''}">${(list.length === 10 ? [3, 4, 3] : [list.length]).map(m => `<div>${list.slice(k, k += m).map(x => mini(x.c, { nw: x.nw })).join('')}</div>`).join('')}</div><div class="rb"><button data-end>${T('back')}</button><button class="gold" data-pull="${n}">${T('again')}</button></div></div>`;
  $$('.rows .mc').forEach((b, i) => b.style.animationDelay = i * 55 + 'ms');
}

/* ===== 팝업 ===== */
function pop(h) { $('#pop').innerHTML = `<div class="box" role="dialog" aria-modal="true"><button class="cl" data-x aria-label="닫기">${ic('x', 22)}</button>${h}</div>`; $('#pop').hidden = false; $('#pop .cl').focus({ preventScroll: true }); }
const POP = {
  rate() { const n = D.themes[theme]; pop(`<h3>${esc(D.text.rate)}</h3><ul>${['SSR', 'SR', 'R'].map(r => `<li>${tierHTML(r, 26)}<span>${+D.rates[r]}%</span></li>`).join('')}</ul><p>${D.onlyTheme ? `지금은 '${esc(n.name)}' 테마 카드만 나와요. 테마는 오른쪽 위 동그라미에서 바꿔요.` : '모든 테마의 카드가 나와요.'}${D.guarantee ? '<br>10회 뽑기는 SR 이상이 1장은 꼭 나와요.' : ''}</p>`); },
  hist() { pop(`<h3>${esc(D.text.hist)}</h3>${mem.hist.length ? mem.hist.map(h => `<div class="hs"><small>${new Date(h.t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small><p>${h.l.map(([r, n]) => `<span class="${r}">${r} ${esc(n)}</span>`).join(', ')}</p></div>`).join('') : '<p>아직 뽑은 카드가 없어요.</p>'}`); }
};
function detail(c) { pop(`<div class="big">${c.img ? `<img src="${esc(src(c.img))}" alt="${esc(c.name)}" data-c="${esc(c.id)}">` : EMPTY}</div>${tierHTML(c.rarity, 30)}<h3>${esc(c.name)}</h3>${c.line ? `<p class="q">“${esc(c.line)}”</p>` : ''}${c.desc ? `<p class="ds">${esc(c.desc)}</p>` : ''}<button class="gold" data-re="${esc(c.id)}">연출 다시 보기</button>`); }

/* ===== 소리: 아주 작은 노크와 반짝임 ===== */
let ac;
function tone(f, at, len, vol, type = 'sine', to) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02); }
function cue(tier, a, b) {
  if (!mem.snd || !ac) return; const hit = k => a < k && b >= k, ch = (l, v) => l.forEach((f, i) => tone(f, i * .08, .9, v));
  if (hit(.65) || hit(.93)) { tone(210, 0, .07, .16, 'triangle', 120); tone(900, 0, .02, .03, 'triangle'); }
  if (tier === 'R' && hit(3)) ch([784, 1175], .05);
  if (tier === 'SR') { if (hit(2.1)) ch([659, 988], .05); if (hit(4)) ch([523, 659, 784, 1047], .07); }
  if (tier === 'SSR') { if (hit(2)) ch([659, 988], .05); if (hit(3.8)) tone(110, 0, 1.2, .08, 'sine', 440); if (hit(5)) ch([523, 659, 784, 1047, 1319], .08); if (hit(9)) ch([784, 988, 1175, 1568, 1976], .07); }
}

/* ===== 누르기 ===== */
document.addEventListener('click', ev => {
  const t = ev.target; if (t.closest('.ed')) { ev.preventDefault(); return; }
  const q = s => t.closest(s); let b;
  if (mem.snd && !ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {}
  if (b = q('[data-x]')) return void ($('#pop').hidden = true);
  if (t.id === 'pop') return void ($('#pop').hidden = true);
  if (b = q('[data-re]')) { $('#pop').hidden = true; return start([{ c: cardOf(b.dataset.re) }], { solo: true }); }
  if (b = q('[data-det]')) return detail(cardOf(b.dataset.det));
  if (b = q('[data-pull]')) { const n = +b.dataset.pull; if (!D.cards.length) return; return start(EDIT ? Array.from({ length: n }, () => ({ c: pickCard(roll()) })) : draw(n), { n }); }
  if (q('[data-end]')) return end(true);
  if (q('[data-skip]')) return run && (run.solo ? end(true) : result());
  if (b = q('.th.cur')) return rail(!open);
  if (b = q('[data-th]')) { view = D.themes[+b.dataset.th].id; si = 0; return home(); }
  if (b = q('[data-si]')) return slide(+b.dataset.si);
  if (open && !q('.rail')) rail(false);
  if (b = q('[data-pop]')) return POP[b.dataset.pop]();
  if (b = q('[data-go]')) { sure = 0; if (page === 'home' && b.dataset.go === 'home') { view = null; si = 0; } return go(b.dataset.go); }
  if (b = q('[data-bt]')) { bt = b.dataset.bt; const x = $('.tabs').scrollLeft; book(); $('.tabs').scrollLeft = x; return; }
  if (q('[data-snd]')) { mem.snd = !mem.snd; save(); if (mem.snd) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); tone(784, 0, .4, .06); } catch (x) {} } return PAGES[page](); }
  if (q('[data-reset]')) { if (!sure) { sure = setTimeout(() => { sure = 0; if (page === 'sets') sets(); }, 3000); return sets(); } clearTimeout(sure); sure = 0; mem.own = {}; mem.hist = []; save(); return sets(); }
  if (q('#play') && run && !q('button')) next();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#pop').hidden) $('#pop').hidden = true; else if ((ev.key === ' ' || ev.key === 'Enter') && run && !ev.target.closest('button,.ed')) { ev.preventDefault(); next(); } });

/* 메인 그림 옆으로 밀기 */
let sx = null;
$('#home').addEventListener('pointerdown', ev => { sx = ev.target.closest('button,.ed') ? null : [ev.clientX, ev.clientY]; });
$('#home').addEventListener('pointerup', ev => { if (!sx) return; const x = ev.clientX - sx[0], y = ev.clientY - sx[1]; sx = null; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) && slides().length > 1) slide(si + (x < 0 ? 1 : -1)); });

/* ===== 화면 크기 ===== */
function size() {
  const w = innerWidth, h = innerHeight, phone = w < 600 && w / h < .9, s = phone ? w / 390 : Math.min(h / 844, 1.25), H = phone ? Math.max(600, h / s) : 844, st = $('#stage').style;
  st.height = H + 'px'; st.transform = `scale(${s})`; st.left = (w - 390 * s) / 2 + 'px'; st.setProperty('--k', Math.max(1, H / 844)); st.setProperty('--c', Math.max(0, (844 - H) / 2) + 'px'); if (H > 844) st.setProperty('--c', (844 - H) / 2 + 'px');
}
addEventListener('resize', size); size();

/* ===== 에디터와 주고받기 ===== */
if (EDIT) {
  document.documentElement.classList.add('edit');
  document.addEventListener('input', ev => { const x = ev.target.closest('.ed'); if (x) parent.postMessage({ gacha: 'text', path: x.dataset.e, value: x.innerText.replace(/\n$/, '') }, location.origin); });
  document.addEventListener('keydown', ev => { const x = ev.target.closest('.ed'); if (!x) return; ev.stopPropagation(); if (ev.key === 'Enter' && !/\.line$/.test(x.dataset.e)) { ev.preventDefault(); x.blur(); } }, true);
  /* 글자를 누르면 뜨는 크기 버튼 */
  const bar = document.createElement('div'); bar.id = 'zb'; bar.hidden = true; bar.innerHTML = '<button data-d="-5" aria-label="글씨 작게">−</button><b></b><button data-d="5" aria-label="글씨 크게">+</button>'; $('#stage').append(bar); let on = null;
  const place = () => { if (!on || !on.isConnected) return void (bar.hidden = true); const a = on.getBoundingClientRect(), s = $('#stage').getBoundingClientRect(), k = s.width / 390, y = (a.top - s.top) / k; bar.hidden = false; bar.querySelector('b').textContent = Math.round((D.size?.[on.dataset.z] ?? 100)) + '%'; bar.style.left = Math.max(6, Math.min(390 - 156, (a.left + a.width / 2 - s.left) / k - 75)) + 'px'; bar.style.top = (y > 64 ? y - 56 : (a.bottom - s.top) / k + 10) + 'px'; };
  document.addEventListener('focusin', ev => { const x = ev.target.closest('.ed'); if (x) { on = x; place(); } }); document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement.closest('.ed')) { on = null; bar.hidden = true; } }));
  document.addEventListener('input', () => on && place());
  bar.addEventListener('pointerdown', ev => ev.preventDefault()); bar.addEventListener('mousedown', ev => ev.preventDefault());
  bar.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('button'); if (!b || !on) return; const z = on.dataset.z; D.size = D.size || {}; D.size[z] = Math.min(200, Math.max(50, (D.size[z] ?? 100) + +b.dataset.d)); sizes(); place(); parent.postMessage({ gacha: 'size', key: z, value: D.size[z] }, location.origin); });
  addEventListener('message', ev => {
    if (ev.source !== parent || ev.origin !== location.origin || !ev.data) return; const m = ev.data;
    if (m.gacha === 'data') { D = m.data; sizes(); if (m.page) $('#pop').hidden = true; if (m.page === 'home') { view = m.theme != null && D.themes[m.theme] ? D.themes[m.theme].id : null; si = m.slide || 0; } if (view && !D.themes.some(t => t.id === view)) view = null; if (!run && !document.activeElement.closest('.ed')) go(m.page || page); else if (m.page) { end(); go(m.page); } }
    if (m.gacha === 'play') start([{ c: cardOf(m.id) }], { solo: true, at: m.at });
    if (m.gacha === 'show') { $('#pop').hidden = true; if (m.what === 'detail') { end(); detail(cardOf(m.id)); } else { start(Array.from({ length: 10 }, (_, i) => ({ c: D.cards[i % D.cards.length] })), { n: 10, at: 99 }); if (m.what === 'result') result(); else $('.nx').hidden = false; } }
    if (m.gacha === 'pull') start(Array.from({ length: 10 }, () => ({ c: pickCard(roll()) })), { n: 10 });
  });
  parent.postMessage({ gacha: 'ready' }, location.origin);
} else {
  fetch('data.json?t=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { D = d; sizes(); const live = D.themes.filter(t => D.cards.some(c => c.theme === t.id)); if (live.length) D.themes = live; document.title = D.text.game; go('home'); }).catch(() => { $('#home').innerHTML = '<p class="err">내용을 불러오지 못했어요. 새로고침해 주세요.</p>'; });
}
