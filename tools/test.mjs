#!/usr/bin/env node
/* Chạy thử thật bằng Chromium: mọi trang, cỡ điện thoại, tắt mạng, cập nhật, giữ tiến độ.
 * PART=A chỉ quét mọi trang, PART=B chỉ thử chức năng; bỏ trống là làm cả hai.
 * Cần Playwright. Chạy: PLAYWRIGHT=/đường/dẫn/playwright node tools/test.mjs [thư-mục-lưu-ảnh] */
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const SRC = path.resolve(import.meta.dirname, '..'), SHOT = process.argv[2], PART = process.env.PART || 'AB'; if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mcn-')), site = path.join(tmp, 'kho', 'app'); fs.cpSync(SRC, site, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
let up = true;   // đặt trong thư mục con để chắc rằng chạy được ở địa chỉ kiểu ten.github.io/kho/
const srv = http.createServer((q, s) => { if (!up) return q.socket.destroy(); let f = path.join(tmp, 'kho', decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(f)] || 'text/plain', 'Cache-Control': 'max-age=600' }); s.end(b); }); });
await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/app/`;
let pass = 0, fail = 0; const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log((c ? '  đạt  ' : '  LỖI  ') + n + (c ? '' : '  ' + x)); };
const b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
cx.setDefaultTimeout(8000); const p = await cx.newPage(), bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && bad.push(m.text())); p.on('response', r => r.status() >= 400 && bad.push(r.status() + ' ' + r.url()));
const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForFunction(() => document.querySelector('#main h1, #main .hero')); await p.waitForTimeout(50); };
const shot = async (n, full) => SHOT && p.screenshot({ path: path.join(SHOT, n + '.png'), fullPage: !!full });
const allSvg = async () => { await p.evaluate(async () => { const left = () => [...document.querySelectorAll('[data-svg]')].filter(e => !e.querySelector('svg')); for (let i = 0; i < 40 && left().length; i++) { left()[0].scrollIntoView(); await new Promise(r => setTimeout(r, 25)); } scrollTo(0, 0); }); return p.evaluate(() => [...document.querySelectorAll('[data-svg]')].filter(e => !e.querySelector('svg')).length); };
const progress = () => p.evaluate(() => new Promise(r => { const q = indexedDB.open('mcn-user'); q.onsuccess = () => { const o = {}, d = q.result, t = d.transaction(['progress', 'notes', 'favorites']); for (const s of ['progress', 'notes', 'favorites']) { t.objectStore(s).getAllKeys().onsuccess = e => { o[s] = e.target.result; }; } t.oncomplete = () => { d.close(); r(o); }; }; }));

console.log('1. Mở lần đầu và tải nội dung');
await p.goto(U); await p.waitForSelector('.tiles'); ok('Trang chủ có đủ 8 ô và nút Bắt đầu học', await p.locator('.tile').count() === 8 && await p.locator('a.continue').count() === 1); await shot('01-trang-chu', 1);
await p.waitForFunction(async () => { const i = await (await fetch('data/index.json')).json(), c = await caches.open('mcn-data'); return (await c.keys()).length === Object.keys(i.files).length + 1; }, null, { timeout: 30000 }); ok('Tải đủ nội dung về máy', true);
const idx = JSON.parse(fs.readFileSync(path.join(site, 'data/index.json')));

if (PART.includes('A')) {
console.log('2. Mọi trang ở bề ngang 360 px');
const pages = ['#/', '#/lo-trinh', '#/giao-trinh', '#/ky-hieu', '#/tieu-chuan', '#/tu-dien', '#/tim', '#/kiem-tra', '#/kiem-tra/ky-hieu', '#/da-luu', '#/tien-do', '#/an-toan', '#/cai-dat', ...idx.modules.map(m => '#/hp/' + m.id), ...idx.lessons.map(l => `#/bai/${l.id}/tra-cuu`)];
let wide = [], empty = [], small = [];
for (const h of pages) { await go(h); const n = await allSvg(); if (n) empty.push(h + ':' + n); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) wide.push(h);
  small.push(...await p.evaluate(h => [...document.querySelectorAll('#main button, #main a.btn, .tabs a')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 34).map(e => h + ' ' + e.textContent.slice(0, 20)), h)); if (/Chưa mở được/.test(await p.textContent('#main'))) empty.push(h + ' không mở được'); }
