import * as D from './data.js';
import * as S from './store.js';
import { PASS } from './config.js';
import { esc, md, blocks, figure, hydrate, level, LEVELS, toast } from './ui.js';
import { runQuiz } from './quiz.js';
import { mountSim } from './sims.js';

const sec = (n, id, title, body) => `<section class="sec" id="${id}"><h2><span class="n">${n}</span>${title}</h2>${body}</section>`;
const ul = (a, c = '') => `<ul class="${c}">${a.map(x => `<li>${md(x)}</li>`).join('')}</ul>`;

/* Nhớ chỗ đang đọc. Lưu theo mục + đoạn + phần trăm trong đoạn (không theo pixel),
 * nên đổi cỡ chữ, xoay máy hay hình tải chậm vẫn về đúng chỗ. Nằm ở kho kv, khoá "pos:<mã bài>". */
const line = () => document.querySelector('.top').getBoundingClientRect().bottom + 8;   // mép dưới thanh tiêu đề
const secs = a => [...a.querySelectorAll('.sec')];
function whereAmI(a) {
  const y = line(), under = list => list.filter(e => e.getBoundingClientRect().top <= y).pop();
  const s = under(secs(a)); if (!s) return null;                       // còn ở đầu bài
  let el = under([...s.children]) || s; const path = [];
  if (el !== s) {
    path.push([...s.children].indexOf(el));
    const li = /^(OL|UL)$/.test(el.tagName) && under([...el.children]);
    if (li) { path.push([...el.children].indexOf(li)); el = li; }
  }
  const r = el.getBoundingClientRect();
  return { sec: s.id || secs(a).indexOf(s), path, f: r.height ? Math.min(1, (y - r.top) / r.height) : 0 };
}
function goTo(a, pos) {
  let el = typeof pos.sec === 'number' ? secs(a)[pos.sec] : secs(a).find(s => s.id === pos.sec);
  if (!el) return;
  for (const i of pos.path) { if (!el.children[i]) break; el = el.children[i]; }
  const r = el.getBoundingClientRect(), d = r.top + r.height * pos.f - line();
  if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' });
}
let stop = null;
export const stopReading = () => { stop?.(); stop = null; };
/* Đưa về chỗ đang đọc dở rồi theo dõi tiếp. */
export function trackReading(a, id) {
  const key = 'pos:' + id, hash = location.hash, ac = new AbortController(), on = { signal: ac.signal, passive: true };
  let old = S.cache.kv[key], pos, dirty = false, timer, pinned = false, ro;
  if (old && S.isDone(id) && !secs(a).slice(0, 14).some(s => s.id === old.sec)) old = null;   // đã học xong và dừng ở cuối bài: mở lại từ đầu
  const flush = () => { clearTimeout(timer); if (!dirty) return; dirty = false; (pos ? S.put('kv', key, pos) : S.del('kv', key)).catch(() => {}); };
  const unpin = () => { pinned = false; ro?.disconnect(); };
  if (old) {                                  // hình phía trên tải xong làm trang dài ra: giữ chỗ cho tới khi người học chạm vào
    pinned = true; goTo(a, old);
    ro = new ResizeObserver(() => pinned && goTo(a, old)); ro.observe(a);
    for (const e of ['pointerdown', 'touchstart', 'wheel', 'keydown']) addEventListener(e, unpin, on);
    setTimeout(unpin, 5000);
  }
  addEventListener('scroll', () => {
    if (pinned || location.hash !== hash || !a.isConnected) return;
    pos = whereAmI(a); dirty = true; clearTimeout(timer); timer = setTimeout(flush, 300);
  }, on);
  document.addEventListener('visibilitychange', () => document.hidden && flush(), on);
  addEventListener('pagehide', flush, on);
  stop = () => { flush(); unpin(); ac.abort(); };
}

