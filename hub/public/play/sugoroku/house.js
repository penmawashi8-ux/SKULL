// すごろくの「みんなのルール」。遊ぶ人が「きっかけ → だれが → どうなる」を組み合わせて足す。
// 画面には触らない。ゲーム本体・ルールを作る画面・試験（hub/analysis/sugoroku/house-test.cjs）が同じものを使う。
//
// 決まり
//  ・番の人が動き終わり、ドッスンも済んだあとに、きっかけをまとめて調べて、上から順に起こす
//  ・ルールで動いた先のマスの指示やドッスンは起きない（ルールどうしが、いつまでも続かないように）
//  ・ルールの「もう1回」は、同じ番に3回まで
//  ・ルールがあるときは LIMIT 周で時間ぎれ。いちばん前の人の勝ち
(function (global) {
  'use strict';
  const MAX = 5, LIMIT = 30, AGAIN_MAX = 3, TEXT_MAX = 16;

  const WHEN = [
    ['r1', '1の目が出たら'], ['r2', '2の目が出たら'], ['r3', '3の目が出たら'],
    ['r4', '4の目が出たら'], ['r5', '5の目が出たら'], ['r6', '6の目が出たら'],
    ['even', '進む数が偶数なら'], ['odd', '進む数が奇数なら'], ['same', '前の人と同じ数なら'],
    ['pass', 'だれかを追いぬいたら'], ['meet', 'だれかと同じマスに着いたら'], ['five', '5の倍数のマスに着いたら'],
    ['blank', '何もないマスに着いたら'], ['top', '首位に立ったら'], ['last', 'ビリのままなら'],
  ];
  const WHO = [
    ['me', '自分'], ['next', '次の番の人'], ['top', '首位の人'], ['last', 'ビリの人'],
    ['rand', 'くじで1人'], ['others', 'ほかの全員'], ['all', '全員'],
  ];
  const WHAT = [
    ['fwd', 'すすむ'], ['back', 'もどる'], ['rest', '1回休み'], ['again', 'もう1回振る'],
    ['swap', '場所を入れかえる'], ['reset', 'ふりだしへ'], ['text', 'お題をする'],
  ];
  const label = (list, id) => (list.find(x => x[0] === id) || ['', ''])[1];

  /** この「だれが」に、この「どうなる」を組み合わせられるか */
  function fits(who, what) {
    if (what === 'again') return who === 'me';
    if (what === 'swap') return who === 'next' || who === 'top' || who === 'last' || who === 'rand';
    return true;
  }

  /** 保存したもの・相手から届いたものを確かめて写す。おかしいものは捨てる */
  function clean(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const r of list) {
      if (out.length >= MAX || !r || typeof r !== 'object') continue;
      if (!label(WHEN, r.w) || !label(WHO, r.t) || !label(WHAT, r.e) || !fits(r.t, r.e)) continue;
      const o = { w: r.w, t: r.t, e: r.e };
      if (o.e === 'fwd' || o.e === 'back') {
        if (!Number.isInteger(r.n) || r.n < 1 || r.n > 6) continue;
        o.n = r.n;
      }
      if (o.e === 'text') {
        const txt = typeof r.txt === 'string' ? Array.from(r.txt.trim()).slice(0, TEXT_MAX).join('') : '';
        if (!txt) continue;
        o.txt = txt;
      }
      if (!out.some(x => JSON.stringify(x) === JSON.stringify(o))) out.push(o);
    }
    return out;
  }

  /** 「どうなる」だけの文（だれが、のあとに続ける） */
  function sayWhat(r) {
    if (r.e === 'fwd') return r.n + 'マスすすむ';
    if (r.e === 'back') return r.n + 'マスもどる';
    if (r.e === 'text') return '「' + r.txt + '」';
    return label(WHAT, r.e);
  }
  const sayWhen = r => label(WHEN, r.w);
  function say(r) {
    const who = label(WHO, r.t);
    if (r.e === 'swap') return sayWhen(r) + '、自分と' + (r.t === 'rand' ? 'くじで決めた1人' : who) + 'が場所を入れかえる';
    if (r.e === 'again') return sayWhen(r) + '、もう1回振る';
    return sayWhen(r) + '、' + (r.t === 'rand' ? 'くじで決めた1人' : who) + (r.e === 'text' ? 'は' : 'が') + sayWhat(r);
  }

  const alive = s => s.pos.map((_, i) => i).filter(i => !s.out[i]);

  /**
   * きっかけが起きたか。
   * s: { pos, out, cur, goal } … 動き終わったあと
   * i: { dice:[出た目], total:進む数, prev:前の人の進む数, before:[動く前の全員の位置], landed:着いたマス, met:着いたとき人がいたか, ev:着いたマスの指示 }
   */
  function fires(r, s, i) {
    if (/^r\d$/.test(r.w)) return i.dice.includes(+r.w[1]);
    const me = s.cur, rest = alive(s).filter(p => p !== me);
    switch (r.w) {
      case 'even': return i.total % 2 === 0;
      case 'odd': return i.total % 2 === 1;
      case 'same': return i.prev === i.total;
      case 'pass': return rest.some(p => i.before[p] > i.before[me] && i.before[p] < i.landed);
      case 'meet': return i.met;
      case 'five': return i.landed > 0 && i.landed % 5 === 0;
      case 'blank': return i.landed > 0 && !i.ev;
      case 'top': return rest.length > 0 && rest.every(p => s.pos[me] > s.pos[p]) && !rest.every(p => i.before[me] > i.before[p]);
      case 'last': return rest.length > 0 && rest.every(p => s.pos[me] < s.pos[p]);
    }
    return false;
  }

  /** 番の人から数えた順（同じ位置のとき、だれを先にするか） */
  const round = s => alive(s).sort((a, b) => ((a - s.cur + s.pos.length) % s.pos.length) - ((b - s.cur + s.pos.length) % s.pos.length));

  function pick(r, s, rnd) {
    const o = round(s);
    const other = o.filter(p => p !== s.cur);
    const from = r.e === 'swap' ? other : o;
    switch (r.t) {
      case 'me': return [s.cur];
      case 'next': return other.slice(0, 1);
      case 'others': return other;
      case 'all': return o;
      // くじは必ず1回だけ乱数を使う（オンラインで、全員の乱数の順がずれないように）
      case 'rand': { const x = rnd(); return from.length ? [from[Math.floor(x * from.length)]] : []; }
      case 'top': case 'last': {
        if (!from.length) return [];
        const v = from.map(p => s.pos[p]), m = r.t === 'top' ? Math.max(...v) : Math.min(...v);
        const hit = from.filter(p => s.pos[p] === m);
        return r.e === 'swap' ? hit.slice(0, 1) : hit;
      }
    }
    return [];
  }

  /** ルールを1つ起こす。s.pos と s.rests を書きかえる。返り値: { who:[対象], again, txt, moved } */
  function apply(r, s, rnd) {
    const who = pick(r, s, rnd), res = { who, again: false, txt: '', moved: false };
    const go = (p, q) => { q = Math.max(0, Math.min(s.goal, q)); if (q !== s.pos[p]) { s.pos[p] = q; res.moved = true; } };
    switch (r.e) {
      case 'fwd': who.forEach(p => go(p, s.pos[p] + r.n)); break;
      case 'back': who.forEach(p => go(p, s.pos[p] - r.n)); break;
      case 'reset': who.forEach(p => go(p, 0)); break;
      case 'rest': who.forEach(p => { s.rests[p] = 1; }); break;
      case 'again': res.again = true; break;
      case 'text': res.txt = r.txt; break;
      case 'swap': if (who.length) { const a = s.pos[s.cur], b = s.pos[who[0]]; go(s.cur, b); go(who[0], a); } break;
    }
    return res;
  }

  /** ゴールに着いた人。番の人から数えて、先の人を勝ちにする。いなければ -1 */
  function goalOf(s) { const w = round(s).find(p => s.pos[p] >= s.goal); return w === undefined ? -1 : w; }
  /** 時間ぎれのときの勝ち。いちばん前の人。同じなら、あとから番が来る人 */
  function leaderOf(s, first) {
    const n = s.pos.length;
    return alive(s).sort((a, b) => s.pos[b] - s.pos[a] || ((b - first + n) % n) - ((a - first + n) % n))[0];
  }

  /**
   * ためしに遊ばせる。画面の進み方（index.html の resolveSquare・afterLand）と同じ決まり。
   * o: { n:人数, events:[マスの指示], rules:{dice,exact,dossun,back}, house, games, rnd }
   * 返り値: { rounds:平均の周, late:時間ぎれの割合, wins:[席ごとの勝ち], fired:1試合にルールが起きた回数 }
   */
  function simulate(o) {
    const goal = o.events.length - 1, d6 = () => 1 + Math.floor(o.rnd() * 6), n = o.n;
    let sum = 0, late = 0, fired = 0;
    const wins = new Array(n).fill(0);
    const to = (p, d) => { const t = p + d; return t <= goal ? t : o.rules.exact ? 2 * goal - t : goal; };
    for (let g = 0; g < o.games; g++) {
      const s = { pos: new Array(n).fill(0), rests: new Array(n).fill(0), out: new Array(n).fill(false), cur: 0, goal };
      let turn = 1, prev = 0, run = 0, win = -1;
      for (let guard = 0; guard < 20000; guard++) {
        const me = s.cur, before = s.pos.slice();
        const a = d6(), b = o.rules.dice === 'one' ? 0 : d6();
        const total = o.rules.dice === 'sum' ? a + b : o.rules.dice === 'pick' ? Math.max(a, b) : a;
        const dice = o.rules.dice === 'sum' ? [a, b] : [total];
        let p = to(s.pos[me], total), extra = false;
        for (let c = 0; c < 4 && p < goal; c++) {
          const ev = o.events[p];
          if (!ev) break;
          if (ev.type === 'fwd') p = Math.min(goal, p + ev.n);
          else if (ev.type === 'back') p = Math.max(0, p - ev.n);
          else { if (ev.type === 'rest') s.rests[me] = 1; if (ev.type === 'again') extra = true; if (ev.type === 'reset') p = 0; break; }
        }
        s.pos[me] = p;
        if (p >= goal) { win = me; break; }
        const met = p > 0 && s.pos.some((q, i) => i !== me && q === p);
        if (o.rules.dossun && met) s.pos.forEach((q, i) => { if (i !== me && q === p) s.pos[i] = Math.max(0, q - o.rules.back); });
        const info = { dice, total, prev, before, landed: p, met, ev: o.events[p] };
        for (const r of o.house.filter(r => fires(r, s, info))) {
          fired++;
          if (apply(r, s, o.rnd).again && run < AGAIN_MAX) { extra = true; run++; }
          if ((win = goalOf(s)) >= 0) break;
        }
        if (win >= 0) break;
        prev = total;
        if (extra) continue;
        run = 0;
        do { s.cur = (s.cur + 1) % n; if (s.cur === 0) turn++; } while (s.rests[s.cur] > 0 && s.rests[s.cur]-- > 0);
        if (turn > LIMIT && o.house.length) { win = leaderOf(s, 0); late++; break; }
      }
      if (win >= 0) wins[win]++;
      sum += Math.min(turn, LIMIT);
    }
    return { rounds: sum / o.games, late: late / o.games, wins, fired: fired / o.games };
  }

  /** すぐ足せる例 */
  const SAMPLES = [
    { w: 'r6', t: 'me', e: 'again' },
    { w: 'last', t: 'me', e: 'fwd', n: 3 },
    { w: 'same', t: 'top', e: 'swap' },
    { w: 'five', t: 'rand', e: 'back', n: 2 },
    { w: 'top', t: 'others', e: 'fwd', n: 1 },
    { w: 'pass', t: 'me', e: 'text', txt: '決めゼリフを言う' },
    { w: 'r1', t: 'me', e: 'text', txt: '好きな食べ物を言う' },
  ];

  global.SugoHouse = { MAX, LIMIT, AGAIN_MAX, TEXT_MAX, WHEN, WHO, WHAT, SAMPLES, fits, clean, say, sayWhen, sayWhat, fires, apply, goalOf, leaderOf, simulate };
})(typeof window !== 'undefined' ? window : globalThis);
