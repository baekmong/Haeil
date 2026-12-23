/* 해일 가챠 에디터. 고친 내용은 이 브라우저에 임시 저장되고, '사이트에 올리기'를 눌러야 깃허브에 반영돼요. */
const REPO = 'baekmong/Haeil', BRANCH = 'main';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const src = v => /^(data:image\/|https?:\/\/|img\/)/.test(v) ? v : 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(v) + '=w300';
const LABEL = { game: '브라우저 탭 제목', title: '메인 위 제목', ticket: '티켓 표시', one: '1회 버튼', oneSub: '1회 버튼 작은 글씨', ten: '10회 버튼', tenSub: '10회 버튼 작은 글씨', rate: '확률 버튼', hist: '기록 버튼', nav1: '메뉴 1', nav2: '메뉴 2', nav3: '메뉴 3', nav4: '메뉴 4', result: '결과 화면 제목', again: '다시 뽑기 버튼', back: '돌아가기 버튼', next: '다음 카드 안내', all: '전체 공개 버튼' };
let D, base = '', tab = 'cards', sel = null, dirty = false, ready = false, busy = false, into = { theme: 0, rarity: 'auto' }, target = null;

/* ---------- 임시 저장 (그림이 커서 IndexedDB 사용) ---------- */
const db = new Promise(ok => { try { const r = indexedDB.open('haeil-gacha-edit', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
const kv = async (mode, f) => { const d = await db; if (!d) return; return new Promise(ok => { const r = f(d.transaction('kv', mode).objectStore('kv')); r.onsuccess = () => ok(r.result); r.onerror = () => ok(); }); };
let saveT; const stash = () => { clearTimeout(saveT); saveT = setTimeout(() => kv('readwrite', s => s.put({ D, base }, 'draft')), 400); };

let msgT; function say(t, bad) { const m = $('#msg'); m.textContent = t; m.className = bad ? 'bad' : ''; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => m.hidden = true, bad ? 9000 : 4000); }
const post = o => ready && $('#fr').contentWindow.postMessage(o, location.origin);
const show = (o = {}) => post({ gacha: 'data', data: D, ...o });
function stat() { $('#stat').textContent = busy ? '올리는 중이에요…' : dirty ? '아직 올리지 않은 수정이 있어요' : '사이트와 똑같아요'; $('#save').disabled = !dirty || busy; $('#undo').hidden = !dirty || busy; }
function touch(o) { dirty = true; stash(); stat(); show(o); }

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
const newId = t => { let n = 1; while (D.cards.some(c => c.id === `${t}-${n}`)) n++; return `${t}-${n}`; };
/* 파일 이름에 등급·테마가 있으면 알아서 나눔. 예: 성탄_SSR_산타 해일.png */
function guess(name) {
  let s = name.replace(/\.[^.]+$/, '').normalize('NFC'); const r = (s.match(/(?:^|[^A-Za-z])(SSR|SR|R)(?=$|[^A-Za-z])/i) || [])[1], t = D.themes.find(t => s.includes(t.name) && t.name.length > 1);
  if (r) s = s.replace(new RegExp(`(^|[^A-Za-z])${r}(?=$|[^A-Za-z])`, 'i'), '$1 '); if (t) s = s.replace(t.name, ' ');
  s = s.replace(/[_\-.()[\]]+/g, ' ').replace(/\s+/g, ' ').trim(); return { rarity: r && r.toUpperCase(), theme: t, name: r || t ? s : '' };
}
async function addFiles(files) {
  const l = [...files].filter(f => f.type.startsWith('image/')); if (!l.length) return say('그림 파일을 골라 주세요', true); let n = 0, first;
  for (const f of l) { try { say(`그림 정리 중 ${n + 1}/${l.length}`); const { url, cut } = await clean(f), g = guess(f.name); first = first || put(url, cut, g); if (n) put(url, cut, g); n++; } catch (e) { say(e.message, true); await new Promise(r => setTimeout(r, 1200)); } }
  if (n) { sel = first; touch({ page: 'book' }); draw(); say(`${n}장 넣었어요. 메타데이터는 지웠어요.`); }
}
function put(img, cut, g = {}) {
  const th = g.theme || D.themes[into.theme] || D.themes[0], ra = g.rarity || (into.rarity === 'auto' ? null : into.rarity);
  let c = D.cards.find(c => c.theme === th.id && !c.img && (!ra || c.rarity === ra));
  if (!c) { c = { id: newId(th.id), theme: th.id, rarity: ra || 'R', name: '새 카드', img: '', mode: 'full', x: 50, y: 20, z: 1, line: '', desc: '' }; D.cards.push(c); }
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
      <p style="margin:12px 0 0">파일 이름을 <b style="display:inline;font-size:14px">성탄_SSR_산타 해일.png</b>처럼 지으면 테마, 등급, 이름까지 알아서 들어가요.</p></div>
      <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700;padding:8px 0">구글드라이브 링크로 넣기</summary><p class="sm">드라이브에서 그림을 여러 장 고르고 공유 링크를 복사해 붙여 넣으세요. '링크가 있는 모든 사용자'로 공유된 그림만 보여요. 원본 파일에 메타데이터가 있으면 드라이브에는 그대로 남아요.</p><textarea id="dl" rows="3" aria-label="드라이브 링크"></textarea><button data-a="drive" style="margin-top:8px">링크 넣기</button></details>
      ${c ? form(c) : ''}
      ${D.themes.map(t => { const l = D.cards.filter(c => c.theme === t.id); return `<h2>${esc(t.name)} · ${l.length}장</h2><div class="list">${l.slice().sort((a, b) => 'SSR,SR,R'.indexOf(a.rarity) - 'SSR,SR,R'.indexOf(b.rarity) || 0).map(c => `<button class="cd" data-sel="${esc(c.id)}" aria-pressed="${c.id === sel}"><span class="t">${c.img ? `<img src="${esc(src(c.img))}" alt="" onerror="this.replaceWith('못 불러옴')">` : '그림 없음'}</span><b class="${c.rarity}">${c.rarity}</b>${esc(c.name)}</button>`).join('')}<button class="cd" data-new="${esc(t.id)}" style="text-align:center;min-height:120px">카드 추가</button></div>`; }).join('')}`;
  },
  themes() { return D.themes.map((t, i) => `<div class="th"><label><span>이름</span><input type="text" data-p="themes.${i}.name" value="${esc(t.name)}"></label><label><span>메인에 보일 카드</span><select data-p="themes.${i}.hero">${opt(D.cards.filter(c => c.theme === t.id).map(c => [c.id, `${c.rarity} ${c.name}`]), t.hero)}</select></label><label style="grid-column:1/-1"><span>이름 아래 한 줄</span><input type="text" data-p="themes.${i}.sub" value="${esc(t.sub)}"></label><div class="row" style="grid-column:1/-1;justify-content:flex-start"><button data-look="${i}">메인에서 보기</button>${D.themes.length > 1 ? `<button class="del" data-delt="${i}">테마 지우기</button>` : ''}</div></div>`).join('') + `<button data-a="theme">테마 추가</button>`; },
  text() { return `<div class="g2">${Object.keys(LABEL).map(k => `<label><span>${LABEL[k]}</span><input type="text" data-p="text.${k}" value="${esc(D.text[k])}"></label>`).join('')}</div>`; },
  rates() { const s = ['SSR', 'SR', 'R'].reduce((a, k) => a + +D.rates[k], 0); return `<div class="pan"><div class="g2" style="grid-template-columns:repeat(3,1fr)">${['SSR', 'SR', 'R'].map(k => `<label><span>${k} (%)</span><input type="number" min="0" max="100" step="0.1" data-p="rates.${k}" data-num value="${+D.rates[k]}"></label>`).join('')}</div><p id="sum" class="sm">${sum(s)}</p><label class="ck"><input type="checkbox" data-p="guarantee" ${D.guarantee ? 'checked' : ''}><span>10회 뽑기에 SR 이상 1장은 꼭 나오게</span></label><label class="ck"><input type="checkbox" data-p="onlyTheme" ${D.onlyTheme ? 'checked' : ''}><span>지금 고른 테마의 카드만 나오게</span></label></div>`; },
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
function draw() { document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab)); $('#pan').innerHTML = D ? PAN[tab]() : ''; stat(); }
function set(path, v) { const k = path.split('.'), last = k.pop(); let o = D; for (const x of k) { if (!Object.hasOwn(o, x)) return; o = o[x]; } if (!Object.hasOwn(o, last) && !['x', 'y', 'z', 'line', 'desc', 'mode'].includes(last)) return; o[last] = v; }

/* ---------- 누르기 · 쓰기 ---------- */
let stillT;
$('#pan').addEventListener('input', ev => {
  const t = ev.target; if (t.dataset.into) { into[t.dataset.into] = t.dataset.into === 'theme' ? +t.value : t.value; return; } if (!t.dataset.p) return;
  const v = t.type === 'checkbox' ? t.checked : 'num' in t.dataset ? +t.value : t.value; set(t.dataset.p, v);
  if (t.type === 'range') { touch(); clearTimeout(stillT); stillT = setTimeout(() => post({ gacha: 'play', id: sel, at: 99 }), 120); return; }
  touch({ page: /^themes/.test(t.dataset.p) ? 'home' : undefined, theme: /^themes/.test(t.dataset.p) ? +t.dataset.p.split('.')[1] : undefined });
  if (/^rates/.test(t.dataset.p)) $('#sum').textContent = sum(['SSR', 'SR', 'R'].reduce((a, k) => a + +D.rates[k], 0)); if ('re' in t.dataset) draw();
});
let armed;
function twice(b, f) { if (armed === b) { armed = null; return f(); } armed = b; const o = b.textContent; b.textContent = '한 번 더 누르면 지워져요'; setTimeout(() => { if (armed === b) { armed = null; b.textContent = o; } }, 3000); }
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, c = D && D.cards.find(c => c.id === sel);
  if (d.tab) { tab = d.tab; return draw(); }
  if (d.j) return d.j === 'pull' ? post({ gacha: 'pull' }) : show({ page: d.j });
  if (d.sel) { sel = d.sel; draw(); $('#form').scrollIntoView({ block: 'center', behavior: 'smooth' }); return post({ gacha: 'play', id: sel, at: 99 }); }
  if (d.new) { const n = { id: newId(d.new), theme: d.new, rarity: 'R', name: '새 카드', img: '', mode: 'full', x: 50, y: 20, z: 1, line: '', desc: '' }; D.cards.push(n); sel = n.id; touch(); return draw(); }
  if (d.look) return show({ page: 'home', theme: +d.look });
  if (d.delt) return twice(b, () => { const t = D.themes.splice(+d.delt, 1)[0]; D.cards = D.cards.filter(c => c.theme !== t.id); sel = null; into.theme = 0; touch({ page: 'home', theme: 0 }); draw(); });
  ({
    pick: () => $('#pick').click(), one: () => { target = sel; $('#one').click(); }, noimg: () => { c.img = ''; c.mode = 'full'; touch(); draw(); },
    play: () => post({ gacha: 'play', id: sel }), still: () => post({ gacha: 'play', id: sel, at: 99 }),
    delc: () => twice(b, () => { D.cards = D.cards.filter(x => x.id !== sel); D.themes.forEach(t => { if (t.hero === sel) t.hero = (D.cards.find(x => x.theme === t.id) || {}).id || ''; }); sel = null; touch({ page: 'book' }); draw(); }),
    drive: () => { const l = driveIds($('#dl').value); if (!l.length) return say('드라이브 링크를 찾지 못했어요', true); l.forEach(i => sel = put(i, false)); touch({ page: 'book' }); draw(); say(`${l.length}장 넣었어요`); },
    theme: () => { let n = 1; while (D.themes.some(t => t.id === 't' + n)) n++; const c = { id: `t${n}-1`, theme: 't' + n, rarity: 'SSR', name: '새 해일', img: '', mode: 'full', x: 50, y: 20, z: 1, line: '', desc: '' }; D.cards.push(c); D.themes.push({ id: 't' + n, name: '새 테마', hero: c.id, sub: '' }); touch({ page: 'home', theme: D.themes.length - 1 }); draw(); },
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
addEventListener('message', ev => { if (ev.source !== $('#fr').contentWindow || ev.origin !== location.origin || !ev.data) return; const m = ev.data; if (m.gacha === 'ready') { ready = true; if (D) show(); } if (m.gacha === 'text' && D) { set(m.path, String(m.value)); dirty = true; stash(); stat(); if (tab !== 'link') $('#pan').innerHTML = PAN[tab](); } });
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
