import * as D from './data.js';
import * as S from './store.js';
import { APP } from './config.js';
import { esc, md, blocks, bar, hydrate, toast, level, LEVELS } from './ui.js';
import { runQuiz, shuffle } from './quiz.js';

const ready = () => D.index.lessons.filter(l => l.available);
const doneCount = (ls = ready()) => ls.filter(l => S.isDone(l.id)).length;
const badge = l => !l.available ? '<span class="st none">Chưa có nội dung</span>' : S.isDone(l.id) ? '<span class="st done">Đã học</span>' : D.blockers(l.id, S.isDone).length ? '<span class="st lock">Cần học bài trước</span>' : S.cache.progress[l.id]?.openedAt ? '<span class="st now">Đang học</span>' : '<span class="st new">Học được</span>';
export const lessonRow = l => `<a class="row${l.available ? '' : ' off'}" href="#/bai/${l.id}"><span class="code">${l.id.slice(2)}</span><span class="t">${esc(l.title)}</span>${badge(l)}</a>`;
const empty = (t, href, b) => `<div class="empty"><p>${t}</p><a class="btn" href="${href}">${b}</a></div>`;
const nextLesson = () => {
  const last = D.lessonMeta(S.cache.kv.lastLesson);
  if (last?.available && !S.isDone(last.id)) return last;
  return ready().find(l => !S.isDone(l.id) && !D.blockers(l.id, S.isDone).length) || ready().find(l => !S.isDone(l.id));
};
const I = {
  path: '<path d="M5 20V9a4 4 0 0 1 8 0v6a3 3 0 0 0 6 0V4"/><circle cx="19" cy="4" r="1.6"/><circle cx="5" cy="20" r="1.6"/>',
  book: '<path d="M4 5h7v15H4zM13 5h7v15h-7z"/>', sym: '<path d="M2 14h6l8-6M16 14h6"/><circle cx="8" cy="14" r="1.4"/>',
  dict: '<path d="M5 4h14v16H7a2 2 0 0 1-2-2zM9 9h6M9 13h6"/>', test: '<path d="M5 4h14v16H5zM8 9l1.5 1.5L12 8M8 15l1.5 1.5L12 14M14 10h3M14 16h3"/>',
  save: '<path d="M6 4h12v16l-6-4-6 4z"/>', prog: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'
};
const tile = (h, i, t, s) => `<a class="tile" href="${h}"><svg viewBox="0 0 24 24">${I[i]}</svg><b>${t}</b><small>${s}</small></a>`;

export async function home(m) {
  const n = nextLesson(), all = ready(), d = doneCount();
  m.innerHTML = `<section class="hero"><p class="slogan">${APP.slogan}</p>
    ${n ? `<a class="continue" href="#/bai/${n.id}"><small>${S.cache.progress[n.id]?.openedAt ? 'Tiếp tục học' : d ? 'Bài tiếp theo' : 'Bắt đầu học'}</small><b>${esc(n.title)}</b><span>Ngày ${n.day} · ${n.minutes} phút</span></a>`
      : '<div class="continue"><small>Tiếp tục học</small><b>Bạn đã học hết các bài đang có</b><span>Các bài sau đang được viết.</span></div>'}
    ${bar(d, all.length, 'Tiến độ')}<p class="muted">Đã học ${d}/${all.length} bài đang có. Toàn bộ lộ trình là ${D.index.lessons.length} bài.</p></section>
    <a class="safety" href="#/an-toan"><b>An toàn trước tiên</b><span>7 mối nguy trong nhà máy và cách nhận ra</span></a>
    <div class="tiles">
      ${tile('#/lo-trinh', 'path', 'Lộ trình học', '90 ngày, tự chọn nhịp')}
      ${tile('#/giao-trinh', 'book', 'Danh mục giáo trình', D.index.modules.length + ' học phần')}
      ${tile('#/ky-hieu', 'sym', 'Sổ tay ký hiệu', D.index.counts.symbols + ' ký hiệu')}
      ${tile('#/tu-dien', 'dict', 'Từ điển Anh - Việt', D.index.counts.terms + ' từ')}
      ${tile('#/kiem-tra', 'test', 'Bài kiểm tra', 'Theo học phần và ký hiệu')}
      ${tile('#/da-luu', 'save', 'Bài đã lưu', Object.keys(S.cache.favorites).length + ' bài, ' + Object.keys(S.cache.notes).length + ' ghi chú')}
      ${tile('#/tien-do', 'prog', 'Tiến độ học tập', `${d} bài đã xong`)}
      ${tile('#/cai-dat', 'set', 'Cài đặt', 'Cỡ chữ, sao lưu, cập nhật')}
    </div>`;
}