ok(`${pages.length} trang không bị tràn ngang`, !wide.length, wide.join()); ok('Mọi hình đều hiện', !empty.length, empty.join()); ok('Nút đủ lớn để bấm', !small.length, [...new Set(small)].slice(0, 5).join('; '));
const links = new Set(); for (const h of ['#/', '#/giao-trinh', '#/an-toan', '#/tieu-chuan', '#/cai-dat']) { await go(h); (await p.$$eval('a[href^="#/"]', a => a.map(x => x.getAttribute('href')))).forEach(x => links.add(x)); }
const syms = idx.symbolGroups.flatMap(g => JSON.parse(fs.readFileSync(path.join(site, g.file))).symbols); let sbad = [];
for (const s of syms) { await go('#/ky-hieu/' + s.id); if (await p.textContent('h1') !== s.vi || await allSvg()) sbad.push(s.id); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) sbad.push(s.id + ' tràn'); } ok(`${syms.length} trang ký hiệu mở được và có hình`, !sbad.length, sbad.join());

ok('Quét trang không có lỗi JavaScript hay tệp thiếu', !bad.length, bad.slice(0, 4).join(' | '));
}
if (PART.includes('B')) {
console.log('3. Tìm kiếm');
const find = async (h, q, sel) => { await go(h); await p.fill('#q', q); await p.waitForTimeout(80); return (await p.locator(sel).first().textContent().catch(() => '')) || ''; };
ok('Ký hiệu: "thuong mo" (không dấu) ra NO', /Tiếp điểm thường mở/.test(await find('#/ky-hieu', 'thuong mo', '.sym'))); ok('Ký hiệu: mã "PE"', /Tiếp địa bảo vệ/.test(await find('#/ky-hieu', 'PE', '.sym'))); ok('Ký hiệu: tiếng Anh "fuse"', /Cầu chì/.test(await find('#/ky-hieu', 'fuse', '.sym')));
ok('Từ điển: "dien ap" ra Voltage', /Voltage/.test(await find('#/tu-dien', 'dien ap', '.gloss div'))); ok('Từ điển: "sensor"', /Sensor/.test(await find('#/tu-dien', 'sensor', '.gloss div'))); ok('Bài học: "ohm"', /Định luật Ohm/.test(await find('#/tim', 'ohm', '.row'))); ok('Không có kết quả thì báo rõ', /Không tìm thấy/.test(await find('#/tim', 'zzqq', '[data-r]')));
await p.fill('#q', ''); 

console.log('4. Học bài, khoá theo nền tảng, trắc nghiệm, ghi chú, lưu bài');
await p.evaluate(() => new Promise(r => { const q = indexedDB.open('mcn-user'); q.onsuccess = () => { const t = q.result.transaction(['progress', 'kv'], 'readwrite'); t.objectStore('progress').clear(); t.objectStore('kv').clear(); t.oncomplete = () => { q.result.close(); r(); }; }; })); await p.reload(); await p.waitForSelector('#main h1, .hero');
await go('#/bai/HP01-02'); ok('Bài 2 nhắc học bài 1 trước, vẫn có nút tra cứu', /Nên học trước/.test(await p.textContent('#main')) && await p.locator('text=Vẫn mở để tra cứu').count() === 1); await shot('02-khoa');
await go('#/bai/HP01-10'); ok('Mã bài lạ không làm hỏng trang', /Không tìm thấy/.test(await p.textContent('#main')));
const answer = async (id, right) => { const L = JSON.parse(fs.readFileSync(path.join(site, `data/lessons/${id}.json`))); for (let i = 0; i < 5; i++) { const k = i < right ? L.quiz[i].answer : (L.quiz[i].answer + 1) % L.quiz[i].options.length; await p.locator(`.q[data-i="${i}"] .opt[data-k="${k}"]`).click(); } await p.waitForSelector('.result:not([hidden])'); };
await go('#/bai/HP01-01'); ok('Bài có đủ 16 mục', await p.locator('.sec h2 .n').count() === 15 && /15–16/.test(await p.textContent('#trac-nghiem h2'))); await answer('HP01-01', 3); ok('3/5 câu chưa tính là xong', /cần đúng 4 câu/.test(await p.textContent('.result'))); await p.click('[data-again]'); await answer('HP01-01', 5); ok('5/5 câu thì hoàn thành', /đã hoàn thành/.test(await p.textContent('.result')));
await p.click('[data-fav]'); await p.fill('#note', 'Nút dừng khẩn ở bên phải máy'); await p.waitForTimeout(700); ok('Ghi chú tự lưu', (await p.textContent('[data-saved]')) === 'Đã lưu');
await allSvg(); await p.click('.numbered [data-n="4"] text'); ok('Bấm số trên hình thì sáng dòng chú thích', await p.locator('.parts li[data-n="4"].on').count() === 1);
await go('#/bai/HP01-02'); ok('Học xong bài 1 thì bài 2 mở', await p.locator('.lesson').count() === 1); await answer('HP01-02', 5); await go('#/da-luu'); ok('Bài đã lưu và ghi chú hiện ra', /Máy móc công nghiệp/.test(await p.textContent('.list')) && /bên phải máy/.test(await p.textContent('.notecard')));

console.log('4b. Nhớ chỗ đang đọc, chỉ xin quyền một lần');
{ const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  await c.addInitScript(() => { StorageManager.prototype.persisted = async () => false; StorageManager.prototype.persist = async () => { localStorage.setItem('hoi', +(localStorage.getItem('hoi') || 0) + 1); return false; }; });
  let q = await c.newPage(); const at = () => q.evaluate(() => { const y = document.querySelector('.top').getBoundingClientRect().bottom + 8, e = [...document.querySelectorAll('.steps > li')][2]; return Math.round(e.getBoundingClientRect().top - y); });
  const part = () => q.evaluate(() => { const y = document.querySelector('.top').getBoundingClientRect().bottom + 8, r = document.querySelectorAll('.steps > li')[2].getBoundingClientRect(); return (y - r.top) / r.height; });
  const opened = async () => { await q.waitForSelector('a.continue'); await q.click('a.continue'); await q.waitForSelector('.lesson'); await q.waitForTimeout(900); };
  await q.goto(U); await opened(); ok('Bài mở lần đầu ở đầu trang', await q.evaluate(() => scrollY) === 0);
  const read = async () => { await q.mouse.wheel(0, 1); await q.evaluate(() => { const e = document.querySelectorAll('.steps > li')[2]; scrollBy(0, e.getBoundingClientRect().top - document.querySelector('.top').getBoundingClientRect().bottom + 32); }); await q.waitForTimeout(700); };
  await read(); await read(); const a0 = await at();
  await q.click('.tabs [data-tab=home]'); await opened(); ok('Về Trang chủ rồi Tiếp tục học: đúng chỗ', Math.abs(await at() - a0) <= 3, a0 + ' / ' + await at());
  await q.close(); q = await c.newPage(); await q.goto(U); await opened(); ok('Đóng hẳn, mở lại rồi Tiếp tục học: đúng chỗ', Math.abs(await at() - a0) <= 3, a0 + ' / ' + await at());
  await q.reload(); await q.waitForSelector('.lesson'); await q.waitForTimeout(900); ok('Tải lại trang: đúng chỗ', Math.abs(await at() - a0) <= 3, a0 + ' / ' + await at());
  await q.click('.tabs [data-tab=home]'); await q.waitForSelector('a.continue'); await q.goBack(); await q.waitForSelector('.lesson'); await q.waitForTimeout(900); ok('Nút quay lại: đúng chỗ', Math.abs(await at() - a0) <= 3, a0 + ' / ' + await at());
  const f0 = await part(); await q.evaluate(() => { localStorage.setItem('mcn-ui', JSON.stringify({ font: 23 })); }); await q.goto(U); await q.reload(); await opened(); ok('Đổi cỡ chữ: vẫn đúng đoạn', f0 > 0 && f0 < 1 && Math.abs(await part() - f0) < .02, f0 + ' / ' + await part());
  await q.evaluate(() => { location.hash = '#/bai/HP01-02/tra-cuu'; }); await q.waitForTimeout(600); ok('Bài khác vẫn mở từ đầu', await q.evaluate(() => scrollY) === 0);
  ok('Mở nhiều lần chỉ xin quyền lưu một lần', await q.evaluate(() => localStorage.getItem('hoi')) === '1', await q.evaluate(() => localStorage.getItem('hoi')));
  await c.close(); }

console.log('5. Mô phỏng');
await go('#/bai/HP01-03'); const s1 = p.locator('[data-in=S1]'), hold = async f => { await s1.scrollIntoViewIfNeeded(); const r = await s1.boundingBox(); await p.mouse.move(r.x + 20, r.y + 20); await p.mouse.down(); await f(); await p.mouse.up(); };
await hold(async () => ok('Cửa mở: giữ S1, van vẫn đóng', /ĐÓNG/.test(await p.textContent('.out')))); await p.click('[data-in=B1]'); await hold(async () => ok('Cửa đóng: giữ S1, van mở', /MỞ/.test(await p.textContent('.out')))); ok('Thả S1, van đóng', /ĐÓNG/.test(await p.textContent('.out'))); ok('Ba việc đều được ghi nhận', await p.locator('.tasks li.done').count() === 3, String(await p.locator('.tasks li.done').count())); await p.locator('.simbox').scrollIntoViewIfNeeded(); await shot('03-mo-phong-mach');
await answer('HP01-03', 5); await go('#/bai/HP01-04'); await p.locator('.simbox').scrollIntoViewIfNeeded(); await p.waitForSelector('.simbox svg'); for (let i = 0; i < 4; i++) await p.click('[data-a=next]'); await p.waitForTimeout(900); ok('Chu trình ép tới bước 5/7', /5\/7/.test(await p.textContent('.stepbox'))); await shot('04-chu-trinh');
await go('#/bai/HP02-03/tra-cuu'); await p.fill('[data-k=u]', '24'); await p.fill('[data-k=r]', '120'); ok('Ohm: 24 V : 120 Ω = 0,2 A', /0,2 A/.test(await p.textContent('.read')), await p.textContent('.read'));

console.log('6. Kiểm tra, cài đặt, sao lưu');
await go('#/kiem-tra/ky-hieu'); await allSvg(); for (let i = 0; i < 10; i++) await p.locator(`.q[data-i="${i}"] .opt[data-k="0"]`).click(); ok('Đề ký hiệu chấm 10/10', /10\/10/.test(await p.textContent('.result')));
await go('#/cai-dat'); await p.click('[data-seg=theme] [data-v=light]'); await p.click('[data-seg=font] [data-v="23"]'); await p.reload(); await p.waitForSelector('[data-seg]'); ok('Giao diện sáng và cỡ chữ được nhớ', await p.evaluate(() => document.documentElement.dataset.theme === 'light' && document.documentElement.style.fontSize === '23px'));
let w23 = []; for (const h of ['#/', '#/giao-trinh', '#/ky-hieu', '#/cai-dat', '#/tien-do', '#/lo-trinh', '#/bai/HP01-01', '#/bai/HP02-02/tra-cuu']) { await go(h); await allSvg(); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) w23.push(h); } ok('Cỡ chữ rất lớn không làm tràn trang', !w23.length, w23.join()); await go('#/bai/HP01-01'); await shot('05-sang-chu-lon');
await go('#/cai-dat'); await p.click('[data-seg=theme] [data-v=dark]'); await p.click('[data-seg=font] [data-v="17"]');
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=exp]')]), bk = path.join(tmp, 'bk.json'); await dl.saveAs(bk); await p.click('[data-a=wipe]'); await p.click('[data-a=wipe2]'); await p.waitForTimeout(200); const z = await progress(); await p.setInputFiles('[data-file]', bk); await p.waitForTimeout(400); const y = await progress(); ok('Xoá rồi khôi phục từ tệp sao lưu', !z.progress.length && y.progress.includes('HP01-01') && y.notes.length === 1 && y.favorites.length === 1, JSON.stringify([z, y]));

