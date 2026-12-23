/* 해일 가챠 에디터. 고친 내용은 이 브라우저에 임시 저장되고, '사이트에 올리기'를 눌러야 깃허브에 반영돼요. */
const REPO = 'baekmong/Haeil', BRANCH = 'main';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const src = v => /^(data:image\/|https?:\/\/|img\/)/.test(v) ? v : 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(v) + '=w300';
const LABEL = { game: '브라우저 탭 제목', title: '메인 위 제목', ticket: '티켓 표시', one: '1회 버튼', oneSub: '1회 버튼 작은 글씨', ten: '10회 버튼', tenSub: '10회 버튼 작은 글씨', rate: '확률 버튼', hist: '기록 버튼', nav1: '메뉴 1', nav2: '메뉴 2', nav3: '메뉴 3', nav4: '메뉴 4', result: '결과 화면 제목', again: '다시 뽑기 버튼', back: '돌아가기 버튼', next: '다음 카드 안내', all: '전체 공개 버튼', got: '도감: 뽑은 카드', not: '도감: 아직 못 뽑은 카드' };
const SETS = { noir: ['누아르', '똑딱이는 초침, 낮은 피아노와 베이스. 조용히 조여 오는 보스 느낌이에요.'], heart: ['심장박동', '쿵쿵 뛰는 심장이 점점 빨라지다가 문이 열리며 터져요. 제일 긴박해요.'], epic: ['영화 예고편', '큰북이 몰아치고 저음이 웅장하게 깔려요. 스케일이 제일 커요.'], xmas: ['크리스마스 밤', '썰매 방울이 다가오다가 북이 몰아치고 큰 종이 울려요. 두근거리지만 무섭진 않아요.'], pop: ['뾰롱', '원래 있던 밝고 가벼운 소리예요.'] };
const TUNE = [['medley', '캐롤 메들리 (네 곡 차례로)'], ['jingle', '징글벨'], ['silent', '고요한 밤 거룩한 밤'], ['wish', '위 위시 유 어 메리 크리스마스'], ['deck', '데크 더 홀스'], ['off', '배경음악 끄기']];
let hearing = false;
const sndOf = r => { const k = (D.snd || {})[r]; return SETS[k] ? k : 'pop'; };
const ZL = { name: '메인 카드 이름', sub: '메인 이름 아래 한 줄', theme: '테마 이름', head: '도감·대사집·설정 제목', cardName: '도감과 결과의 카드 이름', sceneName: '연출에 나오는 카드 이름', say: 'SSR 등장 대사', bookLine: '대사집과 카드 상세의 대사', desc: '카드 설명' };
const size = k => D.size?.[k] ?? 100;
const stepper = (k, l) => `<span class="zs" data-zk="${k}"><button data-zd="-5" aria-label="${l} 글씨 작게">−</button><output>${size(k)}%</output><button data-zd="5" aria-label="${l} 글씨 크게">+</button></span>`;
let D, base = '', tab = 'cards', sel = null, dirty = false, ready = false, busy = false, into = { theme: 0, rarity: 'auto' }, target = null;

