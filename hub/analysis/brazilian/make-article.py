import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib')); from article import *
A = Article(__file__, 'brazilian', 'ブラジル式チェッカー'); O = A.data(); F = O['ふつう']; J = O['自由']; Z = A.data('endgame.json'); r = lambda m, x: rate(O[f'王{m}対{m + x}']); c = lambda o, k: 100 * o.get(k, 0) / o['n']
if '--v' in sys.argv: print({f'{m},{x}': r(m, x) for m in (3, 5) for x in (1, 2, 3, 4)}, F, J, json.dumps(Z, ensure_ascii=False)[:1500]); sys.exit()
X = {(m, x): r(m, x) for m in (3, 5) for x in (1, 2, 3, 4)}
