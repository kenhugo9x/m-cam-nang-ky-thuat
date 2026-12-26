/* Nội dung (bài học, ký hiệu, từ điển, hình) và phiên bản nội dung.
 * data/index.json liệt kê mọi tệp kèm mã băm. Tệp được lưu theo "đường-dẫn?h=mã-băm",
 * nên bản cũ và bản mới không đè nhau: tải đủ bản mới rồi mới chuyển sang. */
import { APP } from './config.js';
const CACHE = 'mcn-data', INDEX = 'data/index.json';
const abs = p => new URL(p, document.baseURI).href;
const hasCache = 'caches' in window;
export let index = null;
const memo = new Map();

const urlOf = (path, idx = index) => {
  const f = idx.files[path];
  if (!f) throw new Error('Không có tệp nội dung: ' + path);
  return abs(path) + '?h=' + f.h;
};
export const assetUrl = path => urlOf(path);

export async function loadIndex() {
  if (hasCache) {
    const hit = await (await caches.open(CACHE)).match(abs(INDEX));
    if (hit) { index = await hit.json(); if (index.schema === APP.schema) return index; }
  }
  const fresh = await fetchIndex();
  if (fresh.schema !== APP.schema) throw new Error('Nội dung cần bản ứng dụng mới hơn. Hãy tải lại trang khi có mạng.');
  await saveIndex(fresh);
  return index;
}
async function fetchIndex() {
  const r = await fetch(abs(INDEX), { cache: 'no-store' });
  if (!r.ok) throw new Error('Không tải được mục lục nội dung (' + r.status + ')');
  return r.json();
}
async function saveIndex(idx) {
  index = idx; memo.clear();
  if (hasCache) await (await caches.open(CACHE)).put(abs(INDEX), new Response(JSON.stringify(idx), { headers: { 'Content-Type': 'application/json' } }));
}

async function get(path) {
  const u = urlOf(path);
  if (hasCache) { const hit = await (await caches.open(CACHE)).match(u); if (hit) return hit; }
  const r = await fetch(u);
  if (!r.ok) throw new Error('Không tải được ' + path);
  return r;
}
const once = (path, kind) => {
  const k = kind + path;
  if (!memo.has(k)) memo.set(k, get(path).then(r => r[kind]()).catch(e => { memo.delete(k); throw e; }));
  return memo.get(k);
};
export const json = path => once(path, 'json');
export const text = path => once(path, 'text');
export const lesson = id => json(`data/lessons/${id}.json`);
export const lessonMeta = id => index.lessons.find(l => l.id === id);

async function missing(idx) {
  if (!hasCache) return [];
  const have = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url));
  return Object.keys(idx.files).filter(p => !have.has(urlOf(p, idx)));
}
export async function offlineStatus() {
  const total = Object.keys(index.files).length;
  return { total, have: hasCache ? total - (await missing(index)).length : 0, supported: hasCache };
}
/* Tải mọi tệp còn thiếu của một mục lục. Lỗi giữa chừng thì phần đã tải vẫn dùng được lần sau. */
export async function downloadAll(idx = index, onStep = () => {}) {
  if (!hasCache) return;
  const list = await missing(idx), c = await caches.open(CACHE);
  let done = 0;
  const worker = async () => {
    for (let p; (p = list.pop());) {
      const u = urlOf(p, idx), r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) throw new Error('Tải thiếu: ' + p);
      await c.put(u, r); onStep(++done, done + list.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}
export async function checkUpdate() {
  const fresh = await fetchIndex();
  return { fresh, newer: fresh.build !== index.build, needsApp: fresh.schema !== APP.schema };
}
export async function applyUpdate(fresh, onStep) {
  await downloadAll(fresh, onStep);      // đủ hết rồi mới đổi mục lục
  await saveIndex(fresh);
  if (hasCache) {
    const c = await caches.open(CACHE), keep = new Set([abs(INDEX), ...Object.keys(fresh.files).map(p => urlOf(p))]);
    for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r);
  }
}

/* Tìm kiếm không phân biệt dấu và chữ hoa. */
export const fold = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export function rank(items, q, fields) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  const out = [];
  for (const it of items) {
    let score = 0, ok = true;
    const vals = fields.map(([f, w]) => [fold(typeof f === 'function' ? f(it) : it[f]), w]);
    for (const w of words) {
      let best = 0;
      for (const [v, k] of vals) {
        const i = v.indexOf(w); if (i < 0) continue;
        const start = i === 0 || /[^a-z0-9]/.test(v[i - 1]), end = i + w.length === v.length || /[^a-z0-9]/.test(v[i + w.length]);
        best = Math.max(best, k * (start ? (end ? 4 : 2) : 1));
      }
      if (!best) { ok = false; break; }
      score += best;
    }
    const whole = fold(q).trim();
    if (ok && vals.some(([v]) => v === whole)) score += 50;
    if (ok) out.push([score, it]);
  }
  return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
const LETTERS = s => Array.isArray(s) ? s.join(' ') : s || '';
export const searchLessons = q => rank(index.lessons, q, [['title', 5], [l => LETTERS(l.topics), 4], [l => LETTERS(l.keywords), 4], ['summary', 2], [l => l.text, 1]]);
export const searchSymbols = (list, q) => rank(list, q, [['code', 6], ['vi', 5], ['en', 5], [s => LETTERS(s.keywords), 4], ['function', 1]]);
export const searchTerms = (list, q) => rank(list, q, [['en', 6], ['vi', 6], ['abbr', 6], ['desc', 1]]);

let sym;
export async function symbols() {
  if (sym?.build !== index.build) {
    const all = await Promise.all(index.symbolGroups.map(async g => (await json(g.file)).symbols.map(s => ({ ...s, group: g.id }))));
    sym = { build: index.build, list: all.flat() };
  }
  return sym.list;
}
export const glossary = async () => (await json('data/glossary.json')).terms;

/* Khoá theo nền tảng: chỉ xét các bài đã có nội dung. Người học vẫn mở được ở chế độ tra cứu. */
export function blockers(id, isDone) {
  const me = lessonMeta(id), mod = index.modules.find(m => m.id === me.module);
  const need = index.lessons.filter(l => l.available && !isDone(l.id) &&
    ((l.module === me.module && l.order < me.order) || mod.requires.includes(l.module)));
  return need;
}