export async function course(m) {
  m.innerHTML = `<h1>Giáo trình</h1><p class="lead">16 học phần, đi từ làm quen tới máy thật. Học phần nào chưa viết sẽ ghi rõ.</p><div class="mods">${D.index.modules.map(x => {
    const ls = D.index.lessons.filter(l => l.module === x.id), a = ls.filter(l => l.available), d = doneCount(a);
    return `<a class="mod${a.length ? '' : ' off'}" href="#/hp/${x.id}"><span class="big-n">${x.id.slice(2)}</span><div><b>${esc(x.title)}</b><small>${a.length ? `${a.length}/${ls.length} bài có nội dung · đã học ${d}` : `Chưa có nội dung (${ls.length} bài dự kiến)`}</small>${a.length ? bar(d, a.length, x.title) : ''}</div></a>`;
  }).join('')}</div>`;
}
export async function module(m, id) {
  const x = D.index.modules.find(k => k.id === id); if (!x) return course(m);
  const ls = D.index.lessons.filter(l => l.module === id), a = ls.filter(l => l.available);
  m.innerHTML = `<p class="crumb"><a href="#/giao-trinh">Giáo trình</a></p><h1>Học phần ${id.slice(2)}: ${esc(x.title)}</h1><p class="lead">${esc(x.goal)}</p>
    ${x.requires.length ? `<p class="muted">Nền tảng cần có: ${x.requires.map(r => `<a href="#/hp/${r}">Học phần ${r.slice(2)}</a>`).join(', ')}</p>` : ''}
    ${x.warn ? blocks([{ type: 'warn', text: x.warn }]) : ''}
    <div class="list">${ls.map(lessonRow).join('')}</div>${a.length ? `<p><a class="btn" href="#/kiem-tra/${id}">Kiểm tra học phần</a></p>` : ''}`;
}

export async function roadmap(m) {
  const cur = nextLesson();
  m.innerHTML = `<h1>Lộ trình 90 ngày</h1><p class="lead">Mỗi ngày một bài nhỏ. Bận thì nghỉ, hôm sau học tiếp. Bài đã học có thể học lại bất cứ lúc nào.</p>
  ${D.index.modules.map(x => `<section class="road"><h2>${x.id.slice(2)}. ${esc(x.title)}</h2>${D.index.lessons.filter(l => l.module === x.id).map(l => `<a class="day${l.available ? '' : ' off'}${cur?.id === l.id ? ' cur' : ''}" href="#/bai/${l.id}"><span class="d">Ngày<b>${l.day}</b></span><div><b>${esc(l.title)}</b>${l.available ? `<small><i>Nhớ:</i> ${esc(l.remember)}</small><span class="chips"><span>Hình minh hoạ</span><span>5 câu kiểm tra</span><span>${esc(LEVELS[l.mode][0])}</span></span>` : ''}</div>${badge(l)}</a>`).join('')}</section>`).join('')}`;
  m.querySelector('.cur')?.scrollIntoView({ block: 'center' });
}

function searchBox(ph, val = '') { return `<div class="search"><label class="sr" for="q">${ph}</label><input id="q" type="search" placeholder="${ph}" value="${esc(val)}" autocomplete="off" enterkeyhint="search"></div>`; }
const symCard = s => `<a class="sym" href="#/ky-hieu/${s.id}"><div class="svg" data-svg="${s.svg}"></div><b>${esc(s.code)}</b><span>${esc(s.vi)}</span></a>`;
const keep = {};

