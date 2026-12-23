/* 뽑기 연출: t초 시점의 장면을 그려요. 카드 내용은 data.json에서 와요. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sg = (t, a, b) => cl((t - a) / (b - a));
const io = x => x * x * (3 - 2 * x), out = x => 1 - Math.pow(1 - x, 3), inn = x => x * x * x, mix = (a, b, k) => a + (b - a) * k;
const back = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const CFG = {
  R:   { end: 5.2, open: [2.1, 3.1], card: [2.75, 3.85], info: 3.85, star: 3, quick: 1.95 },
  SR:  { end: 7, open: [3.1, 4], card: [3.7, 5.2], info: 5.2, star: 4, quick: 2.95 },
  SSR: { end: 13.5, open: [5, 5.75], star: 5, quick: 2.6 }
};
const hsl = (h, l = 66, s = 100) => { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
const SIL = [205, 226, 246], GLD = [255, 196, 92];
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mixc = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

const LEAF = `<svg viewBox="0 0 186 372" aria-hidden="true"><defs>
<linearGradient id="wd" x1="0" x2="1"><stop offset="0" stop-color="#2d1d15"/><stop offset=".12" stop-color="#46301f"/><stop offset=".5" stop-color="#3a271b"/><stop offset=".9" stop-color="#452f20"/><stop offset="1" stop-color="#23160f"/></linearGradient>
<linearGradient id="pn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22150e"/><stop offset=".5" stop-color="#38261a"/><stop offset="1" stop-color="#4c3524"/></linearGradient>
<linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset=".45" stop-color="#c8923a"/><stop offset="1" stop-color="#6e4615"/></linearGradient></defs>
<path fill="url(#wd)" d="M0 0h186v372H0z"/><g stroke="#1b110b" stroke-width=".7" opacity=".45" fill="none"><path d="M10 0q5 120-1 372M14 0q-3 180 2 372M172 0q4 150-2 372M178 0q-4 200 1 372M93 0v372"/></g>
<g fill="url(#pn)" stroke="#140c07" stroke-width="2"><path d="M24 22h60v134H24zM102 22h60v134h-60zM24 212h60v136H24zM102 212h60v136h-60z"/></g>
<g fill="none" stroke="url(#br)" stroke-width="1.300"><path d="M29 27h50v124H29zM107 27h50v124h-50zM29 217h50v126H29zM107 217h50v126h-50z"/></g>
<g fill="none" stroke="#6b4c35" stroke-width="1" opacity=".7"><path d="M35 33h38v112H35zM113 33h38v112h-38zM35 223h38v114H35zM113 223h38v114h-38z"/></g>
<rect x="166" y="166" width="11" height="44" rx="5" fill="url(#br)" stroke="#40270a" stroke-width=".8"/><path d="M171 181h-23q-5 0-5 4t5 4h23z" fill="url(#br)" stroke="#40270a" stroke-width=".8"/><circle cx="171.500" cy="201" r="2" fill="#2b1a04"/></svg>`;
const WALL = `<svg viewBox="0 0 390 844" aria-hidden="true" style="inset:0;width:390px;height:844px"><defs>
<radialGradient id="wl" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#3b2d24"/><stop offset=".55" stop-color="#221813"/><stop offset="1" stop-color="#0d0907"/></radialGradient>
<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1e16"/><stop offset="1" stop-color="#080504"/></linearGradient></defs>
<path fill="url(#wl)" d="M-200-200h790v1244h-790z"/><g fill="none" stroke="#c9995a" stroke-width="1" opacity=".4"><path d="M12 96h64v330H12zM314 96h64v330h-64zM18 102h52v318H18zM320 102h52v318h-52zM12 462h64v118H12zM314 462h64v118h-64zM-200 444h278M312 444h278M-200 62h790M-200 68h790"/></g>
<path d="M-200 604h790v440h-790z" fill="url(#fl)"/><path d="M-200 604h790" stroke="#c9995a" opacity=".55"/><g stroke="#000" opacity=".45"><path d="M195 604L-120 844M195 604L20 844M195 604L130 844M195 604L260 844M195 604L370 844M195 604L510 844"/></g>
<path d="M84 604V214h222v390h-18V232H102v372z" fill="#4a3324" stroke="#170e08" stroke-width="1.500"/><path d="M88 604V218h214v386M98 604V228h194v376" fill="none" stroke="#d3a057" stroke-width="1" opacity=".75"/><path d="M78 206h234l-7 10H85z" fill="#5b3f2c" stroke="#d3a057" stroke-width=".8"/></svg>`;
const BACK = `<svg viewBox="0 0 236 330" aria-hidden="true"><rect width="236" height="330" rx="14" fill="#d9a951"/><rect x="5" y="5" width="226" height="320" rx="10" fill="#17110e"/><g fill="none" stroke="#d9a951"><rect x="13" y="13" width="210" height="304" rx="6"/><circle cx="118" cy="165" r="62"/><circle cx="118" cy="165" r="55" stroke-width="3" stroke-dasharray="1 7"/><path d="M118 28v62M118 240v62M28 165h22M186 165h22M13 60L60 13M176 13l47 47M13 270l47 47M223 270l-47 47"/></g><path d="M118 112l13 40 40 13-40 13-13 40-13-40-40-13 40-13z" fill="#f0c878"/></svg>`;

class Scene {
  constructor(host, card) {
    const tier = card.rarity, full = card.mode !== 'sil';
    this.tier = tier; this.full = full; this.card = card; this.c = CFG[tier]; this.t = 0; this.on = false;
    const S = tier === 'SSR', el = this.el = document.createElement('div'); el.className = 'sc';
    const grad = { R: 'linear-gradient(#fff 25%,#a9b7c7 80%)', SR: 'linear-gradient(#fff8df 25%,#e9ae3f 80%)', SSR: 'linear-gradient(100deg,#ffd3de,#ffe7a8 25%,#c9ffd9 45%,#b5e2ff 65%,#dcc6ff 82%,#ffc7ec)' }[tier];
    el.innerHTML = `<div class="world">${WALL}<div class="door"><div class="hole"><i></i></div><div class="leaf">${LEAF}</div></div></div><div class="dim"></div>
      ${S ? `<img class="hbg" src="img/bg_black.webp" alt=""><canvas class="gl"></canvas><div class="sil${full ? ' full' : ''}">${art(card)}</div><div class="shade"></div>` : '<canvas class="gl"></canvas>'}
      ${S ? '' : `<div class="cardw"><div class="card"><div class="f back">${BACK}</div><div class="f front ${tier}"><div class="pic">${art(card)}</div><div class="sweep"></div><div class="mask back" style="position:absolute;inset:0;z-index:2">${BACK}</div></div></div></div>`}
      <canvas class="fx"></canvas>${S ? '<div class="say"></div>' : ''}
      <div class="info" style="${S ? 'bottom:calc(var(--c) + 56px)' : 'top:calc(572px - max(0px, var(--c)) * .16)'}"><div class="tier" style="font-size:${S ? 104 : 66}px;background-image:${grad}">${tier}</div><div class="nm" style="font-size:calc(${S ? 38 : 27}px * var(--z-sceneName, 1))">${esc(card.name)}</div><div class="st" style="margin-top:8px;font-size:${S ? 22 : 18}px;color:${tier === 'R' ? '#d5dee8' : '#ffd277'}">${'★'.repeat(this.c.star)}</div></div>
      <div class="flash"></div>`;
    if (full) el.classList.add('isfull'); host.appendChild(el);
    const q = s => el.querySelector(s); this.q = {}; for (const k of ['world', 'dim', 'hole', 'leaf', 'cardw', 'card', 'sweep', 'say', 'info', 'tier', 'nm', 'st', 'flash', 'sil', 'hbg', 'shade', 'front', 'mask']) this.q[k] = q('.' + k);
    this.room = q('.hole i');
    this.g = q('.gl'); this.g.width = 130; this.g.height = 281; this.gx = this.g.getContext('2d');
    this.f = q('.fx'); this.f.width = 780; this.f.height = 1688; this.fx = this.f.getContext('2d');
        this.draw();
  }
  play(from = 0) { this.t = from; this.on = true; this.last = 0; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(n => this.tick(n)); }
  finish() { this.seek(this.c.end); this.stop(); }
  stop() { const was = this.on; this.on = false; cancelAnimationFrame(this.raf); if (was && this.t >= this.c.end && this.done) this.done(); }
  seek(t) { this.t = t; this.draw(); }
  tick(n) { if (!this.on) return; const dt = this.last ? Math.min(.05, (n - this.last) / 1000) : 0; this.last = n; const was = this.t; this.t = Math.min(this.c.end, this.t + dt); cue(this.tier, was, this.t); this.draw(); if (this.t >= this.c.end) return this.stop(); this.raf = requestAnimationFrame(m => this.tick(m)); }

  /* t 초 시점의 장면을 그림 */
  draw() {
    const { t, tier, c, q } = this, S = tier === 'SSR', hue = t * 70;
    const op = S ? out(sg(t, ...c.open)) : io(sg(t, ...c.open));
    /* 문틈 빛의 색 */
    let col = SIL, seam = io(sg(t, 1.35, 1.9));
    if (tier === 'SR') { col = mixc(SIL, GLD, io(sg(t, 2.1, 2.45))); seam *= 1 + .9 * Math.sin(Math.PI * sg(t, 2.05, 2.75)); }
    if (S) { col = mixc(SIL, GLD, io(sg(t, 2, 2.3))); seam *= 1 - sg(t, 2.75, 2.85); if (t > 3.75) { seam = sg(t, 3.75, 4.9) * (1.1 + .5 * Math.sin(t * 24)); } }
    const rb = S && t > 3.7, C = a => rb ? hsl(hue + a) : col;
    /* 흔들림 */
    let sx = 0, sy = 0;
    if (!calm) {
      for (const k of [.65, .93]) { const p = sg(t, k, k + .16); if (p > 0 && p < 1) sx += Math.sin(p * 6.283) * .45 * (1 - p); }
      if (S) { const a = 5 * sg(t, 3.9, 5) * (t < 5 ? 1 : 0) + 11 * (t >= 5 ? 1 - sg(t, 5, 5.5) : 0) + 9 * (t >= 9.75 ? 1 - sg(t, 9.75, 10.15) : 0); sx += Math.sin(t * 91) * a; sy += Math.cos(t * 77) * a; }
      if (tier === 'SR') { const a = 5 * (t > 4 ? 1 - sg(t, 4, 4.35) : 0); sx += Math.sin(t * 90) * a; sy += Math.cos(t * 70) * a; }
    }
    const push = S ? 1 + 3.4 * io(sg(t, 5.35, 6.7)) : 1 + .1 * io(sg(t, ...c.open));
    const hero = S ? sg(t, 8.95, 9.02) : 0;
    q.world.style.transform = `translate(${sx}px,${sy}px) scale(${push})`;
    q.world.style.opacity = hero ? 0 : 1;
    q.leaf.style.transform = `rotateY(${-112 * op}deg)`;
    q.leaf.style.filter = `brightness(${1 - .45 * op})`;
    this.room.style.background = rb ? `radial-gradient(ellipse 62% 50% at 50% 52%,#fff 22%,rgba(255,255,255,0) 100%),conic-gradient(from ${hue}deg at 50% 52%,#ff8fb0,#ffc37a,#fff08a,#8df0b4,#84d4ff,#b7a0ff,#ff9be6,#ff8fb0)` : `radial-gradient(ellipse at 50% 60%,#fff 14%,${rgba(col, 1)} 60%,${rgba(mixc(col, [30, 18, 10], .5), 1)})`;
    this.room.style.opacity = Math.max(op, seam > 0 ? .9 : 0);
    let dim = .5 - .22 * io(sg(t, .1, .7)) + .5 * (1 - sg(t, 0, .45));
    if (S) dim = Math.max(dim, .97 * (sg(t, 2.75, 2.85) - sg(t, 3.7, 4.3)) , 0);
    if (!S) dim = Math.max(dim * (1 - op * .6), .9 * io(sg(t, c.card[0] + .3, c.card[1])));
    q.dim.style.opacity = hero ? 0 : cl(dim * (S ? 1 - op : 1));

    /* 번지는 빛 */
    const g = this.gx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 130, 281); g.globalCompositeOperation = 'lighter';
    if (!hero) {
      g.setTransform(push / 3, 0, 0, push / 3, (195 + sx - 195 * push) / 3, (418 + sy - 418 * push) / 3);
      for (const k of [.65, .93]) { const p = sg(t, k, k + .55); if (p > 0 && p < 1) { g.strokeStyle = rgba([255, 226, 180], .42 * (1 - p)); g.lineWidth = 3; g.beginPath(); g.ellipse(195, 345, 6 + 30 * out(p), 6 + 30 * out(p), 0, 0, 6.3); g.stroke(); } }
      const s = cl(seam, 0, 2) * (1 - op);
      if (s > .01) {
        for (const [w, a] of [[26, .16], [12, .3], [4, .8]]) { g.lineWidth = w; const lg = g.createLinearGradient(102, 232, 288, 604); for (let i = 0; i <= 4; i++) lg.addColorStop(i / 4, rgba(C(i * 80), cl(a * s))); g.strokeStyle = lg; g.strokeRect(103, 233, 184, 370); }
        const fl = g.createLinearGradient(0, 604, 0, 760); fl.addColorStop(0, rgba(C(40), cl(.75 * s))); fl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fl; g.beginPath(); g.moveTo(106, 604); g.lineTo(284, 604); g.lineTo(350, 770); g.lineTo(40, 770); g.fill();
      }
      if (op > 0) {
        const pw = { R: .5, SR: .85, SSR: 1.15 }[tier] * op, fade = S ? 1 - .35 * sg(t, 6, 6.8) : 1 - .45 * sg(t, c.card[1], c.end);
        const rg = g.createRadialGradient(195, 430, 10, 195, 430, 330); rg.addColorStop(0, rgba([255, 255, 255], cl(.75 * pw * fade))); rg.addColorStop(.3, rgba(C(20), cl(.5 * pw * fade))); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(-200, -200, 800, 1300);
        const n = { R: 14, SR: 22, SSR: 34 }[tier];
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.283 + rnd(i) * .3 + t * (i % 2 ? .09 : -.06), L = (260 + 330 * rnd(i + 40)) * out(op), w = .03 + .065 * rnd(i + 9), al = (.18 + .34 * rnd(i + 70)) * pw * fade * (.75 + .25 * Math.sin(t * 5 + i));
          const lg = g.createRadialGradient(195, 430, 20, 195, 430, L); lg.addColorStop(0, rgba(C(i * 360 / n), cl(al))); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(195, 430); g.lineTo(195 + Math.cos(a - w) * L, 430 + Math.sin(a - w) * L); g.lineTo(195 + Math.cos(a + w) * L, 430 + Math.sin(a + w) * L); g.fill();
        }
        const fl = g.createLinearGradient(0, 604, 0, 844); fl.addColorStop(0, rgba(C(60), cl(.6 * pw * fade))); fl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fl; g.beginPath(); g.moveTo(102, 604); g.lineTo(288, 604); g.lineTo(470, 844); g.lineTo(-80, 844); g.fill();
      }
      /* SR 충격파 */
      if (tier === 'SR') for (const k of [2.1, 4]) { const p = sg(t, k, k + .8); if (p > 0 && p < 1) { g.strokeStyle = rgba(GLD, .9 * (1 - p)); g.lineWidth = 16 * (1 - p) + 2; g.beginPath(); g.ellipse(195, 418, 340 * out(p), 340 * out(p), 0, 0, 6.3); g.stroke(); } }
    } else {
      /* SSR 완성 화면의 무지갯빛 오라 */
      g.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0); const k = 1 - .45 * sg(t, 9.2, 11);
      for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + t * .1 * (i % 2 ? 1 : -1), L = 420 + 240 * rnd(i), w = .05 + .06 * rnd(i + 5), lg = g.createRadialGradient(215, 330, 30, 215, 330, L); lg.addColorStop(0, rgba(hsl(i * 12 + hue), .5 * k)); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(215, 330); g.lineTo(215 + Math.cos(a - w) * L, 330 + Math.sin(a - w) * L); g.lineTo(215 + Math.cos(a + w) * L, 330 + Math.sin(a + w) * L); g.fill(); }
    }
    this.sparks();

    if (!S) {
      const p = sg(t, ...c.card), e = tier === 'R' ? out(p) : back(p) , turns = tier === 'R' ? 180 : 900, bob = Math.sin(t * 2.2) * 4 * sg(t, c.card[1], c.card[1] + .5);
      q.cardw.style.opacity = sg(p, 0, .12);
      q.cardw.style.transform = `translate(0,${mix(46, 0, e) + bob}px) scale(${mix(.16, 1, Math.max(0, e))})`;
      q.card.style.transform = `rotateY(${turns * io(p)}deg)`; q.mask.style.display = turns - turns * io(p) > 180 ? '' : 'none';
      q.cardw.style.filter = `drop-shadow(0 0 ${tier === 'R' ? 12 : 24}px ${rgba(col, tier === 'R' ? .5 : .85)})`;
      q.sweep.style.transform = `translateX(${mix(-60, 60, io(sg(t, c.card[1] + .05, c.card[1] + (tier === 'R' ? .7 : 1.1))))}%)`;
      q.flash.style.opacity = tier === 'SR' ? .75 * (sg(t, 3.92, 4) - sg(t, 4, 4.4)) : 0; q.flash.style.background = '#fff1cf';
    } else {
      const sil = io(sg(t, 6, 6.9)), z = hero ? mix(1.16, 1, out(sg(t, 8.95, 11.2))) : mix(.88, 1.16, io(sg(t, 6, 8.95)));
      q.sil.style.opacity = hero ? 1 : sil;
      q.sil.style.transform = `translate(${sx}px,${sy}px) scale(${z})`; q.sil.style.transformOrigin = '45% 100%';
      const rim = a => rgba(hsl(hue + a, 74), .95);
      q.sil.style.filter = hero ? `brightness(${mix(2.2, 1, sg(t, 8.95, 9.7))}) drop-shadow(0 0 18px ${rgba(hsl(hue, 72), .55)})` : `brightness(.03) drop-shadow(3px 0 5px ${rim(0)}) drop-shadow(-3px 0 5px ${rim(140)})`;
      if (this.full) { /* 빛에 잠겨 흐릿하다가 초점이 맞음 */
        const fo = out(sg(t, 8.95, 9.9)), pre = io(sg(t, 6, 8.95));
        q.sil.style.transformOrigin = '45% 32%'; q.sil.style.transform = `translate(${sx}px,${sy}px) scale(${hero ? mix(1.22, 1, out(sg(t, 8.95, 11.4))) : mix(1.5, 1.22, pre)})`;
        q.sil.style.filter = hero ? `blur(${5 * (1 - fo)}px) brightness(${mix(1.9, 1, fo)})` : `blur(${mix(30, 17, pre)}px) brightness(1.5) saturate(1.25)`;
        this.g.style.opacity = hero ? .55 * (1 - .6 * sg(t, 9.4, 11.5)) : 1 - .45 * sg(t, 6.2, 7);
      }
      q.hbg.style.opacity = hero; q.shade.style.opacity = hero ? io(sg(t, 9.3, 9.9)) : this.full ? .75 * sg(t, 6.6, 7) : 0;
      q.say.textContent = t > 6.9 && t < 8.95 && this.card.line ? [...(this.card.line || '')].slice(0, Math.floor((t - 6.9) * 15)).join('') : '';
      q.flash.style.background = '#fff';
      q.flash.style.opacity = Math.max(.9 * (sg(t, 4.95, 5) - sg(t, 5.02, 5.28)), sg(t, 8.8, 8.95) - sg(t, 9, 9.7));
    }
    const I = S ? 9.75 : c.info, a = sg(t, I - .25, I), b = sg(t, I + .1, I + .5), d = i => sg(t, I + .35 + i * .1, I + .5 + i * .1);
    q.tier.style.opacity = a; q.tier.style.transform = `scale(${mix(S ? 3.2 : 1.7, 1, inn(a))})`;
    q.tier.style.filter = tier === 'R' ? 'none' : `drop-shadow(0 0 ${10 + 16 * (1 - sg(t, I, I + .7))}px ${S ? rgba(hsl(hue, 70), .8) : rgba(GLD, .8)})`;
    q.nm.style.opacity = b; q.nm.style.transform = `translateY(${12 * (1 - out(b))}px)`;
    q.st.style.opacity = d(0); q.st.style.clipPath = `inset(-10px ${100 - 100 * sg(t, I + .35, I + .35 + c.star * .12)}% -10px 0)`;
  }

  star(x, y, s, r, c, a) { const f = this.fx; f.globalAlpha = a; f.fillStyle = rgba(c, 1); f.beginPath(); for (let i = 0; i < 8; i++) { const k = i % 2 ? s * .2 : s, g = r + i * .7854; f.lineTo(x + Math.cos(g) * k, y + Math.sin(g) * k); } f.fill(); }
  dot(x, y, s, c, a) { const f = this.fx, g = f.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, rgba([255, 255, 255], a)); g.addColorStop(.35, rgba(c, a * .8)); g.addColorStop(1, rgba(c, 0)); f.globalAlpha = 1; f.fillStyle = g; f.fillRect(x - s, y - s, s * 2, s * 2); }
  sparks() {
    const { t, tier, c } = this, f = this.fx; f.setTransform(2, 0, 0, 2, 0, 0); f.globalAlpha = 1; f.clearRect(0, 0, 390, 844); f.globalCompositeOperation = 'lighter';
    /* 떠다니는 먼지 */
    const amb = { R: 18, SR: 46, SSR: 60 }[tier], from = c.open[0];
    if (t > from) for (let i = 0; i < amb; i++) { const p = (rnd(i + 3) + (t - from) * (.05 + .07 * rnd(i))) % 1, x = rnd(i + 20) * 390 + Math.sin(t + i) * 12, y = 860 - p * 880, a = Math.sin(p * 3.14) * cl((t - from) * 1.2) * .75; this.dot(x, y, 2 + 4.5 * rnd(i + 50), tier === 'SSR' ? hsl(i * 37 + t * 40, 76) : tier === 'SR' ? GLD : SIL, a); }
    /* 폭발 */
    const B = { R: [[3.05, 16, 170]], SR: [[2.1, 24, 170], [4, 90, 330]], SSR: [[5, 120, 440], [9, 170, 520]] }[tier];
    B.forEach(([k, n, v], m) => { const T = t - k; if (T <= 0 || T > 3.4) return; for (let i = 0; i < n; i++) { const j = i + m * 300, a = rnd(j) * 6.283, L = 1 + 2 * rnd(j + 7); if (T > L) continue; const r = v * (.25 + rnd(j + 13)) * (1 - Math.exp(-2.6 * T)), x = 195 + Math.cos(a) * r, y = 410 + Math.sin(a) * r + 46 * T * T, q = 1 - T / L; this.star(x, y, (3 + 8 * rnd(j + 5)) * (.6 + .4 * Math.sin(T * 14 + i)), T * 2 + i, tier === 'SSR' ? hsl(j * 47, 78) : tier === 'SR' ? mixc(GLD, [255, 255, 255], rnd(j) * .6) : SIL, q); } });
    /* SR 금빛 나선 */
    if (tier === 'SR' && t > 3.5 && t < 6.2) for (let s = 0; s < 3; s++) for (let i = 0; i < 46; i++) { const p = sg(t, 3.55, 5.5) - i * .007; if (p <= 0 || p >= 1) continue; const a = p * 13 + s * 2.094, r = 150 * Math.sin(p * 3.14) + 20; this.dot(195 + Math.cos(a) * r, 700 - p * 560 + Math.sin(a) * r * .3, 8 * (1 - i / 46) + 1.5, GLD, (1 - i / 46) * .9 * Math.sin(p * 3.14)); }
    /* SSR 문으로 빨려드는 빛 */
    if (tier === 'SSR' && t > 3.75 && t < 5) for (let i = 0; i < 90; i++) { const p = ((t - 3.75) * (.7 + .8 * rnd(i)) + rnd(i + 90)) % 1, a = rnd(i + 30) * 6.283, r = 400 * (1 - inn(p)), k = sg(t, 3.75, 4.1); this.dot(195 + Math.cos(a) * r, 418 + Math.sin(a) * r, 2 + 4 * p, hsl(i * 31, 74), k * p); }
    f.globalAlpha = 1;
  }
}
