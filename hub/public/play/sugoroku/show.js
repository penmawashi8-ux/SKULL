// すごろくの見せ方（キャラクター・サイコロ・カットイン・紙吹雪・表彰台）。
// ゲームの進み方には関わらない。ここが動かなくても、勝ち負けは変わらない。
// 乱数は Math.random だけを使う（ゲームの乱数を使うと、オンラインで全員の目がずれる）。
(function (global) {
  'use strict';
  const INK = '#4a3524';
  const S = 'stroke="' + INK + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  // ── キャラクター（6ぴき） ──
  const NAMES = ['ねこ', 'ペンギン', 'ひよこ', 'かえる', 'うさぎ', 'くま'];
  const eyes = (y, d) => '<circle cx="' + (24 - d) + '" cy="' + y + '" r="2.3" fill="' + INK + '"/><circle cx="' + (24 + d) + '" cy="' + y + '" r="2.3" fill="' + INK + '"/>';
  const cheeks = y => '<circle cx="14" cy="' + y + '" r="2.6" fill="#f59a8c"/><circle cx="34" cy="' + y + '" r="2.6" fill="#f59a8c"/>';
  const smile = y => '<path d="M20 ' + y + 'q2 3 4 0q2 3 4 0" fill="none" ' + S + '/>';
  const FACE = [
    { fur: '#f6b765', ears: '<path d="M11 14L10 2L21 8Z M37 14L38 2L27 8Z" fill="#f6b765" ' + S + '/>', face: eyes(21, 6) + cheeks(26) + smile(25) + '<path d="M3 21l7 1M3 27l7-1M45 21l-7 1M45 27l-7-1" ' + S + '/>' },
    { fur: '#5f7fb3', ears: '', face: '<ellipse cx="24" cy="24" rx="11" ry="10" fill="#fffaf0"/>' + eyes(21, 5) + cheeks(26) + '<path d="M20 24h8l-4 5Z" fill="#f29a3a" ' + S + '/>' },
    { fur: '#ffdf5e', ears: '<path d="M24 8q-5-7 0-7q1 3 5 1q0 4-5 6Z" fill="#ffdf5e" ' + S + '/>', face: eyes(20, 6) + cheeks(25) + '<path d="M19 24q5-4 10 0q-5 5-10 0Z" fill="#f29a3a" ' + S + '/>' },
    { fur: '#93d26c', ears: '<circle cx="14" cy="9" r="6" fill="#93d26c" ' + S + '/><circle cx="34" cy="9" r="6" fill="#93d26c" ' + S + '/>', face: '<circle cx="14" cy="9" r="2.4" fill="' + INK + '"/><circle cx="34" cy="9" r="2.4" fill="' + INK + '"/>' + cheeks(24) + '<path d="M16 23q8 7 16 0" fill="none" ' + S + '/>' },
    { fur: '#fffaf0', ears: '<path d="M16 11q-5-11-1-13q6 0 6 11Z M32 11q5-11 1-13q-6 0-6 11Z" transform="translate(0 2)" fill="#fffaf0" ' + S + '/>', face: eyes(21, 6) + cheeks(26) + smile(25) },
    { fur: '#bd8a5a', ears: '<circle cx="12" cy="10" r="5.5" fill="#bd8a5a" ' + S + '/><circle cx="36" cy="10" r="5.5" fill="#bd8a5a" ' + S + '/>', face: '<ellipse cx="24" cy="26" rx="7" ry="5.5" fill="#f3dcb8"/>' + eyes(19, 6) + '<ellipse cx="24" cy="24" rx="2.6" ry="2" fill="' + INK + '"/>' + smile(27) },
  ];
  /** 全身。color は、その人の色（台とマフラー） */
  function hero(k, color) {
    const f = FACE[k];
    return '<svg viewBox="0 0 48 58" aria-hidden="true"><ellipse cx="24" cy="52" rx="17" ry="5" fill="' + color + '" ' + S + '/>' +
      '<path d="M12 50q-1-16 12-16t12 16q-12 5-24 0Z" fill="' + f.fur + '" ' + S + '/>' + f.ears +
      '<circle cx="24" cy="22" r="15" fill="' + f.fur + '" ' + S + '/>' + f.face +
      '<path d="M12 35q12 6 24 0v5q-12 6-24 0Z" fill="' + color + '" ' + S + '/></svg>';
  }

  // ── マスの絵 ──
  const G = body => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  const ICON = {
    fwd: G('<path fill="#fffaf0" d="M4 9h8V4l9 8-9 8v-5H4Z"/>'),
    back: G('<path fill="#fffaf0" d="M20 9h-8V4l-9 8 9 8v-5h8Z"/>'),
    rest: G('<path d="M4 5h8l-8 9h8M14 12h6l-6 7h6"/>'),
    again: G('<rect x="4" y="4" width="16" height="16" rx="4" fill="#fffaf0"/><path stroke-width="3.4" d="M9 9h0M15 15h0M12 12h0M15 9h0M9 15h0"/>'),
    reset: G('<path d="M12 12q2-3 4 0t-3 5q-7 2-8-5t7-9q9-1 9 8"/>'),
    text: G('<path fill="#fffaf0" d="M4 4h16v11h-9l-4 5v-5H4Z"/><path d="M8 9h8"/>'),
    start: G('<path d="M6 21V4"/><path fill="#fffaf0" d="M6 4h13l-3 4 3 4H6Z"/>'),
    goal: G('<path fill="#fffaf0" d="M7 4h10v6a5 5 0 0 1-10 0Z"/><path d="M7 6H3q0 5 5 5M17 6h4q0 5-5 5M12 15v4M8 20h8"/>'),
  };
  const CROWN = '<svg viewBox="0 0 24 18" class="crown" aria-hidden="true"><path fill="#ffd23f" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round" d="M3 16L2 4l6 5 4-7 4 7 6-5-1 12Z"/></svg>';

  // ── コース ──
  const STAGES = [
    { id: 'field', name: 'そよかぜ草原' }, { id: 'sea', name: 'きらきら海べ' },
    { id: 'night', name: 'ほしぞら山' }, { id: 'sweets', name: 'おかしの町' },
  ];

  let wrap = null, layer = null, fx = null, toks = [], cols = 4, rows = 8, goal = 31, pace = 1, colors = [], heroes = [];
  const later = (f, ms) => global.setTimeout(f, ms * pace);

  const setPace = v => { pace = v; if (wrap) wrap.style.setProperty('--pc', v); };

  /** 盤を描いたあとに呼ぶ。駒をのせる層と、演出の層を作る */
  function build(o) {
    wrap = o.wrap; cols = o.cols; goal = o.goal; rows = (goal + 1) / cols; colors = o.colors; heroes = o.heroes;
    wrap.dataset.stage = STAGES[o.stage].id;
    setPace(pace);
    wrap.querySelectorAll('.tok-layer, .fx').forEach(e => e.remove());
    layer = el('div', 'tok-layer');
    o.board.appendChild(layer);
    fx = el('div', 'fx');
    wrap.appendChild(fx);
    toks = heroes.map((h, p) => {
      const t = el('div', 'tok', '<div class="tok-in">' + hero(h, colors[p]) + '</div>');
      layer.appendChild(t);
      return { e: t, at: -1 };
    });
  }

  const cell = i => { const r = Math.floor(i / cols), c = i % cols; return [r % 2 ? cols - 1 - c : c, rows - 1 - r]; };
  // 同じマスに何人いるかで、並べ方と大きさを変える。[横, 足もとの高さ, 大きさ]
  const SEATS = [
    [], [[.62, .97, 1]], [[.32, .97, .86], [.7, .97, .86]], [[.22, .97, .74], [.5, .97, .74], [.78, .97, .74]],
    [[.3, .6, .68], [.7, .6, .68], [.3, 1, .68], [.7, 1, .68]],
    [[.22, .6, .62], [.5, .6, .62], [.78, .6, .62], [.35, 1, .62], [.67, 1, .62]],
    [[.2, .6, .62], [.5, .6, .62], [.8, .6, .62], [.2, 1, .62], [.5, 1, .62], [.8, 1, .62]],
  ];

  /** 駒を置き直す。how: 'hop'（1マス跳ねる）・'fly'（ふっとぶ）・''（そのまま） */
  function tokens(pos, out, cur, how) {
    if (!layer) return;
    const at = {};
    pos.forEach((q, p) => { if (!out[p]) (at[q] = at[q] || []).push(p); });
    toks.forEach((t, p) => {
      t.e.classList.toggle('hidden', !!out[p]);
      t.e.classList.toggle('now', p === cur);
      if (out[p]) return;
      const mates = at[pos[p]], s = SEATS[mates.length][mates.indexOf(p)], c = cell(pos[p]);
      t.e.style.left = ((c[0] + s[0]) / cols * 100) + '%';
      t.e.style.top = ((c[1] + s[1]) / rows * 100) + '%';
      t.e.style.width = (s[2] * (cols === 6 ? .62 : .46) / cols * 100) + '%';
      t.e.style.zIndex = String(10 + c[1] * 10 + Math.round(s[1] * 5) + (p === cur ? 5 : 0));
      if (t.at >= 0 && t.at !== pos[p] && how) replay(t.e, how === 'hop' && p !== cur ? 'fly' : how);
      t.at = pos[p];
    });
  }
  function replay(e, cls) { e.classList.remove('hop', 'fly'); void e.offsetWidth; e.classList.add(cls); }

  // ── サイコロ ──
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const face = v => '<div class="df f' + v + '">' + Array.from({ length: 9 }, (_, i) => '<i class="' + (PIPS[v].includes(i) ? 'on' + (v === 1 ? ' one' : '') : '') + '"></i>').join('') + '</div>';
  const TURN = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
  function dice(vals) {
    if (!fx) return;
    fx.querySelectorAll('.dice').forEach(e => e.remove());
    const box = el('div', 'dice');
    vals.forEach((v, k) => {
      const d = el('div', 'die', '<div class="tilt"><div class="cube">' + [1, 2, 3, 4, 5, 6].map(face).join('') + '</div></div><span class="dsh"></span>');
      box.appendChild(d);
      const c = d.querySelector('.cube'), t = TURN[v], end = 'rotateX(' + t[0] + 'deg) rotateY(' + t[1] + 'deg)';
      c.style.transform = end;
      if (c.animate) c.animate([{ transform: 'rotateX(' + (t[0] - 720) + 'deg) rotateY(' + (t[1] + 540 + k * 180) + 'deg)' }, { transform: end }], { duration: 760 * pace, easing: 'cubic-bezier(.2,.7,.3,1)' });
    });
    fx.appendChild(box);
    later(() => box.classList.add('done'), 800);
    later(() => box.remove(), 1500);
  }

  // ── カットイン ──
  /** o: { kind, title, sub, who:席, ms, big } */
  function cut(o) {
    if (!fx) return;
    fx.querySelectorAll('.cut').forEach(e => e.remove());
    const c = el('div', 'cut c-' + (o.kind || 'info') + (o.big ? ' big' : ''));
    c.style.setProperty('--ms', (o.ms || 1000) * pace + 'ms');
    if (o.who !== undefined && o.who >= 0) c.appendChild(el('div', 'cut-hero', hero(heroes[o.who], colors[o.who])));
    const t = el('div', 'cut-tx'), a = el('b'), b = el('span');
    a.textContent = o.title;
    t.appendChild(a);
    if (o.sub) { b.textContent = o.sub; t.appendChild(b); }
    c.appendChild(t);
    fx.appendChild(c);
    later(() => c.remove(), o.ms || 1000);
  }

  function shake() { if (wrap) { wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake'); } }

  /** マスから星がはじける */
  function burst(i, color) {
    if (!layer) return;
    const c = cell(i), b = el('div', 'burst');
    b.style.left = ((c[0] + .5) / cols * 100) + '%';
    b.style.top = ((c[1] + .5) / rows * 100) + '%';
    for (let k = 0; k < 8; k++) { const s = el('i'); s.style.setProperty('--a', k * 45 + 'deg'); s.style.background = color; b.appendChild(s); }
    layer.appendChild(b);
    later(() => b.remove(), 700);
  }

  const PAPER = ['#f2695c', '#ffd23f', '#6fc36a', '#5aa9e6', '#b48ae0', '#ff9f4a'];
  function confetti(box, n) {
    if (!box) return;
    const c = el('div', 'paper');
    for (let k = 0; k < n; k++) {
      const s = el('i');
      s.style.cssText = 'left:' + Math.random() * 100 + '%;background:' + PAPER[k % 6] + ';animation-delay:' + (Math.random() * 1.2).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.6).toFixed(2) + 's;width:' + (6 + Math.random() * 6).toFixed(0) + 'px';
      c.appendChild(s);
    }
    box.appendChild(c);
    global.setTimeout(() => c.remove(), 5000);
  }

  /** 表彰台。order: 席を順位の順に */
  function podium(box, order, names) {
    box.innerHTML = '';
    const p = el('div', 'podium');
    [1, 0, 2].forEach(k => {
      if (order[k] === undefined) return;
      const s = order[k], d = el('div', 'pd p' + (k + 1), (k === 0 ? CROWN : '') + '<div class="pd-h">' + hero(heroes[s], colors[s]) + '</div><div class="pd-b"><b>' + (k + 1) + '</b><span></span></div>');
      d.querySelector('span').textContent = names[s].replace('（あなた）', '');
      p.appendChild(d);
    });
    box.appendChild(p);
  }

  global.SugoShow = { NAMES, STAGES, ICON, CROWN, hero, build, tokens, dice, cut, shake, burst, confetti, podium, setPace, fxBox: () => fx };
})(window);