export async function symbolsPage(m) {
  const list = await D.symbols(); let g = keep.g || '';
  m.innerHTML = `<h1>Sổ tay ký hiệu</h1><p class="lead">Mỗi ký hiệu ghi rõ tiêu chuẩn và nguồn đối chiếu. <a href="#/tieu-chuan">IEC, ISO, ANSI/JIC khác nhau thế nào?</a></p>${searchBox('Tìm tên Việt, tên Anh hoặc mã', keep.sq)}
    <div class="filters" role="group" aria-label="Nhóm ký hiệu"><button type="button" data-g="">Tất cả</button>${D.index.symbolGroups.map(x => `<button type="button" data-g="${x.id}">${esc(x.title)}</button>`).join('')}</div><p class="muted" data-c aria-live="polite"></p><div class="symgrid"></div>`;
  const q = m.querySelector('#q'), draw = () => {
    keep.g = g; keep.sq = q.value;
    const r = D.searchSymbols(g ? list.filter(s => s.group === g) : list, q.value);
    m.querySelector('[data-c]').textContent = r.length ? r.length + ' ký hiệu' : 'Không tìm thấy. Thử bỏ dấu, dùng tên tiếng Anh, hoặc chọn nhóm Tất cả.';
    m.querySelector('.symgrid').innerHTML = r.map(symCard).join(''); hydrate(m);
    m.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g));
  };
  q.oninput = draw; m.querySelector('.filters').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { g = b.dataset.g; draw(); } };
  draw();
}
const VERIFY = { lib: ['Hình lấy từ thư viện đánh số theo EN 60617', 'ok'], sign: ['Hình lấy từ bộ biển báo ISO 7010', 'ok'], web: ['Theo thư viện và tài liệu kỹ thuật, chưa so với bản tiêu chuẩn gốc', ''], common: ['Cách ghi thông dụng, chưa đối chiếu tiêu chuẩn', 'warnst'] };
export async function symbolPage(m, id) {
  const list = await D.symbols(), s = list.find(x => x.id === id); if (!s) return symbolsPage(m);
  const row = (t, v) => v ? `<h2>${t}</h2><p>${md(v)}</p>` : '', les = D.index.lessons.filter(l => l.symbols?.includes(id));
  m.innerHTML = `<p class="crumb"><a href="#/ky-hieu">Sổ tay ký hiệu</a></p><article class="symfull"><div class="hero-sym"><div class="svg" data-svg="${s.svg}"></div></div>
    <h1>${esc(s.vi)}</h1><p class="en" lang="en">${esc(s.en)}</p>
    <dl class="facts"><div><dt>Mã, chữ đi kèm</dt><dd>${md(s.code)}</dd></div><div><dt>Tiêu chuẩn</dt><dd>${md(s.standard)}</dd></div><div><dt>Tình trạng</dt><dd><span class="${VERIFY[s.verify][1]}">${VERIFY[s.verify][0]}</span></dd></div></dl>
    ${row('Chức năng', s.function)}${row('Nguyên lý hoạt động', s.principle)}${row('Ví dụ trong sơ đồ', s.example)}${row('Cách nhận biết', s.recognize)}${row('Phân biệt với ký hiệu dễ nhầm', s.distinguish)}
    ${s.similar?.length ? `<div class="symgrid">${s.similar.map(k => list.find(x => x.id === k)).filter(Boolean).map(symCard).join('')}</div>` : ''}
    ${les.length ? `<h2>Gặp trong bài</h2><div class="list">${les.map(lessonRow).join('')}</div>` : ''}<p class="muted src">Nguồn hình: ${md(s.source)}</p></article>`;
  hydrate(m);
}
export async function standards(m) {
  const d = await D.json('data/standards.json');
  m.innerHTML = `<p class="crumb"><a href="#/ky-hieu">Sổ tay ký hiệu</a></p><h1>${esc(d.title)}</h1>${blocks(d.blocks)}`; hydrate(m);
}
export async function glossaryPage(m) {
  const list = [...await D.glossary()].sort((a, b) => a.en.localeCompare(b.en, 'en'));
  m.innerHTML = `<h1>Từ điển Anh - Việt</h1>${searchBox('Gõ tiếng Anh hoặc tiếng Việt', keep.gq)}<p class="muted" data-c aria-live="polite"></p><dl class="gloss"></dl>`;
  const q = m.querySelector('#q'), draw = () => {
    keep.gq = q.value; const r = D.searchTerms(list, q.value);
    m.querySelector('[data-c]').textContent = r.length ? r.length + ' từ' : 'Chưa có từ này trong từ điển.';
    m.querySelector('.gloss').innerHTML = r.map(t => `<div><dt><b lang="en">${esc(t.en)}</b>${t.abbr ? ` <span class="code">${esc(t.abbr)}</span>` : ''} <small>${esc(t.say)}</small></dt><dd><b>${esc(t.vi)}</b> ${md(t.desc)}</dd></div>`).join('');
  };
  q.oninput = draw; draw();
}
export async function search(m) {
  const [sy, gl] = [await D.symbols(), await D.glossary()];
  m.innerHTML = `<h1>Tìm kiếm</h1>${searchBox('Tìm bài học, ký hiệu, từ kỹ thuật', keep.q)}<div data-r></div>`;
  const q = m.querySelector('#q'), box = (t, h, n) => n ? `<h2>${t} (${n})</h2>${h}` : '', draw = () => {
    keep.q = q.value; const r = m.querySelector('[data-r]');
    if (!q.value.trim()) { r.innerHTML = '<p class="muted">Gõ có dấu hay không dấu đều được. Ví dụ: dien ap, relay, NO, xi lanh.</p>'; return; }
    const a = D.searchLessons(q.value), b = D.searchSymbols(sy, q.value), c = D.searchTerms(gl, q.value);
    r.innerHTML = a.length + b.length + c.length ? box('Bài học', `<div class="list">${a.slice(0, 15).map(lessonRow).join('')}</div>`, a.length) + box('Ký hiệu', `<div class="symgrid">${b.slice(0, 12).map(symCard).join('')}</div>`, b.length) + box('Từ điển', `<dl class="gloss">${c.slice(0, 15).map(t => `<div><dt><b lang="en">${esc(t.en)}</b></dt><dd><b>${esc(t.vi)}</b> ${md(t.desc)}</dd></div>`).join('')}</dl>`, c.length) : '<p>Không tìm thấy. Thử từ ngắn hơn hoặc tên tiếng Anh.</p>';
    hydrate(m);
  };
  q.oninput = draw; draw(); q.focus();
}

