#!/usr/bin/env node
/* Kiểm tra dữ liệu và tạo data/index.json (mục lục + mã băm từng tệp), đóng dấu BUILD vào sw.js.
 * Chạy: node tools/build.mjs      Báo lỗi và dừng nếu bài học thiếu mục hoặc trỏ tới tệp, mã không tồn tại. */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const R = path.resolve(import.meta.dirname, '..'), rd = p => fs.readFileSync(path.join(R, p)), js = p => { try { return JSON.parse(rd(p)); } catch (e) { throw new Error(p + ': ' + e.message); } };
const has = p => fs.existsSync(path.join(R, p)), h = b => createHash('sha256').update(b).digest('hex').slice(0, 10), errs = [], err = (w, m) => errs.push(`${w}: ${m}`);
const fold = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const meta = js('data/meta.json'), cur = js('data/curriculum.json'), used = new Set(['data/glossary.json', 'data/standards.json', 'data/safety.json', 'data/credits.json']);
const needFile = (w, p) => { if (!p || !has(p)) err(w, 'thiếu tệp ' + p); else { used.add(p); if (p.endsWith('.svg') && !/<svg[^>]*viewBox/.test(rd(p).toString())) err(w, 'SVG thiếu viewBox nên sẽ bị cắt: ' + p); } };

// --- Ký hiệu ---
const symIds = new Map(), groups = meta.symbolGroups.map(g => ({ ...g, file: `data/symbols/${g.id}.json` })); let nSym = 0;
const SF = ['id', 'code', 'en', 'vi', 'standard', 'verify', 'source', 'svg', 'function', 'principle', 'example', 'recognize', 'distinguish'];
for (const g of groups) { needFile('nhóm', g.file); for (const s of js(g.file).symbols) { nSym++; if (symIds.has(s.id)) err(s.id, 'trùng mã'); symIds.set(s.id, s); for (const f of SF) if (!s[f]) err(s.id, 'thiếu ' + f); if (!['lib', 'sign', 'web', 'common'].includes(s.verify)) err(s.id, 'verify sai'); needFile(s.id, s.svg); } }
for (const s of symIds.values()) for (const k of s.similar || []) if (!symIds.has(k)) err(s.id, 'similar không có ' + k);

