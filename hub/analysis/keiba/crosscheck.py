"""検算: 公開しているゲームのコード（gamekeiba リポジトリの backend）をそのまま動かして数える。
python3 crosscheck.py レース数 [gamekeibaの場所]"""
import os, random, sys, types
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
sys.path.insert(0, os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else HERE + '/../../../../gamekeiba') + '/backend')
sys.modules['user_manager'] = types.SimpleNamespace(UserManager=object, public_id=str)  # DBは使わない
import asyncio, game_engine as E, horse_engine as HE
from betting import BettingManager, payout_amount
class Fake: pass
async def nop(*a): pass
def work(a):
    seed, n = a; random.seed(seed); d = {}
    def add(k, w, s, x, y): t = d.setdefault(k, [0] * 7); t[0] += 1; t[1] += w; t[2] += s; t[3] += x; t[4] += y; t[5] += x * x; t[6] += y * y
    for _ in range(n):
        g = Fake(); g.horses = HE.generate_race_horses(8); g.betting = BettingManager(); g._broadcast = nop
        asyncio.run(E.GameEngine._place_bot_bets(g)); res = []
        for h in g.horses: h.setup_race()
        while len(res) < 8: E.step_race(g.horses, res)
        o, sp = g.betting.get_win_odds(), g.betting._show_pool; lose = sum(sp.values()) - sum(sp[i] for i in res[:3]); rank = sorted(g.betting._win_pool.items(), key=lambda t: -t[1])
        pop = {i: k + 1 for k, (i, _) in enumerate(rank)}
        for h in g.horses:
            i = h.number; w, s = i == res[0], i in res[:3]; x = payout_amount(100, o[i]) if w else 0; y = payout_amount(100, g.betting._show_odds(sp[i], lose)) if s else 0
            for k in (f'単勝人気{pop[i]}', h.running_style, f'★{h.strength}', f'馬番{i}'): add(k, w, s, x, y)
    return d
if __name__ == '__main__':
    M = int(sys.argv[1]); T = {}
    with Pool(4) as p:
        for d in p.imap_unordered(work, [(s, M // 40) for s in range(40)]):
            for k, v in d.items(): T[k] = [a + b for a, b in zip(T.get(k, [0] * 7), v)]
    for k in sorted(T):
        n, w, s, x, y, xx, yy = T[k]; e = lambda q, p: 100 * (q / n * (1 - q / n) / n) ** .5; print(f'{k} 頭数 {n} 1着 {100 * w / n:.3f} 誤差 {e(w, n):.3f} 3着内 {100 * s / n:.3f} 誤差 {e(s, n):.3f} 複勝回収 {y / n:.2f} 誤差 {((yy / n - (y / n) ** 2) / n) ** .5:.2f}')