export async function tests(m, id) {
  if (id) return test(m, id);
  const mods = D.index.modules.filter(x => D.index.lessons.some(l => l.module === x.id && l.available)), e = S.cache.exams;
  const res = k => e[k] ? `<span class="st done">Cao nhất ${e[k].best}/${e[k].total}</span>` : '<span class="st new">Chưa làm</span>';
  m.innerHTML = `<h1>Bài kiểm tra</h1><p class="lead">Câu hỏi được trộn mới mỗi lần làm. Học phần chưa có bài học thì chưa có đề.</p><div class="list">
    ${mods.map(x => `<a class="row" href="#/kiem-tra/${x.id}"><span class="code">${x.id.slice(2)}</span><span class="t">${esc(x.title)}</span>${res(x.id)}</a>`).join('')}
    <a class="row" href="#/kiem-tra/ky-hieu"><span class="code">KH</span><span class="t">Nhìn hình đoán ký hiệu</span>${res('ky-hieu')}</a></div>`;
}
async function test(m, id) {
  let make, title;
  if (id === 'ky-hieu') {
    title = 'Nhìn hình đoán ký hiệu'; const all = await D.symbols();
    make = () => shuffle(all).slice(0, 10).map(s => {
      const same = shuffle(all.filter(x => x.id !== s.id && x.vi !== s.vi && x.group === s.group)), rest = shuffle(all.filter(x => x.vi !== s.vi && x.group !== s.group));
      return { q: 'Đây là ký hiệu gì?', svg: s.svg, options: [s.vi, ...[...same, ...rest].slice(0, 3).map(x => x.vi)], answer: 0, explain: `${s.function} [[kh:${s.id}|Xem chi tiết]]` };
    });
  } else {
    const x = D.index.modules.find(k => k.id === id), ls = D.index.lessons.filter(l => l.module === id && l.available); if (!x || !ls.length) return tests(m);
    title = `Kiểm tra học phần ${id.slice(2)}: ${x.title}`;
    const all = (await Promise.all(ls.map(l => D.lesson(l.id)))).flatMap(L => L.quiz.map(q => ({ ...q, explain: `${q.explain} [[bai:${L.id}|Xem lại bài ${L.id.slice(2)}]]` })));
    make = () => shuffle(all).slice(0, 10);
  }
  m.innerHTML = `<p class="crumb"><a href="#/kiem-tra">Bài kiểm tra</a></p><h1>${esc(title)}</h1><div data-quiz></div>`;
  const box = m.querySelector('[data-quiz]'), go = () => { runQuiz(box, make(), (s, n) => {
    const o = S.cache.exams[id]; S.put('exams', id, { best: Math.max(o?.total === n ? o.best : 0, s), total: n, times: (o?.times || 0) + 1, last: s, at: Date.now() });
    return s / n >= .8 ? 'Rất tốt, bạn nắm chắc phần này.' : 'Hãy bấm vào liên kết ở câu sai để xem lại rồi làm lại.';
  }); hydrate(m); };
  box.addEventListener('again', () => { go(); scrollTo(0, 0); }); go();
}