// --- Bài học ---
const lessons = []; let day = 0;
for (const m of cur.modules) m.lessons.forEach(([title, ...topics], i) => {
  const id = `${m.id}-${String(i + 1).padStart(2, '0')}`, f = `data/lessons/${id}.json`, o = { id, module: m.id, order: i + 1, day: ++day, title, topics, available: has(f) };
  if (o.available) {
    const L = js(f), e = x => err(id, x); used.add(f);
    if (L.id !== id) e('id trong tệp là ' + L.id); if (L.title !== title) e(`tên khác giáo trình: "${L.title}"`);
    for (const k of ['summary', 'minutes', 'goals', 'explain', 'structure', 'vocab', 'principle', 'schematic', 'example', 'practice', 'expected', 'mistakes', 'check', 'mnemonic', 'remember', 'quiz', 'keywords']) if (!L[k] || L[k].length === 0) e('thiếu mục ' + k);
    if (!L.photos?.length && !L.photoNote) e('không có ảnh thì phải có photoNote');
    for (const p of L.photos || []) { needFile(id, p.src); for (const k of ['alt', 'caption', 'credit', 'license', 'sourceUrl', 'w', 'h']) if (!p[k]) e('ảnh thiếu ' + k); }
    needFile(id, L.structure.diagram); needFile(id, L.schematic.diagram); if (L.practice.sim?.diagram) needFile(id, L.practice.sim.diagram);
    const svg = has(L.structure.diagram) ? rd(L.structure.diagram).toString() : ''; const ns = new Set([...svg.matchAll(/data-n="(\d+)"/g)].map(x => x[1]));
    for (const p of L.structure.parts) { if (!ns.delete(String(p.n))) e(`số ${p.n} không có trên hình`); if (!p.vi || !p.desc) e('chú thích thiếu ở số ' + p.n); }
    if (ns.size) e('hình có số không chú thích: ' + [...ns]);
    if (L.practice.sim?.type === 'steps') { const sv = rd(L.practice.sim.diagram).toString(); for (const s of L.practice.sim.steps) for (const k of [...(s.on || []), ...(s.show || []), ...Object.keys(s.move || {})]) if (!sv.includes(`id="${k}"`)) e('mô phỏng trỏ tới id không có: ' + k); }
    if (L.practice.sim?.type === 'ladder' && L.practice.sim.bind) { const M = L.practice.sim, sv = M.diagram ? rd(M.diagram).toString() : '', B = M.bind, known = new Set([...M.inputs.map(i => i.id), ...M.rungs.map(r => r.out.id)]); if (!sv) e('bind cần có diagram'); for (const k of [...Object.keys(B.hot || {}), ...Object.keys(B.show || {}), ...Object.keys(B.move || {})]) if (!sv.includes(`id="${k}"`)) e('bind trỏ tới id không có: ' + k); const chk = c => c.forEach(x => typeof x === 'string' ? known.has(x.replace('!', '')) || e('bind dùng tên không có: ' + x) : x.or.forEach(chk)); [...Object.values(B.hot || {}), ...Object.values(B.show || {}), ...Object.values(B.move || {}).flat().map(m => m.when)].forEach(chk); }
    if (!['theory', 'sim', 'lowvolt', 'supervised'].includes(L.practice.mode)) e('practice.mode sai'); if (['lowvolt', 'supervised'].includes(L.practice.mode) && !L.practice.safety) e('thiếu cảnh báo an toàn');
    for (const s of L.practice.steps) if (['do', 'look', 'choose', 'press', 'input', 'expect', 'ifWrong'].some(k => !s[k])) e('bước thực hành thiếu ý: ' + s.do);
    if (L.quiz.length !== 5) e('phải đủ 5 câu hỏi'); for (const q of L.quiz) if (!(q.options.length >= 3) || !(q.answer in q.options) || !q.explain || new Set(q.options).size !== q.options.length) e('câu hỏi lỗi: ' + q.q);
    for (const s of L.symbols || []) if (!symIds.has(s)) e('không có ký hiệu ' + s);
    for (const [, k, v] of JSON.stringify(L).matchAll(/\[\[(kh|bai):([\w-]+)\|/g)) if (k === 'kh' ? !symIds.has(v) : !cur.modules.some(x => v.startsWith(x.id))) e('liên kết hỏng ' + v);
    for (const b of [L.explain, L.principle, L.schematic.blocks, L.example].flat()) if (b?.type === 'diagram') needFile(id, b.src);
    Object.assign(o, { summary: L.summary, minutes: L.minutes, keywords: L.keywords, remember: L.remember, mode: L.practice.mode, symbols: L.symbols || [], text: fold([L.goals, L.structure.parts.map(p => p.vi), L.vocab.map(v => v.en + ' ' + v.vi)].flat().join(' ')) });
  }
  lessons.push(o);
});
for (const f of fs.readdirSync(path.join(R, 'data/lessons'))) if (!used.has('data/lessons/' + f)) err(f, 'bài không có trong curriculum.json');

// --- Từ điển, an toàn, trang phụ ---
const terms = js('data/glossary.json').terms, seen = new Set(); for (const t of terms) { for (const f of ['en', 'vi', 'say', 'desc']) if (!t[f]) err('từ điển ' + t.en, 'thiếu ' + f); const k = t.en.toLowerCase(); if (seen.has(k)) err('từ điển', 'trùng ' + t.en); seen.add(k); }
for (const x of js('data/safety.json').hazards) x.signs.forEach(s => needFile(x.title, s));
for (const p of ['data/standards.json', 'data/safety.json', 'data/credits.json']) for (const [, s] of rd(p).toString().matchAll(/"src":\s*"([^"]+)"/g)) needFile(p, s);

if (errs.length) { console.error('LỖI DỮ LIỆU (' + errs.length + '):\n - ' + errs.join('\n - ')); process.exit(1); }
const files = {}; for (const p of [...used].sort()) { const b = rd(p); files[p] = { h: h(b), s: b.length }; }
const modules = cur.modules.map(({ lessons, ...m }) => m), body = { schema: 1, dataVersion: meta.dataVersion, counts: { symbols: nSym, terms: terms.length, lessons: lessons.filter(l => l.available).length }, modules, lessons, symbolGroups: groups, files };
fs.writeFileSync(path.join(R, 'data/index.json'), JSON.stringify({ ...body, build: h(JSON.stringify(body)) }));

// --- Đóng dấu phiên bản giao diện: đổi bất kỳ tệp giao diện nào thì BUILD đổi theo ---
let sw = rd('sw.js').toString(); const shell = [...sw.match(/SHELL = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(x => x[1]).filter(x => x !== './');
for (const f of shell) if (!has(f)) { console.error('SHELL thiếu ' + f); process.exit(1); }
const ver = rd('js/config.js').toString().match(/version: '([^']+)'/)[1], stamp = ver + '-' + h(shell.map(f => h(rd(f))).join() + sw.replace(/const BUILD = '[^']*'/, ''));
fs.writeFileSync(path.join(R, 'sw.js'), sw.replace(/const BUILD = '[^']*'/, `const BUILD = '${stamp}'`));
const kb = Object.values(files).reduce((a, f) => a + f.s, 0) / 1024;
console.log(`OK. Ứng dụng ${stamp}. Nội dung ${meta.dataVersion}: ${body.counts.lessons}/${lessons.length} bài, ${nSym} ký hiệu, ${terms.length} từ, ${Object.keys(files).length} tệp, ${kb.toFixed(0)} KB.`);
