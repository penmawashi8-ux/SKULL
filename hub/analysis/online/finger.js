// ページに差しこむ「指」。押せそうな所を1つ選んで座標を返す。live-robot.cjs から使う
(() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const cls = (e) => String((e.className && e.className.baseVal) ?? e.className ?? '');
  const NG = /sfx|quit|menu|rules|yaku-btn|undo|resign|look|retry|copy|share|home|hint|stop-btn|new-btn|newgame|check-toggle|strict/;
  window.__vis = (id) => vis(document.getElementById(id));
  window.__pick = () => {
    let L = [...document.querySelectorAll('button,[role=button],rect,circle,polygon,path,g,td,div,span,svg,[data-c],[data-i],[data-p]')].filter((e) => !e.disabled && (e.tagName === 'BUTTON' || e.dataset.c !== undefined || getComputedStyle(e).cursor === 'pointer') && getComputedStyle(e).pointerEvents !== 'none' && vis(e) && !NG.test(e.id) && !/rules|icon-btn|bgr-|pz-share|share/.test(cls(e)) && !e.closest('#menu,.bgr-sheet,a'));
    L = L.filter((e) => !(e.parentElement && e.closest('button') && e.tagName !== 'BUTTON'));
    const ov = [...document.querySelectorAll('.overlay,[id$=-ov],[id$=-box]')].filter((e) => vis(e) && getComputedStyle(e).position === 'fixed');
    if (ov.length) { const q = L.filter((e) => ov.some((o) => o.contains(e))); if (q.length) L = q; }
    const R = (a) => a[Math.floor(Math.random() * a.length)];
    const m = [...document.querySelectorAll('.dot,.ring,.can,.legal,.hintmark,.movable,.playable')].filter((e) => vis(e));
    if (m.length && Math.random() < .7) { const r = R(m).getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const h = document.elementFromPoint(x, y); if (h && h.closest('#game')) return { x, y }; }
    for (let t = 0; t < 8 && L.length; t++) {
      const e = R(L); let r = e.getBoundingClientRect(); let y = r.y + r.height / 2;
      if (y < 2 || y > innerHeight - 2) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); y = r.y + r.height / 2; }
      const x = r.x + r.width / 2, h = document.elementFromPoint(x, y); if (h && (e === h || e.contains(h) || h.contains(e))) return { x, y };
    }
    return null;
  };
  window.__sig = () => { const g = document.getElementById('game'); return g ? g.innerHTML.replace(/style="[^"]*"/g, '').length + '|' + g.innerText.replace(/\s+/g, ' ') : ''; };
  window.__end = () => { const o = [...document.querySelectorAll('.overlay,[id$=-ov],[id$=-box],#result,#over')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' / '); return (vis(document.getElementById('retry-btn')) || vis(document.getElementById('menu-btn'))) ? (o || document.getElementById('game').innerText.replace(/\s+/g, ' ')).slice(0, 150) : ''; };
  // 通信のセッションを外から触れるようにする（いじわるの試験用）
  let B; Object.defineProperty(window, 'BGP2P', { configurable: true, get: () => B, set(v) { const w = {}; for (const k of Object.keys(v)) w[k] = (/^(host|join|quick)/.test(k)) ? (...a) => (window.__net = v[k](...a)) : v[k]; B = w; } });
})();
