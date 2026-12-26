/* Dữ liệu riêng của người học: tiến độ, bài đã lưu, ghi chú, điểm kiểm tra.
 * Nằm trong IndexedDB, tách hẳn kho giao diện và kho nội dung nên cập nhật không làm mất.
 * Khoá là mã bài (HP01-01). Mã bài đã phát hành thì không đổi, không dùng lại. */
const DB = 'mcn-user', VER = 1, STORES = ['progress', 'favorites', 'notes', 'exams', 'kv'];
let db = null;
export const cache = Object.fromEntries(STORES.map(s => [s, {}]));
export let persistent = true;

const open = () => new Promise((ok, no) => {
  const r = indexedDB.open(DB, VER);
  r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});

/* Xin trình duyệt giữ dữ liệu lâu dài. Có trình duyệt (Firefox) hiện hộp thoại xin phép,
 * nên chỉ xin đúng một lần trên mỗi máy; đã được phép hoặc đã hỏi rồi thì không hỏi lại. */
async function askPersist() {
  try {
    if (!navigator.storage?.persist || localStorage.getItem('mcn-asked') || await navigator.storage.persisted()) return;
    localStorage.setItem('mcn-asked', '1');
    await navigator.storage.persist();
  } catch { /* không xin được thì thôi, dữ liệu vẫn lưu bình thường */ }
}

export async function initStore() {
  try {
    db = await open();
    await Promise.all(STORES.map(s => new Promise((ok, no) => {
      const q = db.transaction(s).objectStore(s).openCursor();
      q.onsuccess = () => { const c = q.result; if (c) { cache[s][c.key] = c.value; c.continue(); } else ok(); };
      q.onerror = () => no(q.error);
    })));
  } catch (e) { console.warn('Không mở được IndexedDB', e); db = null; persistent = false; }
  askPersist();
}

function write(store, fn) {
  if (!db) return Promise.resolve(false);
  return new Promise((ok, no) => {
    const t = db.transaction(store, 'readwrite');
    fn(t.objectStore(store));
    t.oncomplete = () => ok(true);
    t.onerror = t.onabort = () => no(t.error);
  });
}
export function put(store, key, val) { cache[store][key] = val; return write(store, s => s.put(val, key)); }
export function del(store, key) { delete cache[store][key]; return write(store, s => s.delete(key)); }

export const isDone = id => !!cache.progress[id]?.doneAt;
export function markOpened(id) {
  const p = cache.progress[id] || {};
  put('kv', 'lastLesson', id);
  return put('progress', id, { ...p, openedAt: p.openedAt || Date.now(), lastAt: Date.now() });
}
export function saveQuiz(id, score, total, pass, countsAsDone) {
  const p = cache.progress[id] || {};
  return put('progress', id, {
    ...p, attempts: (p.attempts || 0) + 1, best: Math.max(p.best || 0, score), total,
    doneAt: p.doneAt || (pass && countsAsDone ? Date.now() : undefined)
  });
}

/* Sao lưu ra tệp và khôi phục. Khôi phục là gộp: không xoá thứ đang có. */
export const exportAll = () => ({ app: 'mcn', kind: 'backup', format: 1, at: new Date().toISOString(), data: cache });
export async function importAll(obj) {
  if (obj?.app !== 'mcn' || obj.kind !== 'backup' || !obj.data) throw new Error('Tệp này không phải tệp sao lưu của cẩm nang.');
  let n = 0;
  for (const s of STORES) for (const [k, v] of Object.entries(obj.data[s] || {})) {
    const cur = cache[s][k];
    let val = v;
    if (cur && s === 'progress') val = { ...v, ...cur, doneAt: cur.doneAt || v.doneAt, best: Math.max(cur.best || 0, v.best || 0), attempts: Math.max(cur.attempts || 0, v.attempts || 0) };
    else if (cur && s === 'notes') val = (cur.at || 0) >= (v.at || 0) ? cur : v;
    else if (cur) val = cur;
    await put(s, k, val); n++;
  }
  return n;
}
export async function wipe() { for (const s of STORES) { cache[s] = {}; await write(s, o => o.clear()); } }
