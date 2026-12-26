/* Mô phỏng tương tác, chạy hoàn toàn theo dữ liệu trong bài học.
 *   ohm    : kéo điện áp và điện trở, xem dòng điện, công suất
 *   ladder : mạch điều khiển vẽ dạng bậc thang, bấm nút xem mạch chạy
 *   steps  : đi từng bước của một chu trình, tô sáng bộ phận trên hình */
import * as D from './data.js';
import { esc, md, figure, hydrate } from './ui.js';

export function mountSim(root, def) { ({ ohm, ladder, steps })[def.type](root, def); }

const vn = (x, d = 3) => Number(x.toPrecision(d)).toLocaleString('vi-VN', { maximumFractionDigits: 4 });

function ohm(root, d) {
  root.innerHTML = `<h3>${esc(d.title)}</h3><div class="ohm">
    <label>Điện áp U: <output data-u></output><input type="range" data-k="u" min="${d.u[0]}" max="${d.u[1]}" step="${d.u[2]}" value="${d.u[3]}"></label>
    <label>Điện trở R: <output data-r></output><input type="range" data-k="r" min="${d.r[0]}" max="${d.r[1]}" step="${d.r[2]}" value="${d.r[3]}"></label>
    <div class="flow" aria-hidden="true"><i></i></div>
    <p class="read" aria-live="polite"></p><p class="muted" data-note></p></div>`;
  const f = root.querySelector('.flow'), upd = () => {
    const u = +root.querySelector('[data-k=u]').value, r = +root.querySelector('[data-k=r]').value, i = u / r;
    root.querySelector('[data-u]').textContent = vn(u) + ' V'; root.querySelector('[data-r]').textContent = vn(r) + ' Ω';
    root.querySelector('.read').innerHTML = `I = U : R = ${vn(u)} : ${vn(r)} = <b>${vn(i)} A</b> (${vn(i * 1000)} mA)${d.power ? `<br>P = U × I = <b>${vn(u * i)} W</b>` : ''}`;
    f.style.setProperty('--t', i > 0 ? Math.max(.25, Math.min(8, .5 / i)) + 's' : '0s'); f.classList.toggle('off', i === 0);
    root.querySelector('[data-note]').textContent = i === 0 ? 'Điện áp bằng 0 nên không có dòng điện.' : 'Chấm chạy nhanh hơn nghĩa là dòng điện lớn hơn.';
  };
  root.oninput = upd; upd();
}

async function steps(root, d) {
  let i = 0, timer = null;
  root.innerHTML = `<h3>${esc(d.title)}</h3>${figure(d.diagram, '')}<div class="stepbox" aria-live="polite"></div>
    <div class="acts"><button type="button" class="btn ghost" data-a="prev">Lùi</button><button type="button" class="btn" data-a="next">Bước tiếp</button><button type="button" class="btn ghost" data-a="auto">Tự chạy</button></div>`;
  hydrate(root);
  const show = () => {
    const s = d.steps[i];
    root.querySelector('.stepbox').innerHTML = `<b>Bước ${i + 1}/${d.steps.length}: ${md(s.title)}</b><p>${md(s.text)}</p>`;
    root.querySelectorAll('.svg [data-id]').forEach(x => {
      x.classList.toggle('hot', (s.on || []).includes(x.dataset.id));
      if (x.dataset.id.startsWith('show-')) x.style.visibility = (s.show || []).includes(x.dataset.id) ? 'visible' : 'hidden';
      const mv = s.move?.[x.dataset.id]; if (x.dataset.id.startsWith('mv-')) x.style.transform = mv ? `translate(${mv[0]}px,${mv[1]}px)` : '';
    });
    root.querySelector('[data-a=prev]').disabled = i === 0;
    root.querySelector('[data-a=next]').textContent = i === d.steps.length - 1 ? 'Chạy lại từ đầu' : 'Bước tiếp';
  };
  const stop = () => { clearInterval(timer); timer = null; root.querySelector('[data-a=auto]').textContent = 'Tự chạy'; };
  root.addEventListener('svgready', show);
  root.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'auto') {
      if (timer) return stop();
      root.querySelector('[data-a=auto]').textContent = 'Dừng';
      timer = setInterval(() => { if (!root.isConnected) return stop(); i = (i + 1) % d.steps.length; show(); }, 2600);
      return;
    }
    stop(); i = a === 'prev' ? Math.max(0, i - 1) : (i + 1) % d.steps.length; show();
  };
  show();
}

