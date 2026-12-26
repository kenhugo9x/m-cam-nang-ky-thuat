import * as D from './js/data.js';
import * as S from './js/store.js';
import * as P from './js/pages.js';
import { lessonPage, stopReading, trackReading } from './js/lesson.js';
import { APP } from './js/config.js';
import { esc, toast } from './js/ui.js';

const main = document.getElementById('main'), banner = document.getElementById('banner');
const ROUTES = {
  '': [P.home, 'home'], 'lo-trinh': [P.roadmap, 'course', 'Lộ trình'], 'giao-trinh': [P.course, 'course', 'Giáo trình'], 'hp': [P.module, 'course', 'Học phần'],
  'bai': [(m, id, x) => lessonPage(m, id, x === 'tra-cuu'), 'course', 'Bài học'], 'ky-hieu': [(m, id) => id ? P.symbolPage(m, id) : P.symbolsPage(m), 'symbols', 'Ký hiệu'],
  'tieu-chuan': [P.standards, 'symbols', 'Tiêu chuẩn'], 'tu-dien': [P.glossaryPage, 'glossary', 'Từ điển'], 'tim': [P.search, '', 'Tìm kiếm'], 'kiem-tra': [P.tests, 'home', 'Kiểm tra'],
  'da-luu': [P.saved, 'home', 'Bài đã lưu'], 'tien-do': [P.progress, 'home', 'Tiến độ'], 'an-toan': [P.safety, 'home', 'An toàn'], 'cai-dat': [m => P.settings(m, { renderInstall, check }), 'settings', 'Cài đặt']
};
const scrolls = new Map(); let lastHash = null, token = 0, back = false;
addEventListener('popstate', () => { back = true; });

async function route() {
  const hash = location.hash, [name = '', a, b] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  stopReading();
  if (lastHash !== null) scrolls.set(lastHash, scrollY);
  const goBack = back && scrolls.has(hash); back = false; lastHash = hash;
  const [fn, tab, title] = ROUTES[name] || ROUTES[''], my = ++token;
  const el = document.createElement('div'); el.className = 'page';
  main.replaceChildren(el);
  document.querySelectorAll('.tabs a').forEach(x => x.dataset.tab === tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  try { await fn(el, a, b); }
  catch (e) { console.error(e); if (my !== token) return; el.innerHTML = `<h1>Chưa mở được trang này</h1><p>${navigator.onLine ? 'Có lỗi khi đọc nội dung.' : 'Phần này chưa được tải về máy và hiện không có mạng.'}</p><p class="muted">${esc(e.message)}</p><button type="button" class="btn">Thử lại</button>`; el.querySelector('button').onclick = route; }
  if (my !== token) return;
  document.title = (title ? (el.querySelector('h1')?.textContent || title) + ' · ' : '') + APP.name;
  if (name !== 'lo-trinh' || goBack) scrollTo(0, goBack && name !== 'bai' ? scrolls.get(hash) : 0);
  if (name !== 'tim') main.focus({ preventScroll: true });
  const les = name === 'bai' && el.querySelector('.lesson'); if (les) trackReading(les, a);
}

function show(msg, btn, act) {
  banner.innerHTML = `<div class="upd"><span>${esc(msg)}</span><button type="button" class="btn small">${esc(btn)}</button><button type="button" class="x" aria-label="Để sau">×</button></div>`;
  banner.querySelector('.btn').onclick = act; banner.querySelector('.x').onclick = () => { banner.innerHTML = ''; };
}
const progress = t => { banner.innerHTML = `<div class="upd"><span>${esc(t)}</span></div>`; };

/* --- Cài đặt ứng dụng --- */
let prompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; const x = document.querySelector('[data-install]'); if (x) renderInstall(x); });
addEventListener('appinstalled', () => { prompt = null; toast('Đã cài ứng dụng'); const x = document.querySelector('[data-install]'); if (x) renderInstall(x); });
function renderInstall(el) {
  if (matchMedia('(display-mode: standalone)').matches) { el.innerHTML = '<p>Bạn đang dùng bản đã cài.</p>'; return; }
  if (prompt) { el.innerHTML = '<button type="button" class="btn">Cài ứng dụng</button>'; el.firstChild.onclick = async () => { prompt.prompt(); await prompt.userChoice; prompt = null; renderInstall(el); }; return; }
  el.innerHTML = '<p>Trên Android: mở bằng Chrome, bấm nút ba chấm ở góc trên bên phải, chọn <b>Thêm vào màn hình chính</b> hoặc <b>Cài đặt ứng dụng</b>.</p><p>Trên máy tính: mở bằng Chrome hoặc Edge, bấm biểu tượng cài đặt ở cuối thanh địa chỉ.</p>';
}

/* --- Cập nhật: giao diện (Service Worker) và nội dung (data/index.json) là hai việc riêng --- */
let reg = null, applying = false;
const offerApp = w => show('Có phiên bản ứng dụng mới.', 'Cập nhật', () => { applying = true; progress('Đang cập nhật ứng dụng…'); w.postMessage('skipWaiting'); });
async function initSW() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  try {
    reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    if (reg.waiting && navigator.serviceWorker.controller) offerApp(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offerApp(w); }); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (applying) location.reload(); });
  } catch (e) { console.warn('Không đăng ký được Service Worker', e); }
}
async function check(manual) {
  if (!navigator.onLine) { if (manual) toast('Đang không có mạng, chưa kiểm tra được.'); return; }
  try {
    await reg?.update().catch(() => {});
    if (reg?.installing) await new Promise(ok => { const w = reg.installing; if (!w) return ok(); w.addEventListener('statechange', () => ['installed', 'redundant'].includes(w.state) && ok()); setTimeout(ok, 15000); });
    if (reg?.waiting) return offerApp(reg.waiting);
    const u = await D.checkUpdate();
    if (u.newer && !u.needsApp) return show(`Có nội dung mới (${u.fresh.dataVersion}).`, 'Tải về', async () => {
      try { await D.applyUpdate(u.fresh, (a, b) => progress(`Đang tải nội dung ${a}/${b}…`)); banner.innerHTML = ''; toast('Đã cập nhật nội dung. Tiến độ của bạn vẫn còn nguyên.'); route(); }
      catch { show('Tải chưa xong, bản cũ vẫn dùng bình thường.', 'Thử lại', () => check(true)); }
    });
    if (manual) toast(u.needsApp ? 'Hãy đóng hẳn ứng dụng rồi mở lại để nhận bản mới.' : 'Bạn đang dùng bản mới nhất.');
  } catch { if (manual) toast('Chưa kiểm tra được. Hãy thử lại khi mạng ổn định.'); }
}

const net = () => { document.getElementById('net').hidden = navigator.onLine; };
addEventListener('online', net); addEventListener('offline', net); net();
addEventListener('hashchange', route);

(async () => {
  try { await Promise.all([S.initStore(), D.loadIndex()]); }
  catch (e) { main.innerHTML = `<h1>Chưa mở được cẩm nang</h1><p>${navigator.onLine ? esc(e.message) : 'Lần đầu sử dụng cần có mạng để tải nội dung về máy.'}</p><button class="btn" onclick="location.reload()">Thử lại</button>`; return; }
  await route();
  if (!S.persistent) toast('Trình duyệt này không cho lưu tiến độ. Hãy tắt chế độ ẩn danh.', 7000);
  await initSW();
  try { await D.downloadAll(); } catch { /* mất mạng giữa chừng: lần mở sau tải tiếp */ }
  check(false);
})();