/* ---------- 임시 저장 (그림이 커서 IndexedDB 사용) ---------- */
const db = new Promise(ok => { try { const r = indexedDB.open('haeil-gacha-edit', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
const kv = async (mode, f) => { const d = await db; if (!d) return; return new Promise(ok => { const r = f(d.transaction('kv', mode).objectStore('kv')); r.onsuccess = () => ok(r.result); r.onerror = () => ok(); }); };
let saveT; const stash = () => { clearTimeout(saveT); saveT = setTimeout(() => kv('readwrite', s => s.put({ D, base }, 'draft')), 400); };

let msgT; function say(t, bad, undo) { const m = $('#msg'); m.textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = '되돌리기'; b.dataset.a = 'back'; m.append(b); } else past = []; m.className = bad ? 'bad' : ''; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => m.hidden = true, bad || undo ? 9000 : 4000); }
let past = [];
/* 지우기·합치기는 바로 하고, 되돌리기를 보여 줌 */
function big(text, f, o) { const was = JSON.stringify(D); const keep = past; f(); heroes(); touch(o); past = [...keep, was].slice(-20); draw(); say(text, false, true); }
const post = o => ready && $('#fr').contentWindow.postMessage(o, location.origin);
const show = (o = {}) => post({ gacha: 'data', data: D, ...o });
function stat() { $('#stat').textContent = busy ? '올리는 중이에요…' : dirty ? '아직 올리지 않은 수정이 있어요' : '사이트와 똑같아요'; $('#save').disabled = !dirty || busy; $('#undo').hidden = !dirty || busy; }
function touch(o) { past = []; if ($('#msg button')) $('#msg').hidden = true; dirty = true; stash(); stat(); show(o); }

/* ---------- 그림: 새로 그려서 저장하므로 NAI 메타데이터가 남지 않음 ---------- */
async function clean(file) {
  const u = URL.createObjectURL(file), im = new Image(); im.src = u;
  try { await im.decode(); } catch (e) { throw new Error(`'${file.name}'은 열 수 없는 그림이에요`); } finally { URL.revokeObjectURL(u); }
  const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
  const p = x.getImageData(0, 0, c.width, c.height), a = p.data; let holes = 0;
  /* NAI는 투명도 값의 끝자리에도 정보를 숨겨서, 그 자리까지 정리함 */
  for (let i = 3; i < a.length; i += 4) { if (a[i] < 128) holes++; a[i] = a[i] > 247 ? 255 : a[i] < 8 ? 0 : a[i] & 0xF8; }
  const cut = holes > a.length / 4 * .02; let url;
  if (cut) { x.putImageData(p, 0, 0); url = c.toDataURL('image/webp', .9); if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png'); }
  else { for (let i = 3; i < a.length; i += 4) a[i] = 255; x.putImageData(p, 0, 0); url = c.toDataURL('image/jpeg', .9); }
  return { url, cut };
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), newId = t => `${t}-${uid()}`;
const RANK = { SSR: 0, SR: 1, R: 2 }, blank = (th, o = {}) => ({ id: newId(th), theme: th, rarity: 'R', name: '새 카드', img: '', mode: 'full', x: 50, y: 20, z: 1, line: '', desc: '', ...o });
/* 메인에 보일 카드가 없거나 그림이 비었으면 등급이 가장 높은 카드로 */
function heroes() { if (D.pins) D.pins = D.pins.filter(id => D.cards.some(c => c.id === id && c.img)); for (const t of D.themes) { const l = D.cards.filter(c => c.theme === t.id), h = l.find(c => c.id === t.hero); if (h && (h.img || !l.some(c => c.img))) continue; t.hero = (l.slice().sort((a, b) => !a.img - !b.img || RANK[a.rarity] - RANK[b.rarity])[0] || {}).id || ''; } }
const MAXPIN = 5, PIN = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M9 3h6l-1 6 4 4v2H6v-2l4-4zM12 15v6" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const pinsOf = t => (D.pins || []).filter(id => (D.cards.find(c => c.id === id) || {}).theme === t), themeOf = id => D.cards.find(c => c.id === id).theme;
const pinAt = id => pinsOf(themeOf(id)).indexOf(id), atTheme = t => D.themes.findIndex(x => x.id === t);
const firstId = () => (D.themes.find(t => t.id === D.first) || D.themes.find(t => (D.pins || []).length && t.id === (D.cards.find(c => c.id === D.pins[0]) || {}).theme) || D.themes[0]).id;
function pin(id) { const t = themeOf(id), was = firstId(), l = D.pins = D.pins || [], i = l.indexOf(id); if (i < 0 && pinsOf(t).length >= MAXPIN) return say(`핀은 테마마다 ${MAXPIN}장까지 꽂을 수 있어요. 하나를 빼고 꽂아 주세요.`, true); D.first = was; i < 0 ? l.push(id) : l.splice(i, 1); touch({ page: 'home', theme: atTheme(t), slide: Math.max(0, pinAt(id)) }); draw(); }
function movePin(id, by) { const t = themeOf(id), l = pinsOf(t), o = l[l.indexOf(id) + by]; if (!o) return; D.first = firstId(); const a = D.pins.indexOf(id), b = D.pins.indexOf(o); D.pins[a] = o; D.pins[b] = id; touch({ page: 'home', theme: atTheme(t), slide: pinAt(id) }); draw(); }
function pins() {
  return `<div id="pins"><b>메인 화면</b><div class="row" style="justify-content:flex-start;gap:8px 20px"><label class="ck">처음에 보일 테마<select data-p="first" data-re style="margin:0;width:auto">${opt(D.themes.map(t => [t.id, t.name]), firstId())}</select></label><label class="ck">그림 바뀌는 간격<select data-p="pinSec" data-num style="margin:0;width:auto">${opt([3, 4, 5, 7, 10].map(n => [n, n + '초']), D.pinSec || 5)}</select></label></div><p class="sm">아래 카드에서 핀 ${PIN}을 누르면 그 테마의 메인에 보여요. 한 테마에 두 장 이상 꽂으면 차례로 바뀌어요.</p>
    ${D.themes.map(t => { const l = pinsOf(t.id).map(id => D.cards.find(c => c.id === id)); return l.length ? `<h3>${esc(t.name)} ${l.length}/${MAXPIN}</h3><ol>${l.map((c, i) => `<li><img src="${esc(src(c.img))}" alt=""><span>${i + 1}. ${esc(c.name)}</span><div><button data-pb="${esc(c.id)}" ${i ? '' : 'disabled'} aria-label="${esc(c.name)} 앞으로">←</button><button data-pf="${esc(c.id)}" ${i < l.length - 1 ? '' : 'disabled'} aria-label="${esc(c.name)} 뒤로">→</button><button class="del" data-pin="${esc(c.id)}" aria-label="${esc(c.name)} 핀 빼기">빼기</button></div></li>`).join('')}</ol>` : ''; }).join('')}</div>`;
}
const key = s => String(s).normalize('NFC').replace(/\s/g, '').toLowerCase();
const SEASON = ['봄', '여름', '가을', '겨울'];
function addTheme(name, alias) { const t = { id: 't' + uid(), name, hero: '', sub: '' }; if (alias) t.alias = alias; D.themes.push(t); return t; }
/* 파일에 적힌 테마 이름 → 테마. 같은 이름, 합쳐 둔 이름 순으로 찾고 없으면 새로 만듦 */
function themeFor(name) {
  const k = key(name), hit = D.themes.find(t => key(t.name) === k) || D.themes.find(t => (t.alias || []).some(a => key(a) === k)); if (hit) return hit;
  if (SEASON.includes(k)) { const s = D.themes.find(t => key(t.name) === '계절'); if (!s) return addTheme('계절', [...SEASON]); if (!s.alias) { s.alias = [...SEASON]; return s; } }
  return addTheme(name);
}
/* 파일 이름에 등급·테마가 있으면 알아서 나눔. 예: 성탄_SSR_산타 해일.png */
function guess(name) {
  let s = name.replace(/\.[^.]+$/, '').normalize('NFC').replace(/\s*\(\d+\)$/, '');
  const q = s.split('_').map(x => x.trim()), i = q.findIndex(x => /^(SSR|SR|R)$/i.test(x));
  if (i > 0 && q.slice(0, i).join('')) return { theme: themeFor(q.slice(0, i).filter(Boolean).join(' ')), rarity: q[i].toUpperCase(), name: q.slice(i + 1).filter(Boolean).join(' ') };
  const r = (s.match(/(?:^|[^A-Za-z])(SSR|SR|R)(?=$|[^A-Za-z])/i) || [])[1], t = D.themes.find(t => s.includes(t.name) && t.name.length > 1);
  if (r) s = s.replace(new RegExp(`(^|[^A-Za-z])${r}(?=$|[^A-Za-z])`, 'i'), '$1 '); if (t) s = s.replace(t.name, ' ');
  s = s.replace(/[_\-.()[\]]+/g, ' ').replace(/\s+/g, ' ').trim(); return { rarity: r && r.toUpperCase(), theme: t, name: r || t ? s : '' };
}
async function addFiles(files) {
  const l = [...files].filter(f => f.type.startsWith('image/')); if (!l.length) return say('그림 파일을 골라 주세요', true); let n = 0, first; const had = D.themes.length;
  for (const f of l) { try { say(`그림 정리 중 ${n + 1}/${l.length}`); const { url, cut } = await clean(f), g = guess(f.name); first = first || put(url, cut, g); if (n) put(url, cut, g); n++; } catch (e) { say(e.message, true); await new Promise(r => setTimeout(r, 1200)); } }
  if (n) { sel = first; heroes(); touch({ page: 'book' }); draw(); const nt = D.themes.slice(had).map(t => t.name); say(`${n}장 넣었어요. 메타데이터는 지웠어요.${nt.length ? ` 새 테마: ${nt.join(', ')}` : ''}`); }
}
function put(img, cut, g = {}) {
  const th = g.theme || D.themes[into.theme] || D.themes[0], ra = g.rarity || (into.rarity === 'auto' ? null : into.rarity);
  const free = D.cards.filter(c => c.theme === th.id && !c.img && (!ra || c.rarity === ra)); let c = free.find(c => g.name && c.name === g.name) || free[0];
  if (!c) { c = blank(th.id, { rarity: ra || 'R' }); D.cards.push(c); }
  c.img = img; c.mode = cut ? 'sil' : 'full'; c.x = 50; c.y = cut ? 50 : 20; c.z = 1; if (g.name) c.name = g.name; return c.id;
}
const driveIds = t => [...new Set([...t.matchAll(/(?:\/d\/|[?&]id=)([-\w]{20,})/g)].map(m => m[1]))];

/* ---------- 오른쪽 칸 ---------- */
const opt = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const RA = [['SSR', 'SSR'], ['SR', 'SR'], ['R', 'R']];
const PAN = {
  cards() {
    const c = D.cards.find(c => c.id === sel);
    return `<div id="drop"><b>그림을 여기로 한꺼번에 끌어다 놓으세요</b><p>NAI에서 받은 그대로 넣어도 돼요. 새로 저장하면서 메타데이터를 지워요.</p>
      <div class="row"><button class="pri" data-a="pick">그림 고르기</button><select data-into="theme" aria-label="넣을 테마">${opt(D.themes.map((t, i) => [i, t.name + ' 테마에']), into.theme)}</select><select data-into="rarity" aria-label="넣을 등급">${opt([['auto', '빈 카드부터 차례로'], ['SSR', 'SSR로'], ['SR', 'SR로'], ['R', 'R로']], into.rarity)}</select></div>
      <p style="margin:12px 0 0">파일 이름을 <b style="display:inline;font-size:14px">성탄_SSR_산타 해일.png</b>처럼 <b style="display:inline;font-size:14px">테마_등급_이름</b>으로 지으면 알아서 나뉘어요. 없는 테마는 새로 생기고, 봄·여름·가을·겨울은 계절 테마로 들어가요.</p></div>
      <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700;padding:8px 0">구글드라이브 링크로 넣기</summary><p class="sm">드라이브에서 그림을 여러 장 고르고 공유 링크를 복사해 붙여 넣으세요. '링크가 있는 모든 사용자'로 공유된 그림만 보여요. 원본 파일에 메타데이터가 있으면 드라이브에는 그대로 남아요.</p><textarea id="dl" rows="3" aria-label="드라이브 링크"></textarea><button data-a="drive" style="margin-top:8px">링크 넣기</button></details>
      ${pins()}
      ${c ? form(c) : ''}
      ${D.cards.some(c => !c.img) ? `<div class="row" style="justify-content:flex-end;margin-top:16px"><button class="del" data-a="empties">그림 없는 카드 ${D.cards.filter(c => !c.img).length}장 모두 지우기</button></div>` : ''}
      ${D.themes.map(t => { const l = D.cards.filter(c => c.theme === t.id); return `<h2>${esc(t.name)} · ${l.length}장</h2><div class="list">${l.slice().sort((a, b) => 'SSR,SR,R'.indexOf(a.rarity) - 'SSR,SR,R'.indexOf(b.rarity) || 0).map(c => `<div class="cw"><button class="cd" data-sel="${esc(c.id)}" aria-pressed="${c.id === sel}"><span class="t">${c.img ? `<img src="${esc(src(c.img))}" alt="" onerror="this.replaceWith('못 불러옴')">` : '그림 없음'}</span><b class="${c.rarity}">${c.rarity}</b>${esc(c.name)}</button>${c.img ? `<button class="cp" data-pin="${esc(c.id)}" aria-pressed="${pinAt(c.id) >= 0}" aria-label="${esc(c.name)} 메인에 핀 꽂기" title="메인에 보이기">${PIN}${pinAt(c.id) >= 0 ? `<b>${pinAt(c.id) + 1}</b>` : ''}</button>` : ''}<button class="cx" data-delc="${esc(c.id)}" aria-label="${esc(c.name)} 카드 지우기" title="카드 지우기">×</button></div>`).join('')}<button class="cd" data-new="${esc(t.id)}" style="text-align:center;min-height:120px">카드 추가</button></div>`; }).join('')}`;
  },
  themes() { return `<div id="mg"><b>테마 합치기</b><p class="sm">합칠 테마를 두 개 이상 고르고 이름을 정하세요. 카드는 그대로 옮겨져요.</p><div class="row" style="justify-content:flex-start">${D.themes.map(t => `<label class="ck pk"><input type="checkbox" data-m="${esc(t.id)}"><span>${esc(t.name)} ${D.cards.filter(c => c.theme === t.id).length}</span></label>`).join('')}</div><div class="row" style="justify-content:flex-start;margin-top:10px"><input type="text" id="mn" aria-label="합친 테마 이름" placeholder="합친 테마 이름"><button class="pri" data-a="merge">합치기</button></div></div>` + D.themes.map((t, i) => `<div class="th"><label><span>이름</span><input type="text" data-p="themes.${i}.name" value="${esc(t.name)}"></label><label><span>메인에 보일 카드</span><select data-p="themes.${i}.hero">${opt(D.cards.filter(c => c.theme === t.id).map(c => [c.id, `${c.rarity} ${c.name}`]), t.hero)}</select></label><label style="grid-column:1/-1"><span>이름 아래 한 줄</span><input type="text" data-p="themes.${i}.sub" value="${esc(t.sub)}"></label><label style="grid-column:1/-1"><span>이 테마로 들어올 다른 이름</span><input type="text" data-alias="${i}" value="${esc((t.alias || []).join(', '))}" placeholder="예: 봄, 여름, 겨울"><small>파일 이름의 테마가 이 중 하나면 여기로 들어와요.</small></label><div class="row" style="grid-column:1/-1;justify-content:flex-start"><button data-look="${i}">메인에서 보기</button>${D.themes.length > 1 ? `<button class="del" data-delt="${i}">테마 지우기</button>` : ''}</div></div>`).join('') + `<button data-a="theme">테마 추가</button>`; },
  text() { return `<p class="sm" style="margin-top:0">왼쪽 화면에서 글자를 눌러도 크기 버튼이 떠요.</p><h2 style="margin-top:0">버튼과 제목</h2>${Object.keys(LABEL).map(k => `<div class="tr2"><label><span>${LABEL[k]}</span><input type="text" data-p="text.${k}" value="${esc(D.text[k])}"></label>${k === 'game' ? '' : stepper(k, LABEL[k])}</div>`).join('')}<h2>카드와 테마 글씨 크기</h2>${Object.keys(ZL).map(k => `<div class="tr2 z1"><b>${ZL[k]}</b>${stepper(k, ZL[k])}</div>`).join('')}<button data-a="zreset" style="margin-top:14px">크기 모두 처음으로</button>`; },
  rates() { const s = ['SSR', 'SR', 'R'].reduce((a, k) => a + +D.rates[k], 0); return `<div class="pan"><div class="g2" style="grid-template-columns:repeat(3,1fr)">${['SSR', 'SR', 'R'].map(k => `<label><span>${k} (%)</span><input type="number" min="0" max="100" step="0.1" data-p="rates.${k}" data-num value="${+D.rates[k]}"></label>`).join('')}</div><p id="sum" class="sm">${sum(s)}</p><label class="ck"><input type="checkbox" data-p="guarantee" ${D.guarantee ? 'checked' : ''}><span>10회 뽑기에 SR 이상 1장은 꼭 나오게</span></label><label class="ck"><input type="checkbox" data-p="onlyTheme" ${D.onlyTheme ? 'checked' : ''}><span>지금 고른 테마의 카드만 나오게</span></label></div>`; },
  sound() {
    return `<div class="pan"><p style="margin-top:0">등급을 누르면 왼쪽에서 연출과 함께 들려요. 마음에 드는 걸 고르세요.</p>${Object.entries(SETS).map(([k, x]) => { const all = ['SSR', 'SR', 'R'].every(r => sndOf(r) === k); return `<div class="so ${all ? 'on' : ''}"><b>${x[0]}</b><p>${x[1]}</p><div class="row" style="justify-content:flex-start">${['R', 'SR', 'SSR'].map(r => `<button data-hear="${k}" data-r="${r}" aria-label="${x[0]} ${r} 듣기">▶ ${r}</button>`).join('')}<button class="pri" data-use="${k}" ${all ? 'disabled' : ''}>${all ? '쓰는 중' : '이걸로 쓰기'}</button></div></div>`; }).join('')}
      <h2>등급마다 다르게</h2><div class="g2" style="grid-template-columns:repeat(3,1fr)">${['SSR', 'SR', 'R'].map(r => `<label><span>${r}</span><select data-snd="${r}">${opt(Object.entries(SETS).map(([k, x]) => [k, x[0]]), sndOf(r))}</select></label>`).join('')}</div>
      <label style="margin-top:16px"><span>소리 크기</span><input type="range" min="20" max="150" step="5" data-num data-p="vol" value="${D.vol ?? 100}"></label>
      <h2>배경음악</h2><div class="row" style="justify-content:flex-start"><select data-p="bgm" data-re aria-label="배경음악">${opt(TUNE, D.bgm ?? 'medley')}</select><button data-a="bgm" ${D.bgm === 'off' ? 'disabled' : ''}>${hearing ? '■ 멈추기' : '▶ 듣기'}</button></div><p class="sm">카드를 뽑는 동안에는 꺼졌다가, 메인으로 돌아오면 이어서 나와요.</p>
      <label><span>배경음악 크기</span><input type="range" min="20" max="150" step="5" data-num data-p="bgmVol" value="${D.bgmVol ?? 100}"></label>
      <h2>처음 들어온 사람</h2><label class="ck"><input type="checkbox" data-p="sndOn" ${D.sndOn ? 'checked' : ''}><span>처음부터 소리 켜 두기</span></label><p class="sm">켜 두면 화면을 처음 누를 때부터 소리가 나요. 꺼 두면 메인의 스피커 버튼을 눌러야 나요.</p></div>`;
  },
  link() { let t = ''; try { t = localStorage.getItem('haeil-gh') || ''; } catch (e) {} return `<div class="pan"><p>'사이트에 올리기'를 쓰려면 깃허브 열쇠(토큰)가 한 번 필요해요.</p><ol><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">깃허브 토큰 만들기</a>를 열어요.</li><li><b>Repository access</b>에서 <b>Only select repositories</b>를 고르고 <b>Haeil</b>만 선택해요.</li><li><b>Permissions</b>에서 <b>Contents</b>를 <b>Read and write</b>로 바꿔요.</li><li>만든 뒤 나오는 글자를 아래에 붙여 넣어요.</li></ol><label><span>깃허브 토큰</span><input type="password" id="tok" autocomplete="off" value="${esc(t)}"></label><div class="row" style="justify-content:flex-start;margin:12px 0"><button class="pri" data-a="tok">저장</button>${t ? '<button class="del" data-a="untok">이 브라우저에서 지우기</button>' : ''}</div><p class="sm">토큰은 이 브라우저에만 저장돼요. 비밀번호와 같으니 다른 사람이나 채팅에 보내지 마세요. 함께 쓰는 컴퓨터에서는 다 쓰고 지우세요.</p><h2>파일로 주고받기</h2><p class="sm">토큰 없이 고친 내용을 파일로 받아 두거나 다시 불러올 수 있어요.</p><div class="row" style="justify-content:flex-start"><button data-a="exp">파일로 받기</button><button data-a="imp">파일 불러오기</button></div></div>`; }
};
const sum = s => Math.abs(s - 100) < .001 ? '합계 100%' : `합계가 ${+s.toFixed(2)}%예요. 100%에 맞춰 주세요.`;
function form(c) {
  const p = 'cards.' + D.cards.indexOf(c), S = c.rarity === 'SSR';
  return `<div id="form"><label><span>카드 이름</span><input type="text" data-p="${p}.name" value="${esc(c.name)}"></label><label><span>등급</span><select data-p="${p}.rarity" data-re>${opt(RA, c.rarity)}</select></label><label><span>테마</span><select data-p="${p}.theme" data-re>${opt(D.themes.map(t => [t.id, t.name]), c.theme)}</select></label><div><span style="font-weight:700;font-size:14px">그림</span><div class="row" style="justify-content:flex-start;margin-top:5px"><button data-a="one">${c.img ? '그림 바꾸기' : '그림 넣기'}</button>${c.img ? '<button class="del" data-a="noimg">빼기</button>' : ''}</div></div>
    ${S ? `<label class="w"><span>등장 대사</span><textarea rows="2" data-p="${p}.line">${esc(c.line)}</textarea></label><label class="w"><span>등장 방식</span><select data-p="${p}.mode" data-re>${opt([['full', '빛 속에서 초점이 맞음 (배경 있는 그림)'], ['sil', '실루엣에서 얼굴이 드러남 (배경이 투명한 그림)']], c.mode)}</select></label>` : ''}
    <label class="w"><span>설명</span><textarea rows="2" data-p="${p}.desc">${esc(c.desc)}</textarea></label>
    <label><span>좌우 위치</span><input type="range" min="0" max="100" data-num data-p="${p}.x" value="${c.x ?? 50}"></label><label><span>위아래 위치</span><input type="range" min="0" max="100" data-num data-p="${p}.y" value="${c.y ?? 20}"></label><label class="w"><span>크기</span><input type="range" min="1" max="2.5" step="0.05" data-num data-p="${p}.z" value="${c.z || 1}"></label>
    <div class="w row" style="justify-content:flex-start"><button class="pri" data-a="play">연출 보기</button><button data-a="still">다 나온 모습 보기</button><button class="del" data-a="delc" style="margin-left:auto">카드 지우기</button></div></div>`;
}
const fill = () => { D.text = { got: '획득', not: '미획득', ...D.text }; };
function draw() { if (D) fill(); document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab)); $('#pan').innerHTML = D ? PAN[tab]() : ''; stat(); }
function set(path, v) { const k = path.split('.'), last = k.pop(); let o = D; for (const x of k) { if (!Object.hasOwn(o, x)) return; o = o[x]; } if (!Object.hasOwn(o, last) && !['x', 'y', 'z', 'line', 'desc', 'mode', 'pinSec', 'first', 'vol', 'bgm', 'bgmVol', 'sndOn'].includes(last)) return; o[last] = v; }

/* ---------- 누르기 · 쓰기 ---------- */
let stillT;
$('#pan').addEventListener('input', ev => {
  const t = ev.target; if (t.dataset.into) { into[t.dataset.into] = t.dataset.into === 'theme' ? +t.value : t.value; return; } if (t.dataset.snd) { D.snd = { R: sndOf('R'), SR: sndOf('SR'), SSR: sndOf('SSR'), [t.dataset.snd]: t.value }; touch(); return draw(); } if (t.dataset.m) { const n = $('#mn'); if (!n.value && SEASON.includes(D.themes.find(x => x.id === t.dataset.m).name)) n.value = '계절'; return; } if (t.dataset.alias) { D.themes[+t.dataset.alias].alias = t.value.split(',').map(x => x.trim()).filter(Boolean); return touch(); } if (!t.dataset.p) return;
  const v = t.type === 'checkbox' ? t.checked : 'num' in t.dataset ? +t.value : t.value; set(t.dataset.p, v);
  if (/^(vol|bgmVol|sndOn)$/.test(t.dataset.p)) return touch(); if (t.dataset.p === 'bgm' && v === 'off') { hearing = false; post({ gacha: 'bgm', on: false }); }
  if (t.type === 'range') { touch(); clearTimeout(stillT); stillT = setTimeout(() => post({ gacha: 'play', id: sel, at: 99 }), 120); return; }
  if (t.dataset.p === 'first') { touch({ page: 'home' }); return draw(); }
  touch({ page: /^themes/.test(t.dataset.p) ? 'home' : undefined, theme: /^themes/.test(t.dataset.p) ? +t.dataset.p.split('.')[1] : undefined });
  if (/^rates/.test(t.dataset.p)) $('#sum').textContent = sum(['SSR', 'SR', 'R'].reduce((a, k) => a + +D.rates[k], 0)); if ('re' in t.dataset) draw();
});
function kill(id) { const c = D.cards.find(c => c.id === id); if (c) big(`'${c.name}' 카드를 지웠어요`, () => { D.cards = D.cards.filter(x => x !== c); if (sel === id) sel = null; }, { page: 'book' }); }
let armed;
function twice(b, f) { if (armed === b) { armed = null; return f(); } armed = b; const o = b.textContent; b.textContent = '한 번 더 누르면 지워져요'; setTimeout(() => { if (armed === b) { armed = null; b.textContent = o; } }, 3000); }
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, c = D && D.cards.find(c => c.id === sel);
  if (d.zd) { const k = b.parentNode.dataset.zk, v = Math.min(200, Math.max(50, size(k) + +d.zd)); (D.size = D.size || {})[k] = v; b.parentNode.querySelector('output').textContent = v + '%'; touch();
    const go = { head: 'book', got: 'book', not: 'book', cardName: 'book', bookLine: 'lines', name: 'home', sub: 'home', theme: 'home' }[k] || (/^(title|ticket|one|oneSub|ten|tenSub|rate|hist)$/.test(k) ? 'home' : null); if (go) return show({ page: go });
    if (/^(result|again|back)$/.test(k)) return post({ gacha: 'show', what: 'result' }); if (/^(next|all)$/.test(k)) return post({ gacha: 'show', what: 'next' });
    if (/^(say|sceneName|desc)$/.test(k)) { const f = x => D.cards.find(c => c.id === sel && x(c)) || D.cards.find(x), c = f(c => k === 'say' ? c.rarity === 'SSR' && c.line : k === 'desc' ? c.desc : true); if (!c) return say(k === 'say' ? '대사가 있는 SSR 카드가 없어요' : '설명이 있는 카드가 없어요', true); return k === 'desc' ? post({ gacha: 'show', what: 'detail', id: c.id }) : post({ gacha: 'play', id: c.id, at: k === 'say' ? 8.5 : 99 }); } return; }
  if (d.tab) { if (tab === 'sound' && d.tab !== 'sound') { hearing = false; post({ gacha: 'stop' }); } tab = d.tab; return draw(); }
  if (d.j) return d.j === 'pull' ? post({ gacha: 'pull' }) : show({ page: d.j });
  if (d.sel) { sel = d.sel; draw(); $('#form').scrollIntoView({ block: 'center', behavior: 'smooth' }); return post({ gacha: 'play', id: sel, at: 99 }); }
  if (d.new) { const n = blank(d.new); D.cards.push(n); sel = n.id; touch(); return draw(); }
  if (d.look) return show({ page: 'home', theme: +d.look });
  if (d.delt) { const t = D.themes[+d.delt]; return big(`'${t.name}' 테마를 카드까지 지웠어요`, () => { D.themes.splice(+d.delt, 1); D.cards = D.cards.filter(c => c.theme !== t.id); sel = null; into.theme = 0; }, { page: 'home', theme: 0 }); }
  if (b.id === 'vx') { $('#view').classList.remove('over'); return post({ gacha: 'stop' }); }
  if (d.hear || d.a === 'play' || d.a === 'still') { const v = $('#fr').getBoundingClientRect(); if (matchMedia('(max-width:860px)').matches && (v.top < 0 || v.bottom > innerHeight)) $('#view').classList.add('over'); }
  if (d.a === 'bgm') hearing = !hearing; else if (d.hear || d.j) { if (hearing) { hearing = false; post({ gacha: 'bgm', on: false }); if (tab === 'sound') draw(); } }
  if (d.hear || d.a === 'bgm') { /* 소리는 누른 창에서 켜야 막히지 않음 */ try { window.sndCtx = window.sndCtx || new (window.AudioContext || window.webkitAudioContext)(); window.sndCtx.resume(); } catch (e) {} if (!ready) return say('미리보기가 아직 안 켜졌어요. 새로고침해 주세요.', true); }
  if (d.a === 'bgm') { post({ gacha: 'bgm', on: hearing }); return draw(); }
  if (d.hear) return post({ gacha: 'sound', set: d.hear, tier: d.r });
  if (d.use) { D.snd = { R: d.use, SR: d.use, SSR: d.use }; touch(); return draw(); }
  if (d.pin) return pin(d.pin);
  if (d.pb) return movePin(d.pb, -1); if (d.pf) return movePin(d.pf, 1);
  if (d.delc) return kill(d.delc);
  ({
    zreset: () => big('글씨 크기를 처음으로 돌렸어요', () => { D.size = {}; }),
    pick: () => $('#pick').click(), one: () => { target = sel; $('#one').click(); }, noimg: () => { c.img = ''; c.mode = 'full'; heroes(); touch(); draw(); },
    play: () => post({ gacha: 'play', id: sel }), still: () => post({ gacha: 'play', id: sel, at: 99 }),
    delc: () => kill(sel),
    empties: () => { const n = D.cards.filter(c => !c.img).length; big(`그림 없는 카드 ${n}장을 지웠어요`, () => { D.cards = D.cards.filter(c => c.img); if (!D.cards.some(c => c.id === sel)) sel = null; }, { page: 'book' }); },
    back: () => { const was = past.pop(), keep = past; if (!was) return; D = JSON.parse(was); if (!D.cards.some(c => c.id === sel)) sel = null; touch({ page: 'book', theme: 0 }); past = keep; draw(); say('되돌렸어요', false, keep.length > 0); },
    merge: () => {
      const ids = [...document.querySelectorAll('[data-m]:checked')].map(x => x.dataset.m), l = D.themes.filter(t => ids.includes(t.id)), name = $('#mn').value.trim(); if (!name) return say('합친 테마 이름을 적어 주세요', true);
      const same = D.themes.find(t => key(t.name) === key(name)); if (same && !l.includes(same)) l.push(same); if (l.length < 2) return say('테마를 두 개 이상 골라 주세요', true);
      const to = same || l[0], from = l.map(t => t.name).join(', ');
      big(`${from} 테마를 '${name}'(으)로 합쳤어요`, () => { to.alias = [...new Set(l.flatMap(t => [t.name, ...(t.alias || [])]))].filter(a => key(a) !== key(name)); to.name = name; if (l.some(t => t.id === D.first)) D.first = to.id; D.cards.forEach(c => { if (l.some(t => t.id === c.theme)) c.theme = to.id; }); D.themes = D.themes.filter(t => t === to || !l.includes(t)); into.theme = 0; }, { page: 'home' }); show({ page: 'home', theme: D.themes.indexOf(to) });
    },
    drive: () => { const l = driveIds($('#dl').value); if (!l.length) return say('드라이브 링크를 찾지 못했어요', true); l.forEach(i => sel = put(i, false)); heroes(); touch({ page: 'book' }); draw(); say(`${l.length}장 넣었어요`); },
    theme: () => { const t = addTheme('새 테마'), c = blank(t.id, { rarity: 'SSR', name: '새 해일' }); D.cards.push(c); t.hero = c.id; touch({ page: 'home', theme: D.themes.length - 1 }); draw(); },
    tok: () => { const v = $('#tok').value.trim(); if (!v) return say('토큰을 붙여 넣어 주세요', true); try { localStorage.setItem('haeil-gh', v); say('저장했어요. 이제 올릴 수 있어요.'); } catch (e) { say('이 브라우저에서는 저장할 수 없어요', true); } draw(); }, untok: () => { try { localStorage.removeItem('haeil-gh'); } catch (e) {} draw(); say('지웠어요'); },
    exp: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' })); a.download = 'haeil-gacha.json'; a.click(); }, imp: () => $('#imp').click()
  })[d.a]?.();
});
$('#pick').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
$('#one').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const { url, cut } = await clean(f), c = D.cards.find(c => c.id === target); if (!c) return; c.img = url; c.mode = cut ? 'sil' : 'full'; c.x = 50; c.y = cut ? 50 : 20; c.z = 1; touch(); draw(); post({ gacha: 'play', id: c.id, at: 99 }); say('그림을 바꿨어요. 메타데이터는 지웠어요.'); } catch (x) { say(x.message, true); } };
$('#imp').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.cards) || !Array.isArray(d.themes) || !d.text || !d.rates) throw 0; D = d; sel = null; touch({ page: 'home', theme: 0 }); draw(); say('불러왔어요'); } catch (x) { say('에디터에서 받은 파일이 아니에요', true); } };
addEventListener('dragover', e => { e.preventDefault(); const d = $('#drop'); if (d) d.classList.add('over'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) $('#drop')?.classList.remove('over'); });
addEventListener('drop', e => { e.preventDefault(); $('#drop')?.classList.remove('over'); if (D && e.dataTransfer.files.length) { tab = 'cards'; addFiles(e.dataTransfer.files); } });
addEventListener('message', ev => { if (ev.source !== $('#fr').contentWindow || ev.origin !== location.origin || !ev.data) return; const m = ev.data; if (m.gacha === 'ready') { ready = true; if (D) show(); } if (m.gacha === 'size' && D) { (D.size = D.size || {})[m.key] = m.value; dirty = true; stash(); stat(); if (tab === 'text') draw(); } if (m.gacha === 'text' && D) { set(m.path, String(m.value)); dirty = true; stash(); stat(); if (tab !== 'link') $('#pan').innerHTML = PAN[tab](); } });
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });

