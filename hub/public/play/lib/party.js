// にぎやかな演出（合図の帯・ゆれ・紙吹雪・表彰台）。見た目だけで、対局の進みは待たせない。
//   BodogeParty.cut({kind, title, sub, ms})  盤の上を横切る合図。続けて来たら順番に出す
//   BodogeParty.shake(要素)  confetti(箱, 枚数)  podium(箱, [{name, label}])  clear()
//   BodogeParty.button(ボタン)  「演出：あり／なし」の切り替え。この端末に残る
// コマの絵は、すごろくの show.js（SugoShow.hero）があれば使う。
(function (global) {
  'use strict';
  const KEY = 'bgc:party', COLORS = ['#f2695c', '#5f9fe0', '#6cc257', '#ffbd3f', '#b48ae0', '#7fd6cf'];
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* 覚えられないだけ */ }
  const style = document.createElement('style');
  style.textContent = `
  .pt-fx { position: fixed; inset: 0; z-index: 40; pointer-events: none; overflow: hidden; }
  .pt-cut { position: absolute; left: -8%; right: -8%; top: 26%; min-height: 84px; padding: 10px 12%; display: flex; flex-direction: column; justify-content: center; text-align: center; background: #ffd23f; color: #4a3524; border: solid #4a3524; border-width: 4px 0; box-shadow: 0 6px 0 rgba(74, 53, 36, .35); font-family: 'Zen Maru Gothic', sans-serif; font-weight: 900; animation: pt-in var(--ms) both; }
  .pt-cut b { font-size: 34px; line-height: 1.25; }
  .pt-cut span { font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
  .pt-cut.boom { background: #ff8f5a; min-height: 120px; }
  .pt-cut.boom b { font-size: 48px; letter-spacing: .1em; }
  .pt-cut.good { background: #b9e59a; }
  .pt-cut.bad { background: #ffb9ae; }
  .pt-cut.info { background: #bfd8f7; }
  @keyframes pt-in { 0% { transform: translateX(-110%) rotate(-4deg); } 18%, 78% { transform: rotate(-4deg); } 100% { transform: translateX(110%) rotate(-4deg); } }
  .pt-shake { animation: pt-shake .5s linear; }
  @keyframes pt-shake { 15% { transform: translate(-7px, 3px); } 35% { transform: translate(6px, -4px); } 55% { transform: translate(-4px, -2px); } 75% { transform: translate(3px, 2px); } }
  .pt-paper { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 41; }
  .pt-paper i { position: absolute; top: -16px; height: 12px; border-radius: 2px; animation: pt-paper linear both; }
  @keyframes pt-paper { to { transform: translate(24px, 110vh) rotate(900deg); } }
  .pt-podium { display: flex; justify-content: center; align-items: flex-end; gap: 5px; margin: 0 auto 6px; line-height: 1.3; }
  .pt-podium > div { width: 84px; min-width: 0; display: flex; flex-direction: column; align-items: center; }
  .pt-podium .h { width: 48px; margin-bottom: -7px; z-index: 1; }
  .pt-podium .p1 .h { width: 60px; animation: pt-bob .35s ease-in-out infinite alternate; }
  @keyframes pt-bob { from { transform: translateY(1px); } to { transform: translateY(-3px); } }
  .pt-podium svg { width: 100%; display: block; }
  .pt-podium .crown { width: 34px; margin-bottom: -4px; }
  .pt-podium .b { width: 100%; border: 2.5px solid #4a3524; border-radius: 10px 10px 0 0; text-align: center; color: #4a3524; padding: 5px 3px; overflow: hidden; background: #e8b483; height: 46px; }
  .pt-podium .p1 .b { background: #ffd23f; height: 70px; }
  .pt-podium .p2 .b { background: #dfe3ea; height: 56px; }
  .pt-podium b { display: block; font-size: 13px; font-weight: 900; white-space: nowrap; }
  .pt-podium .b span { display: block; font-size: 10px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (prefers-reduced-motion: reduce) { .pt-cut { animation: none; transform: rotate(-4deg); } .pt-shake, .pt-podium .p1 .h { animation: none; } .pt-paper { display: none; } }`;
  document.head.appendChild(style);

  const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; if (html) e.innerHTML = html; return e; };
  let fx = null, line = [], timer = 0;
  function next() {
    timer = 0;
    if (fx) fx.innerHTML = '';
    const o = line.shift();
    if (!o) return;
    if (!fx) { fx = el('pt-fx'); fx.setAttribute('aria-hidden', 'true'); document.body.appendChild(fx); }
    const c = el('pt-cut ' + (o.kind || '')), b = document.createElement('b');
    b.textContent = o.title; c.appendChild(b);
    if (o.sub) { const s = document.createElement('span'); s.textContent = o.sub; c.appendChild(s); }
    const ms = o.ms || 1100;
    c.style.setProperty('--ms', ms + 'ms');
    // ゲームのページが枠の中で縦に長いときも、見せたい場所の上に出す
    const r = o.near && o.near.getBoundingClientRect();
    if (r && r.height) c.style.top = Math.max(8, r.top + r.height / 2 - 55) + 'px';
    fx.appendChild(c);
    if (o.shake) shake(o.shake);
    timer = global.setTimeout(next, ms);
  }
  function cut(o) { if (!on || document.hidden) return; line.push(o); line = line.slice(-3); if (!timer) next(); }
  function clear() { line = []; global.clearTimeout(timer); timer = 0; if (fx) fx.innerHTML = ''; }
  function shake(e) { if (!on || !e) return; e.classList.remove('pt-shake'); void e.offsetWidth; e.classList.add('pt-shake'); }
  function confetti(box, n) {
    if (!on || !box) return;
    const c = el('pt-paper');
    for (let k = 0; k < n; k++) {
      const s = document.createElement('i');
      s.style.cssText = 'left:' + Math.random() * 100 + '%;background:' + COLORS[k % 6] + ';animation-delay:' + (Math.random() * 1.2).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.6).toFixed(2) + 's;width:' + (6 + Math.random() * 6).toFixed(0) + 'px';
      c.appendChild(s);
    }
    box.appendChild(c);
    global.setTimeout(() => c.remove(), 5000);
  }
  /** list は順位の順に {name, label, seat} */
  function podium(box, list) {
    box.innerHTML = '';
    if (!on) return;
    const show = global.SugoShow, p = el('pt-podium');
    [1, 0, 2].forEach(k => {
      const x = list[k];
      if (!x) return;
      const d = el('p' + (k + 1), (k === 0 && show ? '<div class="crown">' + show.CROWN + '</div>' : '') + (show ? '<div class="h">' + show.hero(x.seat % 6, COLORS[x.seat % 6]) + '</div>' : '') + '<div class="b"><b></b><span></span></div>');
      d.querySelector('b').textContent = x.label;
      d.querySelector('.b span').textContent = x.name.replace('（あなた）', '');
      p.appendChild(d);
    });
    box.appendChild(p);
  }
  function button(b) {
    const draw = () => { b.textContent = '演出：' + (on ? 'あり' : 'なし'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    b.addEventListener('click', () => { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* 残らないだけ */ } if (!on) clear(); draw(); });
    draw();
  }
  global.BodogeParty = { cut, clear, shake, confetti, podium, button, get on() { return on; } };
})(window);
