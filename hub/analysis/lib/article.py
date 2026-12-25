# 解析記事を1本書き出す道具。数字は必ず out.json などから読み、手で書き写さない。
#   A = Article(__file__, 'chess', 'チェス'); A.write(title=…, short=…, desc=…, lead=…, h2=[(id, 見出し, 本文)…], related=[(url, 題)…])
#   --check を付けると、いまの記事と出力が合っているかだけを見る
import re, sys, os, json, math
BLOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/blog/')
pct = lambda a, n: '%.1f%%' % (100 * a / n)
def rate(o, k='勝ち', half='引き分け'):   # 勝率（引き分けは半分）と95%の誤差の幅
    n = o['n']; p = (o.get(k, 0) + (o.get(half, 0) / 2 if half else 0)) / n; return 100 * p, 196 * math.sqrt(max(p * (1 - p), 1e-9) / n)
f1 = lambda x: '%.1f%%' % x
def table(head, rows):
    return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in head) + '</tr></thead><tbody>' + ''.join('<tr>' + f'<td>{r[0]}</td>' + ''.join(f'<td class="card-num">{x}</td>' for x in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'
def bars(title, rows, color, hot=(), top=100, half=True, fmt=f1, left=110):
    W = 340 - left - 60; o = f'<path d="M{left + W * 50 / top:.1f} 0v{len(rows) * 32}" stroke="#4a3524" stroke-width="1.5" stroke-dasharray="3 3"/>' if half else ''
    for i, (l, v) in enumerate(rows):
        y = i * 32; w = max(5, W * v / top); c = color if (not hot or l in hot) else '#c9b99a'
        o += f'<text x="0" y="{y + 20}">{l}</text><path d="M{left} {y + 5}h{w - 4:.1f}q4 0 4 4v13q0 4 -4 4H{left}z" fill="{c}"/><text x="{left + w + 7:.1f}" y="{y + 20}" font-weight="700" stroke="#fffaf0" stroke-width="4" paint-order="stroke">{fmt(v)}</text>'
    return f'<div class="info-box"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {len(rows) * 32}" role="img" aria-label="{title}" font-size="13" fill="#4a3524" style="width:100%;max-width:560px;height:auto;display:block">{o}</svg></div>'
def box(title, items): return f'<div class="info-box"><p class="info-box-title">{title}</p><ul>' + ''.join(f'<li>{x}</li>' for x in items) + '</ul></div>'
class Article:
    def __init__(s, file, gid, name): s.dir = os.path.dirname(os.path.abspath(file)) + '/'; s.gid = gid; s.name = name
    def data(s, f='out.json'): return json.load(open(s.dir + f, encoding='utf-8'))
    def write(s, title, short, desc, lead, h2, related, cta, h1=None, date='2026-12-25'):
        fn = f'{s.gid}-complete-analysis.html'; src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
        def sub(p, r, t): n, k = re.subn(p, lambda m: r, t, count=1, flags=re.S); assert k == 1, p; return n
        t = src.replace('sevens-complete-analysis.html', fn).replace('https://boardgamecat.com/games/sevens', f'https://boardgamecat.com/games/{s.gid}').replace('"name": "7並べ"', f'"name": "{s.name}"')
        d = date.replace('-', '.'); t = t.replace('2026-12-23', date).replace('2026.12.23', d).replace('2026年12月23日', f'2026年12月{int(date[-2:])}日')
        t = sub(r'<title>.*?</title>', f'<title>{title} - ボドゲ広場</title>', t)
        for k in ('name="description"', 'property="og:description"'): t = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{desc}"', t)
        t = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{title} - ボドゲ広場"', t); t = sub(r'"headline": ".*?"', f'"headline": "{title}"', t); t = sub(r'"description": ".*?"', f'"description": "{desc}"', t)
        t = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', t, flags=re.S); t = sub(r'<span class="current-bc">.*?</span>', f'<span class="current-bc">{short}</span>', t); t = sub(r'<h1>.*?</h1>', f'<h1>{h1 or short}</h1>', t)
        toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{a}</a></li>' for i, a, _ in h2) + '</ol></div>'
        body = '\n'.join(f'<h2 id="{i}">{a}</h2>\n{b.strip()}\n' for i, a, b in h2) + f'<a href="/games/{s.gid}" class="cta">{s.name}であそぶ<span class="cta-sub">{cta}</span></a>\n'
        t = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{lead}</div>\n{toc}\n{body}', t)
        t = sub(r'<div class="related-list">.*?</div>', '<div class="related-list">\n' + ''.join(f'        <a class="related-link" href="{u}">{a}</a>\n' for u, a in related) + '      </div>', t)
        core = lambda x: re.search(r'<div class="lead">.*?<div class="author-box">', x, re.S)[0]; out = BLOG + fn
        if '--check' in sys.argv: ok = core(open(out, encoding='utf-8').read()) == core(t); print(s.gid, '記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
        old = open(out, encoding='utf-8').read() if os.path.exists(out) else ''; open(out, 'w', encoding='utf-8').write(t); print('書いた', s.gid, len(re.sub(r'<[^>]+>', '', body)), '字')