ok('Không có lỗi JavaScript hay tệp thiếu', !bad.length, bad.slice(0, 4).join(' | ')); bad.length = 0;
console.log('7. Mất mạng (tắt hẳn máy chủ và tắt mạng trình duyệt)');
await p.goto(U); await p.waitForFunction(() => navigator.serviceWorker.controller); up = false; await cx.setOffline(true); await p.goto(U); await p.waitForSelector('.tiles'); ok('Mở lại được khi mất mạng', await p.locator('#net').isVisible());
let off = []; for (const h of ['#/bai/HP01-05/tra-cuu', '#/ky-hieu', '#/ky-hieu/van-5-3', '#/tu-dien', '#/an-toan', '#/bai/HP02-02/tra-cuu', '#/kiem-tra/HP01']) { await go(h); if (await allSvg() || /Chưa mở được/.test(await p.textContent('#main'))) off.push(h); } ok('Bài học, hình, ký hiệu, từ điển, đề đều dùng được', !off.length, off.join()); await go('#/bai/HP01-04'); await answer('HP01-04', 4); ok('Làm trắc nghiệm khi mất mạng vẫn lưu', (await progress()).progress.includes('HP01-04')); await shot('06-mat-mang');
await p.close(); const p2 = await cx.newPage(); await p2.goto(U + '#/tien-do'); await p2.waitForSelector('.stats'); ok('Đóng hẳn rồi mở lại khi mất mạng, tiến độ còn', /4/.test(await p2.textContent('.stats strong')), await p2.textContent('.stats'));

