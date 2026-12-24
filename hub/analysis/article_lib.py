"""解析記事の組み立てに使う共通の部品（ぶたのしっぽ・すごろく・BOMB・競馬）。"""
import os, re, sys
BLOG = os.path.dirname(os.path.abspath(__file__)) + '/../public/blog/'
P = lambda x, k=1: f'{x:.{k}f}%'
def table(h, rows, foot=''):
    return '<div class="table-wrap"><table class="card-table"><thead><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td{" class=\"card-num\"" if i else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>' + (f'\n<p class="knote">{foot}</p>' if foot else '')
def bars(title, label, legend, colors, groups, fmt=P, foot=''):
    """横棒グラフ。groups = [(見出し, [値...])]。値の数は legend と同じ"""
    n = len(legend); mx = max(v for _, vs in groups for v in vs); step = 18 + 20 * n + 9; H = (22 if n > 1 else 0) + step * len(groups); x = 0; o = ''
    if n > 1:
        for l, c in zip(legend, colors): o += f'<rect x="{x}" y="0" width="12" height="12" rx="3" fill="{c}"/><text x="{x + 18}" y="11">{l}</text>'; x += 34 + 14 * len(l)
        assert x < 352, x
    for i, (g, vs) in enumerate(groups):
        y = (24 if n > 1 else 0) + i * step; o += f'<text x="0" y="{y + 12}">{g}</text>'
        for j, v in enumerate(vs):
            w = max(6, v / mx * 268); b = y + 18 + j * 20; o += f'<path d="M0 {b}h{w - 4:.1f}q4 0 4 4v10q0 4 -4 4H0z" fill="{colors[j]}"/><text x="{w + 8:.1f}" y="{b + 14}" font-weight="700">{fmt(v)}</text>'
    return f'<div class="info-box obfig"><p class="info-box-title">{title}</p><svg viewBox="0 0 340 {H}" role="img" aria-label="{label}" style="width:100%;height:auto;display:block">{o}</svg></div>' + (f'\n<p class="knote">{foot}</p>' if foot else '')
class Page:
    def __init__(self): self.h = []
    def h2(self, i, t): self.h.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
    def write(self, file, game, name, accent, title, desc, crumb, h1, lead, body, related, date='2026-12-24'):
        toc = '<div class="toc"><p class="toc-title">この記事の内容</p><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in self.h) + '</ol></div>'
        src = open(BLOG + 'sevens-complete-analysis.html', encoding='utf-8').read()
        def sub(p, r, s):
            n, k = re.subn(p, lambda m: r, s, count=1, flags=re.S); assert k == 1, p; return n
        new = src.replace('sevens-complete-analysis.html', file).replace('https://boardgamecat.com/games/sevens', f'https://boardgamecat.com/games/{game}').replace('"name": "7並べ"', f'"name": "{name}"').replace('#2f5f8f', accent).replace('2026-12-23', date).replace('2026.12.23', date.replace('-', '.'))
        new = sub(r'<title>.*?</title>', f'<title>{title} - ボドゲ広場</title>', new)
        for k in ('name="description"', 'property="og:description"'): new = sub(rf'<meta {k} content=".*?"', f'<meta {k} content="{desc}"', new)
        new = sub(r'<meta property="og:title" content=".*?"', f'<meta property="og:title" content="{title} - ボドゲ広場"', new)
        new = sub(r'"headline": ".*?"', f'"headline": "{title}"', new); new = sub(r'"description": ".*?"', f'"description": "{desc}"', new)
        new = re.sub(r'<!-- breadcrumb-jsonld -->.*?<!-- /breadcrumb-jsonld -->', '', new, flags=re.S)
        new = sub(r'<span class="current-bc">.*?</span>', f'<span class="current-bc">{crumb}</span>', new); new = sub(r'<h1>.*?</h1>', f'<h1>{h1}</h1>', new)
        new = sub(r'<div class="lead">.*?(?=\s*<div class="author-box">)', f'<div class="lead">{lead}</div>\n{toc}\n{body}', new)
        new = sub(r'<div class="related-list">.*?</div>', '<div class="related-list">' + ''.join(f'\n        <a class="related-link" href="{u}">{t}</a>' for u, t in related) + '\n      </div>', new)
        core = lambda t: re.search(r'<div class="lead">.*?<div class="author-box">', t, re.S)[0]
        if '--check' in sys.argv:
            ok = core(open(BLOG + file, encoding='utf-8').read()) == core(new); print('make-article: 記事の本文と出力が' + ('一致' if ok else '合わない')); sys.exit(not ok)
        open(BLOG + file, 'w', encoding='utf-8').write(new); print('書いた', file, len(core(new)))
