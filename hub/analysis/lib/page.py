"""盤ゲームの index.html を作る道具。頭と尻（どのゲームも同じ所）だけをここに持つ。"""
import os
PLAY = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/play')
def write(gid, title, strong, pale, rules, script, style='', libs=(), base='table'):
    a, b = f'<script src="/play/{gid}/engine.js"></script>', f'<script src="/play/lib/{base}.js"></script>'; lib_eng = b + chr(10) + a if base == 'cardtable' else a + chr(10) + b
    html = f'''<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
<!-- ゲーム本体（iframe埋め込み用）。SEO上の正規ページは /games/{gid} 側。 -->
<meta name="robots" content="noindex" />
<link href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700&family=Zen+Maru+Gothic:wght@700;900&display=swap" rel="stylesheet" />
<title>{title}｜ボドゲ広場</title>
<link rel="stylesheet" href="/play/lib/{base}.css">
<style>
{style.strip()}
</style>
</head>
<body>
<!-- 画面は /play/lib/{base}.js が組み立てる。ルールとCPUは engine.js -->
<!-- あそびかた（/play/lib/rules.js が読む） -->
<template id="rules-body">
{rules.strip()}
</template>

<script src="/play/lib/icons.js"></script>
<script src="/play/lib/sfx.js"></script>
<script src="/play/lib/peerjs.min.js"></script>
<script src="/play/lib/p2p.js"></script>
<script src="/play/lib/resume.js"></script>
{"".join(f'<script src="/play/lib/{l}"></script>' + chr(10) for l in libs)}{lib_eng}
<script>
{script.strip()}
</script>
<!-- 駄菓子屋レトロ: もとの指定を後ろから塗り替える -->
<style>:root{{--g-strong:{strong};--g-on:#ffffff;--g-pale:{pale}}}</style>
<link rel="stylesheet" href="/play/lib/theme-b.css">
<script src="/play/lib/fit.js"></script>
<script src="/play/lib/icons-auto.js"></script>
<script src="/play/lib/rules.js"></script>
</body>
</html>
'''
    os.makedirs(f'{PLAY}/{gid}', exist_ok=True); open(f'{PLAY}/{gid}/index.html', 'w').write(html)