console.log('8. Cập nhật');
up = true; await cx.setOffline(false); const before = await p2.evaluate(() => 1) && fs.readFileSync(path.join(site, 'sw.js'), 'utf8').match(/BUILD = '([^']+)'/)[1];
const lf = path.join(site, 'data/lessons/HP01-01.json'), L = JSON.parse(fs.readFileSync(lf)); L.summary = 'NỘI DUNG MỚI'; L.goals[0] = 'MỤC TIÊU MỚI'; fs.writeFileSync(lf, JSON.stringify(L)); const mf = path.join(site, 'data/meta.json'), M = JSON.parse(fs.readFileSync(mf)); M.dataVersion = 'thu-2'; fs.writeFileSync(mf, JSON.stringify(M)); execFileSync('node', [path.join(site, 'tools/build.mjs')]);
ok('Đổi nội dung không đổi phiên bản giao diện', fs.readFileSync(path.join(site, 'sw.js'), 'utf8').includes(before)); await p2.reload(); await p2.waitForSelector('.upd'); ok('Báo có nội dung mới', /nội dung mới/.test(await p2.textContent('.upd'))); await p2.click('.upd .btn'); await p2.waitForSelector('.upd', { state: 'detached' }); await p2.evaluate(() => { location.hash = '#/bai/HP01-01'; }); await p2.waitForSelector('.lesson'); ok('Bài hiện nội dung mới', /MỤC TIÊU MỚI/.test(await p2.textContent('.lesson'))); ok('Ghi chú vẫn còn', (await p2.inputValue('#note')).includes('bên phải máy')); ok('Bài vẫn đánh dấu đã học', /Đã học xong/.test(await p2.textContent('.meta')));
fs.writeFileSync(path.join(site, 'js/config.js'), fs.readFileSync(path.join(site, 'js/config.js'), 'utf8').replace("version: '1.0.1'", "version: '1.0.2'")); execFileSync('node', [path.join(site, 'tools/build.mjs')]); await p2.evaluate(() => { location.hash = '#/cai-dat'; }); await p2.waitForSelector('[data-a=upd]'); await p2.click('[data-a=upd]'); await p2.waitForSelector('.upd'); ok('Báo có phiên bản ứng dụng mới', /ứng dụng mới/.test(await p2.textContent('.upd'))); await Promise.all([p2.waitForNavigation(), p2.click('.upd .btn')]); await p2.waitForSelector('[data-a=upd]'); ok('Lên 1.0.2', /1\.0\.2/.test(await p2.textContent('#main'))); await p2.evaluate(() => { location.hash = '#/tien-do'; }); await p2.waitForSelector('.stats'); ok('Tiến độ còn sau khi cập nhật ứng dụng', /^4/.test((await p2.textContent('.stats strong')).trim())); ok('Kho giao diện cũ đã dọn', (await p2.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('mcn-app-')).length)) === 1);

console.log('9. Điều kiện cài đặt'); const cdp = await cx.newCDPSession(p2), ins = await cdp.send('Page.getInstallabilityErrors').catch(() => null), man = await cdp.send('Page.getAppManifest'); const er = (ins?.installabilityErrors || []).map(e => e.errorId).filter(e => e !== 'in-incognito'); ok('Chrome không báo thiếu điều kiện cài đặt', ins && !er.length, er.join()); ok('Manifest hợp lệ', !man.errors.length, JSON.stringify(man.errors));
const d = await b.newPage({ viewport: { width: 1280, height: 800 } }); await d.goto(U); await d.waitForSelector('.tiles'); ok('Màn hình máy tính không tràn', await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (SHOT) await d.screenshot({ path: path.join(SHOT, '07-may-tinh.png') });
}
await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log(`\n${pass} đạt, ${fail} lỗi`); process.exit(fail ? 1 : 0);