/* rungs: [{in:[phần tử...], out:{id,type,label,ms}}]
 * phần tử: "S1" (thường mở), "!S1" (thường đóng) hoặc {or:[[...],[...]]} (các nhánh song song)
 * out.type: coil | set | reset | ton (đóng trễ ms) | lamp | motor
 * Tuỳ chọn, để máy trong hình chạy theo mạch:
 *   rung.hidden : bậc thang tính ngầm, không vẽ (giả lập máy: xi lanh đi tới đâu, cảm biến nào sáng)
 *   diagram     : hình SVG đặt trên sơ đồ
 *   bind        : {hot:{id:[điều kiện]}, show:{"show-x":[điều kiện]}, move:{"mv-x":[{when:[điều kiện], to:[x,y]}]}}
 *                 điều kiện viết như rung.in; move lấy dòng đầu tiên đúng, không dòng nào đúng thì về chỗ cũ */
function ladder(root, d) {
  const st = {}, tmr = {}; d.inputs.forEach(i => st[i.id] = !!i.init); d.rungs.forEach(r => st[r.out.id] ??= !!r.out.init);
  const names = d.labels || {}, seen = d.rungs.filter(r => !r.hidden), B = d.bind || {};
  root.innerHTML = `<h3>${esc(d.title)}</h3>${d.diagram ? figure(d.diagram, '') : ''}<div class="lad"></div><div class="outs"></div>
    <div class="ins">${d.inputs.map(i => `<button type="button" class="pb ${i.color || ''}" data-in="${i.id}" data-kind="${i.kind}"><b>${esc(i.id)}</b> ${esc(i.label)}<small>${i.kind === 'push' ? 'Giữ để nhấn' : 'Bấm để gạt'}</small></button>`).join('')}</div>
    ${d.tasks ? `<ol class="tasks">${d.tasks.map(t => `<li>${md(t.text)}</li>`).join('')}</ol>` : ''}`;
  const val = e => typeof e === 'string' ? (e[0] === '!' ? !st[e.slice(1)] : st[e]) : e.or.some(b => b.every(val));
  const scan = () => {
    for (let k = 0; k < 8; k++) {
      let ch = false;
      for (const r of d.rungs) {
        const on = r.in.every(val), o = r.out; let v = st[o.id];
        if (o.type === 'set') v = v || on; else if (o.type === 'reset') v = on ? false : v;
        else if (o.type === 'ton') {
          if (!on) { clearTimeout(tmr[o.id]); tmr[o.id] = null; v = false; }
          else if (!v && !tmr[o.id]) tmr[o.id] = setTimeout(() => { if (!root.isConnected) return; tmr[o.id] = null; st[o.id] = true; draw(); }, o.ms);
        } else v = on;
        if (v !== st[o.id]) { st[o.id] = v; ch = true; }
      }
      if (!ch) break;
    }
  };
  const CW = 62, RH = 58;
  const size = s => { let w = 0, h = 1; for (const e of s) { if (typeof e === 'string') w++; else { const b = e.or.map(size); w += Math.max(...b.map(x => x[0])) + .5; h = Math.max(h, b.reduce((a, x) => a + x[1], 0)); } } return [w, h]; };
  const line = (x1, y1, x2, y2, on) => `<path class="w${on ? ' live' : ''}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  function ser(s, x, y, w, live) {
    let o = '';
    const need = size(s)[0] * CW, pad = (w - need) / 2; let cx = x;
    if (pad) { o += line(x, y, x + pad, y, live); cx += pad; }
    for (const e of s) {
      if (typeof e === 'string') {
        const nc = e[0] === '!', id = nc ? e.slice(1) : e, c = val(e), m = cx + CW / 2, a = live && c;
        o += line(cx, y, m - 7, y, live) + line(m + 7, y, cx + CW, y, a) + `<g class="ct${c ? ' closed' : ''}"><path d="M${m - 7} ${y - 11}v22M${m + 7} ${y - 11}v22${nc ? `M${m - 11} ${y + 12}L${m + 11} ${y - 12}` : ''}"/><text x="${m}" y="${y - 17}">${id}</text></g>`;
        live = a; cx += CW;
      } else {
        const bw = Math.max(...e.or.map(b => size(b)[0])) * CW, x1 = cx + CW * .25, x2 = x1 + bw; let by = y, any = false, last = y; const parts = [];
        for (const b of e.or) { const a = live && b.every(val); any ||= a; parts.push([b, by, a]); last = by; by += size(b)[1] * RH; }
        o += line(cx, y, x1, y, live) + line(x1, y, x1, last, live) + line(x2, y, x2, last, any);
        for (const [b, yy] of parts) o += ser(b, x1, yy, bw, live);
        o += line(x2, y, x2 + CW * .25, y, any); live = any; cx = x2 + CW * .25;
      }
    }
    if (pad) o += line(cx, y, cx + pad, y, live);
    return o;
  }
  const paint = () => d.diagram && root.querySelectorAll('.svg [data-id]').forEach(x => {
    const k = x.dataset.id;
    if (B.hot?.[k]) x.classList.toggle('hot', B.hot[k].every(val));
    if (B.show?.[k]) x.style.visibility = B.show[k].every(val) ? 'visible' : 'hidden';
    if (B.move?.[k]) { const m = B.move[k].find(m => m.when.every(val)); x.style.transform = m ? `translate(${m.to[0]}px,${m.to[1]}px)` : ''; }
  });
  const draw = () => {
    scan(); paint();
    const W = Math.max(...seen.map(r => size(r.in)[0])) * CW + 100; let y = 34, o = '';
    for (const r of seen) {
      const on = r.in.every(val), [, h] = size(r.in), xe = W - 88, t = { set: 'S', reset: 'R', ton: 'T' }[r.out.type] || '';
      o += ser(r.in, 12, y, xe - 12, true) + line(xe, y, W - 58, y, on) + line(W - 26, y, W - 12, y, on) +
        `<g class="coil${st[r.out.id] ? ' on' : ''}"><circle cx="${W - 42}" cy="${y}" r="16"/><text x="${W - 42}" y="${y + 5}">${t}</text><text x="${W - 42}" y="${y - 21}">${r.out.id}</text></g>`;
      y += h * RH + 8;
    }
    const H = y - 26;
    root.querySelector('.lad').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="max-width:${W * 1.5}px" role="img" aria-label="Sơ đồ bậc thang"><path class="rail" d="M12 8V${H - 6}M${W - 12} 8V${H - 6}"/>${o}</svg>`;
    root.querySelector('.outs').innerHTML = (d.show || seen.map(r => r.out.id)).map(id => `<span class="out${st[id] ? ' on' : ''} ${esc(names[id]?.kind || '')}"><i></i>${esc(id)}: ${esc(names[id]?.text || '')} <b>${st[id] ? (names[id]?.on || 'BẬT') : (names[id]?.off || 'TẮT')}</b></span>`).join('');
    root.querySelectorAll('[data-in]').forEach(b => { b.classList.toggle('down', st[b.dataset.in]); b.setAttribute('aria-pressed', st[b.dataset.in]); });
    root.querySelectorAll('.tasks li').forEach((li, i, all) => {
      if ((i === 0 || all[i - 1].classList.contains('done')) && Object.entries(d.tasks[i].state).every(([k, v]) => st[k] === v) && !li.classList.contains('done') && draw.user) { li.classList.add('done'); draw.user = false; }
    });
  };
  const set = (id, v) => { if (st[id] === v) return; st[id] = v; draw.user = true; draw(); };
  root.querySelectorAll('[data-in]').forEach(b => {
    const id = b.dataset.in;
    if (b.dataset.kind === 'toggle') { b.onclick = () => set(id, !st[id]); return; }
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); set(id, true); };
    b.onpointerup = b.onpointercancel = b.onblur = () => set(id, false);
    b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); set(id, true); } };
    b.onkeyup = () => set(id, false);
    b.oncontextmenu = e => e.preventDefault();
  });
  if (d.diagram) { root.addEventListener('svgready', paint); hydrate(root); }
  draw();
}