export async function lessonPage(main, id, force) {
  const meta = D.lessonMeta(id);
  if (!meta) { main.innerHTML = '<h1>Không tìm thấy bài này</h1><p><a class="btn" href="#/giao-trinh">Về giáo trình</a></p>'; return; }
  const mod = D.index.modules.find(m => m.id === meta.module);
  const crumb = `<p class="crumb"><a href="#/hp/${mod.id}">Học phần ${mod.id.slice(2)}: ${esc(mod.title)}</a></p>`;
  if (!meta.available) {
    main.innerHTML = `${crumb}<h1>${esc(meta.title)}</h1><div class="box note"><b class="tag">Chưa có nội dung</b><p>Bài này đã có trong lộ trình nhưng chưa được viết. Khi có bản nội dung mới, bài sẽ tự hiện ra ở đây.</p></div><h2>Bài sẽ gồm</h2>${ul(meta.topics)}`;
    return;
  }
  const need = S.isDone(id) ? [] : D.blockers(id, S.isDone);
  if (need.length && !force) {
    main.innerHTML = `${crumb}<h1>${esc(meta.title)}</h1><div class="box note"><b class="tag">Nên học trước</b><p>Bài này dùng kiến thức của ${need.length} bài bạn chưa học xong. Học theo thứ tự sẽ dễ hiểu hơn nhiều.</p></div>
      <div class="list">${need.slice(0, 5).map(l => `<a class="row" href="#/bai/${l.id}"><span class="code">${l.id.slice(2)}</span><span>${esc(l.title)}</span></a>`).join('')}</div>
      <p><a class="btn" href="#/bai/${need[0].id}">Học bài ${need[0].id.slice(2)} trước</a></p>
      <p><a class="btn ghost" href="#/bai/${id}/tra-cuu">Vẫn mở để tra cứu</a></p><p class="muted">Mở để tra cứu thì đọc được toàn bộ, nhưng bài chưa được tính là đã học xong.</p>`;
    return;
  }
  const L = await D.lesson(id), ref = need.length > 0;
  if (!ref) S.markOpened(id);
  const fav = () => !!S.cache.favorites[id], P = L.practice, idx = D.index.lessons.indexOf(meta);
  const next = D.index.lessons.slice(idx + 1).find(l => l.available);

  main.innerHTML = `${crumb}
  <article class="lesson">
    <h1>${esc(L.title)}</h1>
    <p class="meta"><span class="code">${id.slice(2)}</span> ${L.minutes} phút · Ngày ${meta.day} ${level(P.mode)} ${S.isDone(id) ? '<span class="ok">Đã học xong</span>' : ''}</p>
    ${ref ? '<div class="box note"><b class="tag">Đang tra cứu</b><p>Bạn chưa học các bài nền tảng nên kết quả bài này chưa tính vào tiến độ.</p></div>' : ''}
    <div class="acts"><button type="button" class="btn ghost" data-fav aria-pressed="${fav()}">${fav() ? 'Đã lưu' : 'Lưu bài'}</button><button type="button" class="btn ghost" data-go="ghi-chu">Ghi chú</button><button type="button" class="btn ghost" data-go="trac-nghiem">Trắc nghiệm</button></div>
    <details class="toc"><summary>Mục lục bài học</summary><ol></ol></details>
    ${sec(1, 'muc-tieu', 'Mục tiêu bài học', ul(L.goals, 'ticks'))}
    ${sec(2, 'giai-thich', 'Giải thích dễ hiểu', blocks(L.explain))}
    ${sec(3, 'anh-that', 'Hình ảnh thiết bị thực tế', L.photos?.length ? L.photos.map(p => `<figure class="photo"><img loading="lazy" decoding="async" src="${D.assetUrl(p.src)}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}"><figcaption>${md(p.caption)}<br><small>Ảnh chụp: ${esc(p.credit)} · ${p.licenseUrl ? `<a href="${esc(p.licenseUrl)}" target="_blank" rel="noopener">${esc(p.license)}</a>` : esc(p.license)} · <a href="${esc(p.sourceUrl)}" target="_blank" rel="noopener">Trang nguồn</a> · đã thu nhỏ</small></figcaption></figure>`).join('')
      : `<div class="box note"><b class="tag">Chưa có ảnh chụp</b><p>${md(L.photoNote)}</p></div>`)}
    ${sec(4, 'cau-tao', 'Hình cấu tạo có đánh số', figure(L.structure.diagram, L.structure.caption + ' (hình vẽ minh hoạ)', 'numbered'))}
    ${sec(5, 'chu-thich', 'Bảng chú thích từng bộ phận', `<ol class="parts">${L.structure.parts.map(p => `<li data-n="${p.n}"><span class="num">${p.n}</span><div><b>${md(p.vi)}</b><p>${md(p.desc)}</p></div></li>`).join('')}</ol>`)}
    ${sec(6, 'anh-viet', 'Tên Anh - Việt', `<div class="scroll"><table><thead><tr><th>Tiếng Anh</th><th>Đọc gần đúng</th><th>Tiếng Việt</th></tr></thead><tbody>${L.vocab.map(v => `<tr><td lang="en"><b>${esc(v.en)}</b></td><td>${esc(v.say)}</td><td>${esc(v.vi)}</td></tr>`).join('')}</tbody></table></div>`)}
    ${sec(7, 'nguyen-ly', 'Nguyên lý hoạt động', blocks(L.principle))}
    ${sec(8, 'so-do', 'Sơ đồ minh hoạ', figure(L.schematic.diagram, L.schematic.caption) + blocks(L.schematic.blocks))}
    ${sec(9, 'vi-du', 'Ví dụ thực tế', blocks(L.example))}
    ${sec(10, 'thuc-hanh', 'Hướng dẫn thực hành từng bước', `<p>${level(P.mode)} ${esc(LEVELS[P.mode][1])}</p>${P.safety ? blocks([{ type: 'warn', text: P.safety }]) : ''}${P.tools?.length ? `<p><b>Cần chuẩn bị:</b> ${md(P.tools.join(', '))}.</p>` : ''}${P.sim ? '<div class="simbox" data-sim></div>' : ''}
      <ol class="steps">${P.steps.map(s => `<li><h3>${md(s.do)}</h3><dl>${[['Nhìn vào đâu', s.look], ['Chọn mục nào', s.choose], ['Nhấn nút nào', s.press], ['Nhập thông số gì', s.input], ['Kết quả đúng', s.expect], ['Nếu sai thì kiểm tra', s.ifWrong]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${md(v)}</dd></div>`).join('')}</dl></li>`).join('')}</ol>`)}
    ${sec(11, 'ket-qua', 'Kết quả mong đợi', ul(L.expected, 'ticks'))}
    ${sec(12, 'loi', 'Lỗi thường gặp', L.mistakes.map(m => `<div class="mis"><b>${md(m.wrong)}</b><p><i>Vì sao:</i> ${md(m.why)}</p><p><i>Cách sửa:</i> ${md(m.fix)}</p></div>`).join(''))}
    ${sec(13, 'kiem-tra', 'Cách kiểm tra', `<ol>${L.check.map(c => `<li>${md(c)}</li>`).join('')}</ol>`)}
    ${sec(14, 'meo-nho', 'Mẹo ghi nhớ', `<div class="box memo"><p>${md(L.mnemonic)}</p></div>`)}
    ${sec('15–16', 'trac-nghiem', 'Trắc nghiệm và đáp án giải thích', `<p class="muted">Đúng từ ${PASS}/5 câu là hoàn thành bài. Chọn xong sẽ thấy ngay lời giải thích.</p><div data-quiz></div>`)}
    ${L.symbols?.length ? `<section class="sec"><h2>Ký hiệu trong bài</h2><div class="symgrid" data-syms></div></section>` : ''}
    <section class="sec" id="ghi-chu"><h2>Ghi chú của tôi</h2><label class="sr" for="note">Ghi chú</label><textarea id="note" rows="5" placeholder="Viết điều bạn muốn nhớ. Ứng dụng tự lưu.">${esc(S.cache.notes[id]?.text)}</textarea><p class="muted" data-saved>${S.cache.notes[id] ? 'Đã lưu' : ''}</p></section>
    ${L.sources?.length ? `<details class="src"><summary>Nguồn đối chiếu</summary><ul>${L.sources.map(s => `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}</li>`).join('')}</ul></details>` : ''}
    ${next ? `<a class="nextcard" href="#/bai/${next.id}"><small>Bài tiếp theo</small><b>${esc(next.title)}</b></a>` : '<p class="box note">Đây là bài cuối cùng đã có nội dung. Các bài sau đang được viết.</p>'}
  </article>`;

  main.querySelector('.toc ol').innerHTML = [...main.querySelectorAll('.sec[id]')].map(s => `<li><button type="button" class="link" data-go="${s.id}">${s.querySelector('h2').lastChild.textContent}</button></li>`).join('');
  main.onclick = e => {
    const go = e.target.closest('[data-go]');
    if (go) { const t = document.getElementById(go.dataset.go); t.scrollIntoView({ behavior: 'smooth' }); if (go.dataset.go === 'ghi-chu') t.querySelector('textarea').focus({ preventScroll: true }); return; }
    const f = e.target.closest('[data-fav]');
    if (f) { const on = !fav(); (on ? S.put('favorites', id, { at: Date.now() }) : S.del('favorites', id)); f.setAttribute('aria-pressed', on); f.textContent = on ? 'Đã lưu' : 'Lưu bài'; toast(on ? 'Đã thêm vào Bài đã lưu' : 'Đã bỏ khỏi Bài đã lưu'); return; }
    const part = e.target.closest('.parts li');
    if (part) pick(part.dataset.n);
    const g = e.target.closest('.numbered [data-n]');
    if (g) { pick(g.dataset.n); main.querySelector(`.parts li[data-n="${g.dataset.n}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  };
  const pick = n => main.querySelectorAll('.parts li,.numbered [data-n]').forEach(x => x.classList.toggle('on', x.dataset.n === n));

  const note = main.querySelector('#note'), saved = main.querySelector('[data-saved]'); let t;
  const saveNote = async () => { clearTimeout(t); const v = note.value.trim(); try { await (v ? S.put('notes', id, { text: note.value, at: Date.now() }) : S.del('notes', id)); saved.textContent = S.persistent ? (v ? 'Đã lưu' : '') : 'Trình duyệt này không cho lưu lâu dài'; } catch { saved.textContent = 'Chưa lưu được, hãy thử lại'; } };
  note.oninput = () => { saved.textContent = 'Đang lưu…'; clearTimeout(t); t = setTimeout(saveNote, 500); };
  note.onblur = saveNote;

  const qz = main.querySelector('[data-quiz]');
  const start = () => runQuiz(qz, L.quiz, (sc, n) => {
    const pass = sc >= PASS; S.saveQuiz(id, sc, n, pass, !ref);
    if (!pass) return `Bạn cần đúng ${PASS} câu để hoàn thành. Hãy đọc lại lời giải thích ở câu sai rồi làm lại nhé.`;
    return ref ? 'Bạn trả lời tốt, nhưng bài đang ở chế độ tra cứu nên chưa tính vào tiến độ.' : 'Bạn đã hoàn thành bài này.';
  }, sc => sc >= PASS && next ? `<a class="btn" href="#/bai/${next.id}">Học bài tiếp theo</a> ` : '');
  qz.addEventListener('again', () => { start(); qz.scrollIntoView(); });
  start();
  if (P.sim) mountSim(main.querySelector('[data-sim]'), P.sim);
  if (L.symbols?.length) {
    const all = await D.symbols();
    main.querySelector('[data-syms]').innerHTML = L.symbols.map(k => all.find(s => s.id === k)).filter(Boolean).map(s => `<a class="sym" href="#/ky-hieu/${s.id}"><div class="svg" data-svg="${s.svg}"></div><b>${esc(s.code)}</b><span>${esc(s.vi)}</span></a>`).join('');
  }
  hydrate(main);
}
