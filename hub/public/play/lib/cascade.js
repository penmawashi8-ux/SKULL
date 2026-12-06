// クリアしたときの演出。組札から札があふれ出して、画面の下で跳ねながら散っていく。
//
// 消さずに描き重ねるので、跳ねた跡がそのまま線になって残る。
// 札を1枚ずつDOMで動かすと数十個の要素を毎フレーム動かすことになるため、
// canvas 1枚にまとめて描く。古い端末でもコマが落ちにくい。
//
// 途中で画面をさわったら止めて結果へ進む。演出を見たくない人を待たせない。
(function (global) {
  var raf = null, canvas = null, onEnd = null

  function stop(skipped) {
    if (raf) cancelAnimationFrame(raf), raf = null
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas)
    canvas = null
    var f = onEnd; onEnd = null
    if (f) f(!!skipped)
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath()
    g.moveTo(x + r, y)
    g.arcTo(x + w, y, x + w, y + h, r)
    g.arcTo(x + w, y + h, x, y + h, r)
    g.arcTo(x, y + h, x, y, r)
    g.arcTo(x, y, x + w, y, r)
    g.closePath()
  }

  /**
   * @param {object} o
   *   o.sources  [{x, y, w, h, cards:[{r:'K', s:'♠', red:false}]}] 画面座標。下の札から順に飛ぶ
   *   o.onBounce 札が床で跳ねるたびに呼ぶ（音用）。引数は通算の跳ね回数
   *   o.onDone   終わったら呼ぶ。引数は「途中でさわって飛ばしたか」
   */
  function run(o) {
    stop(false)
    var dpr = Math.min(global.devicePixelRatio || 1, 2)
    var W = global.innerWidth, H = global.innerHeight
    canvas = document.createElement('canvas')
    canvas.width = W * dpr; canvas.height = H * dpr
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:60;touch-action:none'
    document.body.appendChild(canvas)
    var g = canvas.getContext('2d')
    g.scale(dpr, dpr)

    onEnd = o.onDone || null
    var skip = function () { stop(true) }
    canvas.addEventListener('pointerdown', skip, { once: true })

    // 飛ばす順に札を並べる。組札をまたいで順ぐりに出すと、1つの山だけ先に空にならない。
    var queue = [], maxLen = 0, i, j
    for (i = 0; i < o.sources.length; i++) maxLen = Math.max(maxLen, o.sources[i].cards.length)
    for (j = 0; j < maxLen; j++) {
      for (i = 0; i < o.sources.length; i++) {
        var src = o.sources[i]
        var c = src.cards[src.cards.length - 1 - j]
        if (c) queue.push({ card: c, src: src })
      }
    }

    var live = [], next = 0, bounces = 0, last = performance.now(), acc = 0
    var began = last, lastBounceAt = 0
    var GRAV = 2100, DAMP = 0.78
    // 札の数で間隔を割る。スパイダーは104枚出るので、同じ間隔だと出し切るだけで9秒かかる。
    var SPAWN = Math.min(0.085, 4.2 / Math.max(1, queue.length))
    var MAX_MS = (queue.length * SPAWN + 4) * 1000   // 念のための打ち切り

    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now
      acc += dt

      while (next < queue.length && acc >= next * SPAWN) {
        var q = queue[next++]
        live.push({
          c: q.card, x: q.src.x, y: q.src.y, w: q.src.w, h: q.src.h,
          // 横に動かない札は床で跳ね終わったあと画面に残り続ける。必ず外へ流れる速さを与える。
          vx: (Math.random() * 200 + 150) * (q.src.x < W / 2 ? 1 : -1),
          vy: -(120 + Math.random() * 220),
        })
      }

      // 消さずに重ねるので、跳ねた跡が線になって残る。
      // ただし黒い膜を重ねると canvas 自体が真っ黒になって盤面が見えなくなるため、
      // 「描いたものを薄く消す」ほうで古い跡を引かせる。背景は透けたまま残る。
      g.globalCompositeOperation = 'destination-out'
      g.fillStyle = 'rgba(0,0,0,0.055)'
      g.fillRect(0, 0, W, H)
      g.globalCompositeOperation = 'source-over'

      for (var k = live.length - 1; k >= 0; k--) {
        var p = live[k]
        p.vy += GRAV * dt
        p.x += p.vx * dt; p.y += p.vy * dt
        if (p.y + p.h > H && p.vy > 0) {
          p.y = H - p.h
          p.vy = -p.vy * DAMP
          if (Math.abs(p.vy) > 320) {
            // 跳ねるたびに鳴らすと札の数だけ音が重なる。間を空けて拾う。
            bounces++
            if (o.onBounce && now - lastBounceAt > 70) { lastBounceAt = now; o.onBounce(bounces) }
          } else {
            p.vy = 0                     // 跳ねきった。あとは横に滑って画面の外へ
          }
        }
        if (p.x + p.w < -40 || p.x > W + 40) { live.splice(k, 1); continue }

        g.save()
        g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 2
        g.fillStyle = '#fdfdfa'
        roundRect(g, p.x, p.y, p.w, p.h, 5); g.fill()
        g.restore()
        g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1
        roundRect(g, p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, 5); g.stroke()
        g.fillStyle = p.c.red ? '#d4183d' : '#16202b'
        g.font = '700 ' + Math.round(p.h * 0.26) + 'px system-ui, sans-serif'
        g.textBaseline = 'top'
        g.fillText(p.c.r, p.x + 4, p.y + 3)
        g.fillText(p.c.s, p.x + 4, p.y + 3 + p.h * 0.28)
      }

      if ((next >= queue.length && !live.length) || now - began > MAX_MS) { stop(false); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
  }

  global.bgCascade = { run: run, stop: function () { stop(true) } }
})(window)
