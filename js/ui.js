import * as D from './data.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Chữ trong dữ liệu: **đậm**, [[kh:mã|chữ]] = liên kết ký hiệu, [[bai:mã|chữ]] = liên kết bài. */
export const md = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/\[\[kh:([\w-]+)\|(.+?)\]\]/g, '<a href="#/ky-hieu/$1">$2</a>')
  .replace(/\[\[bai:([\w-]+)\|(.+?)\]\]/g, '<a href="#/bai/$1">$2</a>');

export function toast(msg, ms = 3200) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms);
}

const LABEL = { like: 'Ví dụ đời thường', note: 'Ghi nhớ', warn: 'Cảnh báo an toàn', formula: 'Công thức' };
export function blocks(list = []) {
  return list.map(b => {
    if (typeof b === 'string') return `<p>${md(b)}</p>`;
    if (b.type === 'list') return `<${b.ordered ? 'ol' : 'ul'}>${b.items.map(i => `<li>${md(i)}</li>`).join('')}</${b.ordered ? 'ol' : 'ul'}>`;
    if (b.type === 'table') return `<div class="scroll"><table><thead><tr>${b.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (b.type === 'formula') return `<div class="box formula"><strong class="f">${md(b.formula)}</strong><ul>${b.where.map(w => `<li>${md(w)}</li>`).join('')}</ul>${b.calc ? `<p>${md(b.calc)}</p>` : ''}</div>`;
    if (b.type === 'diagram') return figure(b.src, b.caption);
    return `<div class="box ${b.type}"><b class="tag">${esc(b.title || LABEL[b.type])}</b><p>${md(b.text)}</p></div>`;
  }).join('');
}

/* Hình SVG được chèn thẳng vào trang để đổi màu theo nền sáng/tối; chỉ tải khi sắp cuộn tới. */
export const figure = (src, caption, cls = '') =>
  `<figure class="dia ${cls}"><div class="svg" data-svg="${esc(src)}" role="img" aria-label="${esc(caption || '')}"></div>${caption ? `<figcaption>${md(caption)}</figcaption>` : ''}</figure>`;

let n = 0;
async function inject(el) {
  if (el.dataset.ok) return; el.dataset.ok = 1;
  try {
    let t = await D.text(el.dataset.svg);
    const u = 'v' + (++n) + '-';           // tránh trùng id giữa các hình trên cùng một trang
    t = t.replace(/\bid="([^"]+)"/g, (_, i) => `id="${u}${i}" data-id="${i}"`).replace(/url\(#([^)]+)\)/g, `url(#${u}$1)`).replace(/href="#([^"]+)"/g, `href="#${u}$1"`);
    el.innerHTML = t;
    el.dispatchEvent(new CustomEvent('svgready', { bubbles: true }));
  } catch { delete el.dataset.ok; el.innerHTML = '<p class="muted">Chưa tải được hình. Hãy mở lại khi có mạng.</p>'; }
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); inject(e.target); } }), { rootMargin: '500px' });
export const hydrate = root => root.querySelectorAll('[data-svg]:not([data-ok])').forEach(e => io.observe(e));

export const bar = (a, b, label) => `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${a}" aria-label="${esc(label)}"><i style="width:${b ? a / b * 100 : 0}%"></i></div>`;
export const LEVELS = {
  theory: ['Lý thuyết', 'Chỉ đọc và quan sát, không chạm vào thiết bị.'],
  sim: ['Mô phỏng', 'Bấm thử ngay trong ứng dụng, không có điện thật.'],
  lowvolt: ['Mô hình điện áp thấp', 'Dùng pin hoặc bộ nguồn an toàn từ 24 V DC trở xuống.'],
  supervised: ['Máy thật, có giám sát', 'Chỉ làm khi có người đủ thẩm quyền hướng dẫn trực tiếp.']
};
export const level = k => `<span class="lv ${k}">${LEVELS[k][0]}</span>`;