export async function saved(m) {
  const by = s => Object.keys(S.cache[s]).map(D.lessonMeta).filter(Boolean), f = by('favorites'), n = by('notes');
  m.innerHTML = `<h1>Bài đã lưu</h1>${f.length ? `<div class="list">${f.map(lessonRow).join('')}</div>` : empty('Chưa lưu bài nào. Mở một bài rồi bấm Lưu bài.', '#/giao-trinh', 'Mở giáo trình')}
    <h2>Ghi chú của tôi</h2>${n.length ? n.map(l => `<a class="notecard" href="#/bai/${l.id}"><b>${esc(l.title)}</b><p>${esc(S.cache.notes[l.id].text.slice(0, 240))}</p></a>`).join('') : '<p class="muted">Chưa có ghi chú. Cuối mỗi bài học có ô để viết.</p>'}`;
}
export async function progress(m) {
  const a = ready(), d = doneCount(), days = new Set(Object.values(S.cache.progress).map(p => p.doneAt && new Date(p.doneAt).toDateString()).filter(Boolean)).size;
  m.innerHTML = `<h1>Tiến độ học tập</h1><div class="stats"><div><strong>${d}</strong><span>bài đã xong</span></div><div><strong>${days}</strong><span>ngày có học xong bài</span></div><div><strong>${Object.keys(S.cache.exams).length}</strong><span>đề đã làm</span></div></div>
    ${bar(d, a.length, 'Tiến độ')}<p class="muted">${d}/${a.length} bài đang có nội dung, trên tổng ${D.index.lessons.length} bài của lộ trình.</p>
    ${D.index.modules.filter(x => a.some(l => l.module === x.id)).map(x => { const ls = a.filter(l => l.module === x.id); return `<h2>${x.id.slice(2)}. ${esc(x.title)}</h2>${bar(doneCount(ls), ls.length, x.title)}<div class="scroll"><table><thead><tr><th>Bài</th><th>Điểm cao nhất</th><th>Số lần làm</th></tr></thead><tbody>${ls.map(l => { const p = S.cache.progress[l.id]; return `<tr><td><a href="#/bai/${l.id}">${esc(l.title)}</a></td><td>${p?.attempts ? `${p.best}/${p.total}` : 'Chưa làm'}</td><td>${p?.attempts || 0}</td></tr>`; }).join('')}</tbody></table></div>`; }).join('')}`;
}
export async function safety(m) {
  const d = await D.json('data/safety.json');
  m.innerHTML = `<h1>An toàn trước tiên</h1>${blocks(d.intro)}<h2>Bốn mức thực hành trong giáo trình</h2>${Object.keys(LEVELS).map(k => `<p>${level(k)} ${LEVELS[k][1]}</p>`).join('')}
    ${d.hazards.map(h => `<section class="sec haz"><h2>${esc(h.title)}</h2><div class="signs">${h.signs.map(s => `<div class="svg" data-svg="${s}"></div>`).join('')}</div><h3>Nhận ra bằng cách nào</h3>${blocks([{ type: 'list', items: h.see }])}<h3>Vì sao nguy hiểm</h3>${blocks(h.why)}<h3>Phải làm</h3>${blocks([{ type: 'list', items: h.do }])}<h3>Không được làm</h3>${blocks([{ type: 'list', items: h.dont }])}</section>`).join('')}${blocks(d.outro)}`;
  hydrate(m);
}

