// 1人用ゲームの効果音。
//
// 音のファイルは置かない。すべてその場で合成する。
//  ・読み込みが増えない（1人用ゲームは1ファイルで完結させている）
//  ・音の長さや高さをコードで決められるので、同じ手でも少し変えて単調にならない
// BOMB（bomb-game/src/lib/sounds.ts）と同じ作り方にそろえてある。
//
// 音は既定で鳴る。ただしブラウザの決まりで、画面を一度さわるまで
// AudioContext は動き出さない。最初のタップで resume() する。
// 消したい人のために切り替えを置き、localStorage に覚える。
(function (global) {
  var KEY = 'bodoge_sfx_v1'
  var ctx = null
  var master = null
  var muted = false
  try { muted = localStorage.getItem(KEY) === 'off' } catch (e) { /* 使えなくても鳴らす */ }

  /** 遅らせて作る。ページを開いただけで AudioContext を増やさない。 */
  function ac() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext
      if (!AC) return null
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = muted ? 0 : 1
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }

  /** 1音。from から to へ高さを動かせる。 */
  function tone(opt) {
    var c = ac(); if (!c || muted) return
    try {
      var t = c.currentTime + (opt.at || 0)
      var osc = c.createOscillator()
      var g = c.createGain()
      osc.connect(g); g.connect(master)
      osc.type = opt.type || 'sine'
      osc.frequency.setValueAtTime(opt.from, t)
      if (opt.to) osc.frequency.exponentialRampToValueAtTime(opt.to, t + opt.dur)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(opt.gain || 0.2, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + opt.dur)
      osc.start(t); osc.stop(t + opt.dur + 0.02)
    } catch (e) { /* 鳴らないだけ。ゲームは続ける */ }
  }

  /** ざらっとした短い音。札が擦れる音・置く音に使う。 */
  function noise(opt) {
    var c = ac(); if (!c || muted) return
    try {
      var t = c.currentTime + (opt.at || 0)
      var n = Math.max(1, Math.floor(c.sampleRate * opt.dur))
      var buf = c.createBuffer(1, n, c.sampleRate)
      var d = buf.getChannelData(0)
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * (opt.decay || 0.3)))
      var src = c.createBufferSource(); src.buffer = buf
      var bp = c.createBiquadFilter()
      bp.type = 'bandpass'; bp.frequency.value = opt.freq || 1800; bp.Q.value = opt.q || 0.8
      var g = c.createGain(); g.gain.value = opt.gain || 0.18
      src.connect(bp); bp.connect(g); g.connect(master)
      src.start(t)
    } catch (e) { /* 同上 */ }
  }

  // 同じ手でも毎回わずかに高さを変える。まったく同じ音が続くと耳につく。
  function vary(hz, cents) { return hz * Math.pow(2, ((Math.random() * 2 - 1) * (cents || 40)) / 1200) }

  var S = {
    /** 札を持ち上げる */
    pick: function () { tone({ from: vary(520), to: vary(680), dur: 0.07, type: 'triangle', gain: 0.1 }) },
    /** 札を置く */
    place: function () {
      noise({ dur: 0.07, freq: 1500, gain: 0.16, decay: 0.22 })
      tone({ from: vary(200), dur: 0.08, type: 'sine', gain: 0.1 })
    },
    /** 伏せ札がめくれる */
    flip: function () { noise({ dur: 0.1, freq: 2600, q: 1.2, gain: 0.13, decay: 0.3 }) },
    /** 組札へ送る */
    found: function () {
      tone({ from: vary(880), dur: 0.1, type: 'sine', gain: 0.16 })
      tone({ from: vary(1320), dur: 0.14, type: 'sine', gain: 0.12, at: 0.06 })
    },
    /** そこには置けない */
    bad: function () { tone({ from: 240, to: 150, dur: 0.16, type: 'sawtooth', gain: 0.1 }) },
    /** 1組そろった（スパイダー） */
    collect: function () {
      var n = [523, 659, 784, 1047]
      for (var i = 0; i < n.length; i++) tone({ from: n[i], dur: 0.26, type: 'sine', gain: 0.17, at: i * 0.07 })
    },
    /** おかわりシャッフル・のぞき見などのローカルルール */
    special: function () {
      noise({ dur: 0.34, freq: 1200, q: 0.5, gain: 0.14, decay: 0.5 })
      tone({ from: 400, to: 900, dur: 0.3, type: 'triangle', gain: 0.12 })
    },
    /** 配りはじめ・ゲーム開始。札を3枚つづけて繰る感じ。 */
    deal: function () {
      for (var i = 0; i < 3; i++) {
        noise({ dur: 0.06, freq: 1900, q: 1.0, gain: 0.12, decay: 0.25, at: i * 0.055 })
        tone({ from: vary(300 + i * 60), dur: 0.05, type: 'triangle', gain: 0.07, at: i * 0.055 })
      }
    },
    /** 1手もどす */
    undo: function () { tone({ from: vary(620), to: vary(380), dur: 0.14, type: 'triangle', gain: 0.11 }) },
    /** クリア */
    win: function () {
      var n = [523, 659, 784, 1047, 1319]
      for (var i = 0; i < n.length; i++) {
        tone({ from: n[i], dur: 0.5, type: 'sine', gain: 0.18, at: i * 0.11 })
        tone({ from: n[i] * 2, dur: 0.35, type: 'triangle', gain: 0.05, at: i * 0.11 })
      }
      tone({ from: 1047, dur: 1.1, type: 'sine', gain: 0.2, at: 0.62 })
      tone({ from: 1568, dur: 1.1, type: 'sine', gain: 0.12, at: 0.62 })
    },
    /** サイコロが転がって止まる（すごろく） */
    roll: function () {
      for (var i = 0; i < 7; i++) noise({ dur: 0.05, freq: 1300 + (i % 3) * 500, q: 1.4, gain: 0.17 - i * 0.014, decay: 0.2, at: i * i * 0.014 + i * 0.03 })
      tone({ from: 330, to: 700, dur: 0.12, type: 'triangle', gain: 0.12, at: 0.78 })
    },
    /** コマが1マス跳ねる。i が大きいほど高い */
    hop: function (i) { var f = 420 * Math.pow(2, Math.min(24, (i || 0) / 2) / 24); tone({ from: f, to: f * 1.5, dur: 0.09, type: 'triangle', gain: 0.12 }) },
    /** ぶつかってふっとばす */
    crash: function () {
      noise({ dur: 0.5, freq: 380, q: 0.4, gain: 0.34, decay: 0.3 })
      tone({ from: 190, to: 48, dur: 0.4, type: 'square', gain: 0.12 })
      tone({ from: 500, to: 1500, dur: 0.5, type: 'triangle', gain: 0.08, at: 0.12 })
    },
    /** はじまりの合図 */
    fanfare: function () {
      var n = [523, 523, 523, 698, 880], at = [0, 0.11, 0.22, 0.33, 0.55]
      for (var i = 0; i < n.length; i++) { tone({ from: n[i], dur: i === 4 ? 0.6 : 0.16, type: 'square', gain: 0.06, at: at[i] }); tone({ from: n[i] / 2, dur: 0.2, type: 'triangle', gain: 0.1, at: at[i] }) }
    },
    /** 勝利演出で札が跳ねる。高さを少しずつ上げて連打しても濁らないようにする。 */
    bounce: function (i) {
      var scale = [523, 587, 659, 784, 880]
      tone({ from: scale[i % scale.length] * (i > 12 ? 2 : 1), dur: 0.16, type: 'triangle', gain: 0.09 })
    },
  }

  global.bgSfx = {
    play: function (name) { if (S[name]) S[name].apply(null, [].slice.call(arguments, 1)) },
    muted: function () { return muted },
    toggle: function () {
      muted = !muted
      try { localStorage.setItem(KEY, muted ? 'off' : 'on') } catch (e) { /* 覚えられないだけ */ }
      if (master) master.gain.value = muted ? 0 : 1
      if (!muted) S.pick()        // 音を戻したことが分かるように一度鳴らす
      return muted
    },
    /** 最初のタップで AudioContext を起こす。鳴らしはしない。 */
    arm: function () { ac() },
    /** 録画用。鳴っている音をそのまま取り出す。ページの見た目には関わらない。 */
    tap: function () {
      var c = ac(); if (!c) return null
      var dest = c.createMediaStreamDestination()
      master.connect(dest)
      return dest.stream
    },
  }
})(window)
