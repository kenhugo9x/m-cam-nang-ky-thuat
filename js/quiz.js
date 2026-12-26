import { esc, md } from './ui.js';
/* Bộ câu hỏi dùng chung cho cuối bài, kiểm tra học phần và nhận biết ký hiệu.
 * items: [{q, svg?, options, answer, explain, from?}] ; done(score, total) gọi khi trả lời hết. */
export function runQuiz(root, items, done, tail = () => '') {
  let score = 0, left = items.length;
  root.innerHTML = items.map((it, i) => {
    const order = shuffle(it.options.map((_, k) => k));
    return `<fieldset class="q" data-i="${i}"><legend><span>Câu ${i + 1}.</span> ${md(it.q)}</legend>${it.svg ? `<div class="symq"><div class="svg" data-svg="${esc(it.svg)}"></div></div>` : ''}
      ${order.map(k => `<button type="button" class="opt" data-k="${k}">${md(it.options[k])}</button>`).join('')}<div class="ex" hidden></div></fieldset>`;
  }).join('') + '<div class="result" tabindex="-1" hidden></div>';
  root.onclick = e => {
    const b = e.target.closest('.opt'); if (!b) return;
    const f = b.closest('.q'); if (f.dataset.done) return; f.dataset.done = 1;
    const it = items[f.dataset.i], good = +b.dataset.k === it.answer;
    f.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (+o.dataset.k === it.answer) o.classList.add('right'); });
    if (good) score++; else b.classList.add('wrong');
    const ex = f.querySelector('.ex'); ex.hidden = false;
    ex.innerHTML = `<b>${good ? 'Đúng.' : 'Chưa đúng.'}</b> ${good ? '' : `Đáp án: ${md(it.options[it.answer])}. `}${md(it.explain)}`;
    if (--left === 0) {
      const r = root.querySelector('.result'); r.hidden = false;
      const say = done(score, items.length);
      r.innerHTML = `<strong class="big">${score}/${items.length}</strong><p>${say}</p>${tail(score)}<button type="button" class="btn ghost" data-again>Làm lại</button>`;
      r.querySelector('[data-again]').onclick = ev => { ev.stopPropagation(); root.dispatchEvent(new CustomEvent('again')); };
      r.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };
}
export function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
