// ボドゲ広場 オンライン対戦用 P2P ヘルパー（PeerJS / WebRTC）
// シグナリングには PeerJS Cloud（無料公開サーバー・キー不要）、
// NAT越えには Google の公開 STUN サーバーを使用する。
// サーバー運用・アカウント登録・APIキー設定は一切不要。
//
// 対戦方法:
//   - host / join : 数字4ケタの部屋コードで友達と対戦
//   - quickMatch  : 野良マッチ。あいことば無しなら誰とでも、
//                   あいことば有りなら同じ言葉を入れた人とだけマッチ
//
// テスト・セルフホスト用に URL パラメータでシグナリングサーバーを切替可能:
//   ?peerhost=127.0.0.1&peerport=9000&peerpath=/&peersecure=0
window.BGP2P = (() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  const QUICK_SLOTS = 10;        // 野良マッチの同時部屋数
  // 参加試行のタイムアウト。シグナリングサーバーが「相手不在」を返すまで
  // 約5秒かかる（EXPIRE）ため、それより長くしないと永久にスロットを巡回してしまう。
  const JOIN_TIMEOUT = 6500;

  function peerOptions() {
    const opts = {
      debug: 0,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      },
    };
    const host = params.get('peerhost');
    if (host) {
      opts.host = host;
      opts.port = parseInt(params.get('peerport') || '9000', 10);
      opts.path = params.get('peerpath') || '/';
      opts.secure = params.get('peersecure') === '1';
    }
    return opts;
  }

  // 数字4ケタの部屋コード
  function makeCode() {
    return String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  }

  // あいことば → 決定的な短いハッシュ（同じ言葉なら全員同じ値になる）
  function phraseHash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  const roomId = (game, code) => `bgcat-${game}-r-${code}`;
  const slotId = (game, ns, slot) => `bgcat-${game}-${ns}-${slot}`;

  function makeSession(isHost) {
    return {
      peer: null, code: null, isHost, conn: null, closed: false,
      send(obj) { if (this.conn && this.conn.open) this.conn.send(obj); },
      close() {
        this.closed = true;
        try { this.peer && this.peer.destroy(); } catch { /* noop */ }
        this.peer = null;
        this.conn = null;
      },
    };
  }

  // ── 相手がまだいるかの見張り ──
  // 電波が切れた・画面が落ちたときは、相手から「抜けた」の知らせが来ない。
  // 片方だけ待ち続けることがあるので、おたがいに短い合図を送り、
  // しばらく何も届かなければ切れたことにする。
  const BEAT_MS = 4000;          // 合図の間隔
  const SILENT_MS = 30000;       // これだけ何も届かなければ切れたとみなす
  function watch(conn) {
    let heard = Date.now(), tick = Date.now();
    conn.on('data', () => { heard = Date.now(); });
    const id = setInterval(() => {
      if (!conn.open) return;
      const now = Date.now();
      // 自分の画面が眠っていた間は数えない（ほかのアプリを見て戻ったときなど）
      if (now - tick > BEAT_MS * 3) heard = now;
      tick = now;
      try { conn.send({ __p2p: 'beat' }); } catch { /* noop */ }
      if (now - heard > SILENT_MS) { clearInterval(id); try { conn.close(); } catch { /* noop */ } }
    }, BEAT_MS);
    conn.on('close', () => clearInterval(id));
  }
  // ── 最初の1通を落とさない ──
  // つながった直後は、待っていた側のほうが先に使える状態になる。そこですぐに送ると、
  // つないだ側の準備が終わる前に着いて、まれに消える（試験では50回に1回ほど）。
  // だから、つないだ側が「準備できた」と送り、待っていた側はそれを聞いてから始める。
  const sayReady = conn => conn.on('open', () => { try { conn.send({ __p2p: 'hi' }); } catch { /* noop */ } });
  function whenReady(conn, go) {
    let done = false;
    const start = () => { if (done || !conn.open) return; done = true; go(); };
    conn.on('data', d => { if (d && d.__p2p === 'hi') start(); });
    conn.on('open', () => setTimeout(start, 2000));   // 合図が届かなくても始める
  }
  // つながりかけのまま固まった相手が、席をふさぎ続けないようにする
  const OPEN_MS = 20000;
  function dropIfStuck(conn, drop) { setTimeout(() => { if (!conn.open) { try { conn.close(); } catch { /* noop */ } drop(); } }, OPEN_MS); }

  // 満員の部屋に来た人へ、そう伝えてから切る。だまって切ると、来た人の画面は
  // 「つないでいます…」のまま変わらない。（野良マッチは次の部屋を自分で探すので使わない）
  function refuse(conn) {
    whenReady(conn, () => {
      try { conn.send({ __p2p: 'full' }); } catch { /* noop */ }
      setTimeout(() => { try { conn.close(); } catch { /* noop */ } }, 1500);
    });
    dropIfStuck(conn, () => {});
  }
  /** 部屋に入れなかったとき、わけを書いて終わりにする */
  function giveUpJoin(session, text) {
    if (session.closed) return;
    session.close();
    const el = document.getElementById('online-status');
    if (el) { el.textContent = text; el.classList.remove('hidden'); }
  }

  // 開始の合図や「抜けた」の知らせは、部屋を作った側だけが出すもの。
  // 入った側から届いたら捨てる（勝手に盤を最初に戻されないように）。
  const HOST_ONLY = ['init', 'cfg', 'deal', 'next', 'left'];
  const fine = (d, fromGuest) => !!d && typeof d === 'object' && !Array.isArray(d) && !d.__p2p
    && !(fromGuest && HOST_ONLY.includes(d.t));

  function bindConn(session, conn, h) {
    session.conn = conn;
    watch(conn);
    let gone = false;
    const close = () => { if (gone) return; gone = true; if (session.conn === conn) session.conn = null; if (!session.closed && h.onClose) h.onClose(); };
    const go = () => h.onConnect && h.onConnect();
    if (session.isHost) whenReady(conn, go); else { sayReady(conn); conn.on('open', go); }
    conn.on('data', d => {
      if (!session.isHost && d && d.__p2p === 'full') { giveUpJoin(session, 'この部屋は、もう満員か、始まっています。別の部屋コードで入り直してください。'); return; }
      if (fine(d, session.isHost)) h.onData && h.onData(d);
    });
    conn.on('close', close);
    conn.on('error', e => h.onError && h.onError(e));
    dropIfStuck(conn, () => {
      if (session.isHost) { if (session.conn === conn) session.conn = null; return; }
      giveUpJoin(session, 'つながりませんでした。Wi-Fiを切る・入れるなど、回線を変えてから、もう一度ためしてください。');
    });
  }

  // ── 終わりの画面 ──
  /** 相手とまだつながっているか */
  const alive = net => !!net && (net.activeGuests ? net.activeGuests().length > 0 : !!(net.conn && net.conn.open));
  /**
   * 「もう一度あそぶ」を出してよい人にだけ出し、出さない人にはわけを書く。
   * 部屋を作った人が押すと、そのまま次の対局が始まる。
   */
  function result(net, online) {
    const b = document.getElementById('retry-btn'), t = document.getElementById('result-detail');
    if (!b || !t) return;
    let n = document.getElementById('again-note');
    if (!n) { n = document.createElement('p'); n.id = 'again-note'; n.className = t.className; t.after(n); }
    const ok = alive(net);
    b.classList.toggle('hidden', !!online && !(ok && net.isHost));
    n.textContent = !online ? '' : !ok ? '相手はもういません。続けるときは、メニューから入り直してください。'
      : net.isHost ? '' : '部屋を作った人が「もう一度」を押すと、続けて対戦できます。';
    n.classList.toggle('hidden', !n.textContent);
  }

  // ── 部屋を作って相手を待つ（コード衝突時は自動で作り直し） ──
  // h: { onReady(code), onMatched(isHost), onConnect, onData, onClose, onError }
  function host(game, h) {
    const session = makeSession(true);
    let attempts = 0;
    function tryHost() {
      if (session.closed) return;
      const code = (params.get('forcecode') || makeCode());
      const peer = new Peer(roomId(game, code), peerOptions());
      session.peer = peer;
      session.code = code;
      peer.on('open', () => {
        h.onMatched && h.onMatched(true);
        h.onReady && h.onReady(code);
      });
      peer.on('connection', conn => {
        if (session.conn) { refuse(conn); return; }
        bindConn(session, conn, h);
      });
      peer.on('disconnected', () => { if (!session.closed) try { peer.reconnect(); } catch { /* noop */ } });
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && attempts++ < 5 && !params.get('forcecode')) {
          try { peer.destroy(); } catch { /* noop */ }
          tryHost(); // コード衝突: 別の番号で作り直し
          return;
        }
        h.onError && h.onError(e);
      });
    }
    tryHost();
    return session;
  }

  // ── 複数人部屋（ホスト + 最大 maxGuests 人）──
  // ホストが全ゲストと1対1で接続し、メッセージを中継するスター型。
  // h: { onReady(code), onGuestJoin(gi, count), onGuestLeave(gi, count),
  //      onGuestData(gi, d), onError(e) }
  /**
   * 複数のゲストを受けるホストの口を session に生やす。
   * 部屋コードでも野良マッチでも作りは同じなので1か所にまとめる。
   */
  function makeHostSide(session, maxGuests, h, tell) {
    session.guests = [];   // DataConnection（切断は null）
    session.locked = false; // ゲーム開始後は入室拒否
    session.activeGuests = () =>
      session.guests.map((c, i) => (c && c.open ? i : -1)).filter(i => i >= 0);
    session.broadcast = obj => {
      for (const c of session.guests) if (c && c.open) c.send(obj);
    };
    session.sendToGuest = (gi, obj) => {
      const c = session.guests[gi];
      if (c && c.open) c.send(obj);
    };
    session.lock = () => { session.locked = true; };
    return conn => {
      // つながりかけの人も席に数える（同時に来たとき、定員を超えないように）
      if (session.locked || session.guests.filter(Boolean).length >= maxGuests) {
        if (tell) refuse(conn); else try { conn.close(); } catch { /* 満室 */ }
        return;
      }
      const gi = session.guests.length;
      session.guests.push(conn);
      watch(conn);
      dropIfStuck(conn, () => { if (session.guests[gi] === conn) session.guests[gi] = null; });
      whenReady(conn, () => {
        try { conn.send({ __p2p: 'hello' }); } catch { /* noop */ }
        h.onGuestJoin && h.onGuestJoin(gi, session.activeGuests().length);
      });
      conn.on('data', d => { if (fine(d, true)) h.onGuestData && h.onGuestData(gi, d); });
      conn.on('close', () => {
        if (!session.guests[gi]) return;
        session.guests[gi] = null;
        if (session.closed) return;
        h.onGuestLeave && h.onGuestLeave(gi, session.activeGuests().length);
      });
      conn.on('error', () => { /* close 側で処理 */ });
    };
  }

  function hostMulti(game, maxGuests, h) {
    const session = makeSession(true);
    const accept = makeHostSide(session, maxGuests, h, true);

    let attempts = 0;
    function tryHost() {
      if (session.closed) return;
      const code = (params.get('forcecode') || makeCode());
      const peer = new Peer(roomId(game, code), peerOptions());
      session.peer = peer;
      session.code = code;
      peer.on('open', () => h.onReady && h.onReady(code));
      peer.on('connection', accept);
      peer.on('disconnected', () => { if (!session.closed) try { peer.reconnect(); } catch { /* noop */ } });
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && attempts++ < 5 && !params.get('forcecode')) {
          try { peer.destroy(); } catch { /* noop */ }
          tryHost();
          return;
        }
        h.onError && h.onError(e);
      });
    }
    tryHost();
    return session;
  }

  // ── 部屋コードで参加する ──
  function join(game, code, h) {
    const session = makeSession(false);
    session.code = code;
    const peer = new Peer(peerOptions());
    session.peer = peer;
    peer.on('open', () => {
      h.onMatched && h.onMatched(false);
      const conn = peer.connect(roomId(game, code), { reliable: true });
      bindConn(session, conn, h);
    });
    peer.on('disconnected', () => { if (!session.closed) try { peer.reconnect(); } catch { /* noop */ } });
    peer.on('error', e => h.onError && h.onError(e));
    return session;
  }

  // ── 「ここで待っています」の合図 ──
  // 野良マッチで待っている間だけ、bgcat-w-0〜5 の空いている名前でも出ておく。
  // トップページの「待っている人をさがす」（lookAround）が、対戦と同じ方法でつないでくるので、
  // まだ待っていればゲーム名だけ答えて切る。中継サーバーは独自の合図を受け付けないので、
  // かならず PeerJS のふつうの接続を使うこと。
  const BOARD = 6;
  function beacon(game, session, waiting) {
    const live = () => !session.closed && waiting();
    let peer = null, watch = 0, tries = 0;
    const drop = () => { if (peer) { const p = peer; peer = null; try { p.destroy(); } catch { /* noop */ } } };
    function open(slot) {
      if (slot >= BOARD || !live()) return;
      const p = peer = new Peer('bgcat-w-' + slot, peerOptions());
      p.on('connection', c => whenReady(c, () => { if (live()) c.send({ here: game }); setTimeout(() => { try { c.close(); } catch { /* noop */ } }, 3000); }));
      p.on('error', e => {
        if (p !== peer) return;
        if (e.type === 'unavailable-id') { drop(); setTimeout(() => open(slot + 1), 400); }   // 先に使っている人がいる
        else if (e.type === 'network' && tries++ < 5) { drop(); setTimeout(() => open(slot), 15000); }
      });
      p.on('disconnected', () => { if (p === peer && live() && tries++ < 5) setTimeout(() => { if (p === peer && !p.destroyed) try { p.reconnect(); } catch { /* noop */ } }, 3000); });
    }
    open(0);
    watch = setInterval(() => { if (!live()) { clearInterval(watch); drop(); } }, 1000);
  }

  // 待っている人がいるゲームをさがす。見つかるたびに h.onFound(game)、終わったら h.onDone()
  function lookAround(h) {
    const peer = new Peer(peerOptions()), left = new Set(); let over = false, ready = false;
    const end = ok => { if (over) return; over = true; clearTimeout(limit); try { peer.destroy(); } catch { /* noop */ } (ok ? h.onDone : h.onError)(); };
    const limit = setTimeout(() => end(ready), 10000);
    const answered = i => { left.delete(i); if (!left.size) end(true); };
    for (let i = 0; i < BOARD; i++) left.add(i);
    peer.on('open', () => {
      if (ready) return; ready = true;
      for (let i = 0; i < BOARD; i++) setTimeout(() => {
        if (over) return;
        const c = peer.connect('bgcat-w-' + i, { reliable: true });
        sayReady(c);
        c.on('data', d => { if (!over && d && typeof d.here === 'string') { h.onFound(d.here); try { c.close(); } catch { /* noop */ } answered(i); } });
        c.on('close', () => answered(i));
      }, i * 200);
    });
    peer.on('error', e => {
      const m = e.type === 'peer-unavailable' && /bgcat-w-(\d+)/.exec(e.message || '');
      if (m) answered(+m[1]); else if (!ready) end(false);
    });
    return { close: () => { over = true; clearTimeout(limit); try { peer.destroy(); } catch { /* noop */ } } };
  }

  // ── 野良マッチ ──
  // スロット0から順に「待っている人がいれば参加、いなければ自分が待つ」。
  // あいことば有りなら専用の名前空間になり、同じ言葉の人としかマッチしない。
  // h: { onSearch(text), onMatched(isHost), onConnect, onData, onClose, onError }
  function quickMatch(game, passphrase, h) {
    const ns = passphrase ? 'w' + phraseHash(passphrase.trim()) : 'pub';
    const session = makeSession(false);

    function cleanupPeer() {
      try { session.peer && session.peer.destroy(); } catch { /* noop */ }
      session.peer = null;
    }

    // slot に参加を試みる。誰もいなければホストとして待つ。
    function tryJoin(slot) {
      if (session.closed) return;
      if (slot >= QUICK_SLOTS) {
        // 全スロットが対戦中: 少し待って最初から探し直す
        h.onSearch && h.onSearch('対戦相手を探しています…（混み合っています）');
        setTimeout(() => tryJoin(0), 3000);
        return;
      }
      h.onSearch && h.onSearch('対戦相手を探しています…');
      const peer = new Peer(peerOptions());
      session.peer = peer;
      let settled = false;

      const giveUp = setTimeout(() => {
        if (settled || session.closed) return;
        settled = true;
        cleanupPeer();
        tryJoin(slot + 1); // 応答なし: 次のスロットへ
      }, JOIN_TIMEOUT);

      peer.on('open', () => {
        if (session.closed) return;
        const conn = peer.connect(slotId(game, ns, slot), { reliable: true });
        sayReady(conn);
        let gotData = false;
        conn.on('data', d => {
          if (session.closed) return;
          if (!gotData) {
            // 最初のデータ受信＝マッチ成立（ホストの init）
            gotData = true;
            settled = true;
            clearTimeout(giveUp);
            session.conn = conn;
            session.isHost = false;
            watch(conn);
            h.onMatched && h.onMatched(false);
            h.onConnect && h.onConnect();
            conn.on('close', () => { session.conn = null; if (!session.closed && h.onClose) h.onClose(); });
          }
          if (fine(d)) h.onData && h.onData(d);
        });
        conn.on('close', () => {
          if (gotData) return; // 対戦成立後の切断は上のハンドラが対応
          if (settled || session.closed) return;
          settled = true;
          clearTimeout(giveUp);
          cleanupPeer();
          tryJoin(slot + 1); // 対戦中の部屋だった: 次へ
        });
        conn.on('error', () => { /* close 側で処理 */ });
      });
      peer.on('error', e => {
        if (settled || session.closed) return;
        if (e.type === 'peer-unavailable') {
          // 誰も待っていない: 自分がこのスロットで待つ
          settled = true;
          clearTimeout(giveUp);
          cleanupPeer();
          becomeHost(slot);
        }
      });
    }

    function becomeHost(slot) {
      if (session.closed) return;
      const peer = new Peer(slotId(game, ns, slot), peerOptions());
      session.peer = peer;
      let told = false;
      peer.on('open', () => {
        if (!passphrase && !told) { told = true; beacon(game, session, () => session.peer === peer && !session.conn); }
        h.onSearch && h.onSearch(passphrase
          ? 'あいことば「' + esc(passphrase) + '」で相手を待っています…'
          : '対戦相手を待っています…（このままお待ちください）');
      });
      peer.on('connection', conn => {
        if (session.conn) { try { conn.close(); } catch { /* 満室 */ } return; }
        session.isHost = true;
        h.onMatched && h.onMatched(true);
        bindConn(session, conn, h);
      });
      peer.on('disconnected', () => { if (!session.closed) try { peer.reconnect(); } catch { /* noop */ } });
      peer.on('error', e => {
        if (session.closed) return;
        if (e.type === 'unavailable-id') {
          // 直前に誰かが同じスロットで待ち始めた: そこに参加し直す
          cleanupPeer();
          tryJoin(slot);
          return;
        }
        h.onError && h.onError(e);
      });
    }

    tryJoin(0);
    return session;
  }

  // ── 野良マッチ（3人以上）──
  // 仕組みは2人用と同じでスロットを順に当たるが、ホストになったあとも
  // 口を開けたままにして、最大 maxGuests 人まで受ける。
  // 揃ったかどうかの判断はゲーム側に任せる（人数が集まったら start() を呼ぶ）。
  //
  // h: { onSearch(text), onHosting(), onGuestJoin(gi, count), onGuestLeave(gi, count),
  //      onGuestData(gi, d), onMatched(isHost), onConnect, onData, onClose, onError }
  function quickMatchMulti(game, passphrase, maxGuests, h) {
    const ns = passphrase ? 'w' + phraseHash(passphrase.trim()) : 'pub';
    const session = makeSession(false);

    function cleanupPeer() {
      try { session.peer && session.peer.destroy(); } catch { /* noop */ }
      session.peer = null;
    }

    function tryJoin(slot) {
      if (session.closed) return;
      if (slot >= QUICK_SLOTS) {
        h.onSearch && h.onSearch('対戦相手を探しています…（混み合っています）');
        setTimeout(() => tryJoin(0), 3000);
        return;
      }
      h.onSearch && h.onSearch('対戦相手を探しています…');
      const peer = new Peer(peerOptions());
      session.peer = peer;
      let settled = false;

      const giveUp = setTimeout(() => {
        if (settled || session.closed) return;
        settled = true;
        cleanupPeer();
        tryJoin(slot + 1);
      }, JOIN_TIMEOUT);

      peer.on('open', () => {
        if (session.closed) return;
        const conn = peer.connect(slotId(game, ns, slot), { reliable: true });
        sayReady(conn);
        let gotData = false;
        conn.on('data', d => {
          if (session.closed) return;
          if (!gotData) {
            // 最初のデータ受信＝入室できた（ホストの「待っています」か init）
            gotData = true;
            settled = true;
            clearTimeout(giveUp);
            session.conn = conn;
            session.isHost = false;
            watch(conn);
            h.onMatched && h.onMatched(false);
            h.onConnect && h.onConnect();
            conn.on('close', () => { session.conn = null; if (!session.closed && h.onClose) h.onClose(); });
          }
          if (fine(d)) h.onData && h.onData(d);
        });
        conn.on('close', () => {
          if (gotData) return;
          if (settled || session.closed) return;
          settled = true;
          clearTimeout(giveUp);
          cleanupPeer();
          tryJoin(slot + 1); // 対戦中か満室だった: 次へ
        });
        conn.on('error', () => { /* close 側で処理 */ });
      });
      peer.on('error', e => {
        if (settled || session.closed) return;
        if (e.type === 'peer-unavailable') {
          settled = true;
          clearTimeout(giveUp);
          cleanupPeer();
          becomeHost(slot);
        }
      });
    }

    function becomeHost(slot) {
      if (session.closed) return;
      session.isHost = true;
      const accept = makeHostSide(session, maxGuests, h);
      const peer = new Peer(slotId(game, ns, slot), peerOptions());
      session.peer = peer;
      let told = false;
      peer.on('open', () => {
        if (!passphrase && !told) { told = true; beacon(game, session, () => session.peer === peer && !session.locked && session.guests.filter(Boolean).length < maxGuests); }
        h.onMatched && h.onMatched(true);
        h.onHosting && h.onHosting();
      });
      peer.on('connection', accept);
      peer.on('disconnected', () => { if (!session.closed) try { peer.reconnect(); } catch { /* noop */ } });
      peer.on('error', e => {
        if (session.closed) return;
        if (e.type === 'unavailable-id') {
          // 直前に誰かが同じスロットで待ち始めた: そこに参加し直す
          session.isHost = false;
          cleanupPeer();
          tryJoin(slot);
          return;
        }
        h.onError && h.onError(e);
      });
    }

    tryJoin(0);
    return session;
  }

  // トップページの「待っている人がいるゲーム」から来たときは、そのまま野良マッチを始める
  if (location.hash === '#quick') window.addEventListener('load', () => setTimeout(() => {
    history.replaceState(null, '', location.pathname + location.search);
    const on = document.getElementById('start-online-btn'), b = document.getElementById('quick-btn');
    if (on) on.click();
    if (b) setTimeout(() => b.click(), 60);
  }, 300));

  // 入力された文字を画面に出すとき、記号をただの文字として扱う
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  // エラー種別を日本語メッセージに変換
  function errorText(e) {
    switch (e && e.type) {
      case 'peer-unavailable': return 'その部屋コードの部屋が見つかりません。コードを確認してください。';
      case 'unavailable-id': return '部屋コードが重複しました。もう一度部屋を作ってください。';
      case 'network': return '通信サーバーに接続できません。ネットワーク環境を確認してください。';
      case 'browser-incompatible': return 'このブラウザはオンライン対戦（WebRTC）に対応していません。';
      default: return '通信エラーが発生しました。ネットワーク環境によっては接続できない場合があります。';
    }
  }

  return { host, hostMulti, join, quickMatch, quickMatchMulti, lookAround, errorText, alive, result };
})();