export async function settings(m, hooks) {
  const ui = JSON.parse(localStorage.getItem('mcn-ui') || '{}'), th = document.documentElement.dataset.theme, fs = ui.font || 17;
  const seg = (name, val, opts) => `<div class="seg" role="group" data-seg="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v == val}">${t}</button>`).join('')}</div>`;
  m.innerHTML = `<h1>Cài đặt</h1>
    <h2>Giao diện</h2>${seg('theme', th, [['dark', 'Tối'], ['light', 'Sáng']])}<h2>Cỡ chữ</h2>${seg('font', fs, [[15, 'Nhỏ'], [17, 'Vừa'], [20, 'Lớn'], [23, 'Rất lớn']])}
    <h2>Cài ứng dụng lên máy</h2><div data-install></div>
    <h2>Học khi không có mạng</h2><p data-off>Đang kiểm tra…</p><button type="button" class="btn ghost" data-a="dl" hidden>Tải đủ nội dung</button>
    <h2>Cập nhật</h2><p>Ứng dụng <b>${APP.version}</b> · Nội dung <b>${esc(D.index.dataVersion)}</b></p><button type="button" class="btn" data-a="upd">Kiểm tra bản mới</button><p class="muted">Cập nhật không đụng tới tiến độ, ghi chú và bài đã lưu.</p>
    <h2>Sao lưu tiến độ</h2><p>Đổi điện thoại hoặc xoá trình duyệt sẽ mất tiến độ trên máy này. Hãy lưu một tệp dự phòng.</p><div class="acts"><button type="button" class="btn ghost" data-a="exp">Lưu ra tệp</button><button type="button" class="btn ghost" data-a="imp">Khôi phục từ tệp</button></div><input type="file" accept=".json,application/json" hidden data-file>
    <h2>Xoá dữ liệu học</h2><button type="button" class="btn danger" data-a="wipe">Xoá tiến độ và ghi chú</button><div data-confirm hidden><p>Xoá hẳn tiến độ, ghi chú, bài đã lưu trên máy này? Không lấy lại được nếu chưa sao lưu.</p><button type="button" class="btn danger" data-a="wipe2">Xoá hẳn</button> <button type="button" class="btn ghost" data-a="wipe0">Giữ lại</button></div>
    <h2>Thông tin</h2><p><b>${APP.name}</b><br>Phiên bản: ${APP.version}<br>${APP.description}</p>${blocks((await D.json('data/credits.json')).blocks)}`;
  const off = async () => { const s = await D.offlineStatus(), el = m.querySelector('[data-off]'); if (!el) return; const sw = !!navigator.serviceWorker?.controller;
    el.textContent = !s.supported ? 'Trình duyệt này không hỗ trợ học offline.' : s.have < s.total ? `Mới tải ${s.have}/${s.total} tệp nội dung.` : sw ? `Sẵn sàng. Đã tải đủ ${s.total} tệp nội dung.` : `Đã tải đủ ${s.total} tệp nội dung. Hãy mở lại ứng dụng một lần để dùng được khi mất mạng.`;
    m.querySelector('[data-a=dl]').hidden = !s.supported || s.have >= s.total; };
  off(); hooks.renderInstall(m.querySelector('[data-install]'));
  m.querySelector('[data-file]').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const n = await S.importAll(JSON.parse(await f.text())); toast(`Đã khôi phục ${n} mục`); } catch (x) { toast(x instanceof SyntaxError ? 'Tệp bị hỏng hoặc không đúng loại.' : x.message, 5000); } };
  m.onclick = async e => {
    const sg = e.target.closest('[data-seg] button');
    if (sg) { const k = sg.parentNode.dataset.seg, v = sg.dataset.v; ui[k] = k === 'font' ? +v : v; localStorage.setItem('mcn-ui', JSON.stringify(ui)); if (k === 'font') document.documentElement.style.fontSize = v + 'px'; else document.documentElement.dataset.theme = v; sg.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === sg)); return; }
    const b = e.target.closest('[data-a]'), a = b?.dataset.a, cf = m.querySelector('[data-confirm]');
    if (a === 'dl') { b.disabled = true; try { await D.downloadAll(undefined, (x, y) => { m.querySelector('[data-off]').textContent = `Đang tải ${x}/${y}…`; }); } catch { toast('Tải chưa xong. Kiểm tra mạng rồi thử lại.'); } b.disabled = false; off(); }
    if (a === 'upd') { b.disabled = true; b.textContent = 'Đang kiểm tra…'; await hooks.check(true); if (b.isConnected) { b.disabled = false; b.textContent = 'Kiểm tra bản mới'; } }
    if (a === 'exp') { const u = URL.createObjectURL(new Blob([JSON.stringify(S.exportAll(), null, 1)], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = `m-cam-nang-sao-luu-${new Date().toISOString().slice(0, 10)}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('Đã tạo tệp sao lưu trong mục Tải xuống'); }
    if (a === 'imp') m.querySelector('[data-file]').click();
    if (a === 'wipe') cf.hidden = false; if (a === 'wipe0') cf.hidden = true;
    if (a === 'wipe2') { await S.wipe(); cf.hidden = true; toast('Đã xoá dữ liệu học'); }
  };
}