/* ---------- 깃허브에 올리기: 그림과 내용을 한 번에 커밋 ---------- */
async function gh(path, o = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { ...o, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + localStorage.getItem('haeil-gh'), 'X-GitHub-Api-Version': '2022-11-28' }, body: o.body && JSON.stringify(o.body) });
  if (r.ok) return r.json(); throw new Error(r.status === 401 ? '토큰이 맞지 않거나 기한이 지났어요. 깃허브 연결에서 새로 넣어 주세요.' : r.status === 403 || r.status === 404 ? '토큰에 Haeil 저장소를 쓸 권한이 없어요. Contents를 Read and write로 바꿔 주세요.' : r.status === 409 || r.status === 422 ? '그 사이 저장소가 바뀌었어요. 다시 올려 주세요.' : `깃허브가 응답하지 않아요 (${r.status}). 잠시 뒤 다시 해 주세요.`);
}
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
async function hash(s) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(h)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join(''); }
let force = false;
$('#save').onclick = async () => {
  let t; try { t = localStorage.getItem('haeil-gh'); } catch (e) {} if (!t) { tab = 'link'; draw(); return say('먼저 깃허브 토큰을 넣어 주세요', true); }
  busy = true; stat(); const was = JSON.stringify(D), O = JSON.parse(was);
  try {
    const head = (await gh(`git/ref/heads/${BRANCH}`)).object.sha, now = unb64((await gh(`contents/data.json?ref=${head}`)).content);
    if (now !== base && !force) { force = true; setTimeout(() => force = false, 15000); throw new Error('다른 곳에서 고친 내용이 이미 올라가 있어요. 한 번 더 누르면 지금 화면의 내용으로 덮어써요.'); }
    const tree = [], made = {}, l = O.cards.filter(c => c.img.startsWith('data:')); let n = 0;
    for (const c of l) { const m = c.img.match(/^data:image\/(\w+);base64,(.+)$/); if (!m) continue; const path = `img/${await hash(m[2])}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`; $('#stat').textContent = `그림 올리는 중 ${++n}/${l.length}`;
      if (!made[path]) { made[path] = 1; tree.push({ path: path, mode: '100644', type: 'blob', sha: (await gh('git/blobs', { method: 'POST', body: { content: m[2], encoding: 'base64' } })).sha }); } c.img = path; }
    const txt = JSON.stringify(O, null, 1); tree.push({ path: 'data.json', mode: '100644', type: 'blob', content: txt });
    const bt = (await gh(`git/commits/${head}`)).tree.sha, nt = (await gh('git/trees', { method: 'POST', body: { base_tree: bt, tree } })).sha, cm = (await gh('git/commits', { method: 'POST', body: { message: '해일 가챠 내용 수정', tree: nt, parents: [head] } })).sha;
    await gh(`git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: cm } });
    base = txt; force = false; clearTimeout(saveT); dirty = JSON.stringify(D) !== was; await kv('readwrite', s => s.put(dirty ? { D, base } : { D, base, sent: Date.now() }, 'draft')); say('올렸어요! 1~2분 뒤 사이트에 보여요.');
  } catch (e) { say(e.message === 'Failed to fetch' ? '인터넷 연결을 확인해 주세요' : e.message, true); }
  busy = false; stat();
};
$('#undo').onclick = e => twice(e.currentTarget, async () => { await kv('readwrite', s => s.delete('draft')); dirty = false; location.reload(); });

/* ---------- 시작 ---------- */
(async () => {
  let live = ''; try { const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; live = await r.text(); } catch (e) { say('사이트 내용을 불러오지 못했어요. 새로고침해 주세요.', true); return; }
  const d = await kv('readonly', s => s.get('draft'));
  if (d && d.D && d.sent && (d.base === live || Date.now() - d.sent < 6e5)) { D = d.D; base = d.base; }
  else if (d && d.D && !d.sent) { D = d.D; base = d.base; dirty = true; say('지난번에 고치던 내용을 이어서 열었어요'); }
  else { D = JSON.parse(live); base = live; }
  draw(); show();
})();
