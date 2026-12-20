"""ブラックジャック（/play/blackjack/）の基本戦略と控除率を計算する。

ゲーム側のルールに合わせてある（public/play/blackjack/index.html）:
  ・6デッキ（DECKS = 6）。残りが4分の1を切ったら混ぜ直す
  ・親は16以下で引き、17で止まる。「親はソフト17で引く」を入れると
    ソフト17でも引く（初期設定は切り）
  ・ブラックジャックの配当は 3対2（初期設定）/ 6対5 / 2対1 から選べる
    （支払いは Math.floor(bet * pay)）
  ・同じ数字は1回だけ分けられる。分けた手は引けるし倍にもできる
    分けた手の2枚21はブラックジャック扱いにならない
  ・親は伏せ札をのぞき見しない。親がブラックジャックだと、倍にした賭けも
    分けた賭けも全額負ける（finish() の dbj 分岐）
  ・保険は親のAに対して賭け金の半分。当たると2対1で戻る
  ・降り（サレンダー）と、分けた手の再分割は無い

計算の方法:
  戦略を決めるところは「無限デッキ」で解く。引いた札が次に出る確率に
  影響しない、と見なす近似。6デッキなら実際の値とのずれは小さい。
  そのうえで、実装と同じ6デッキのシューと混ぜ直し規則でモンテカルロを回し、
  近似で出した戦略が実際に何%負けるかを測る。
"""

import os
import json
import random
from functools import lru_cache

# 札の値。1 は A（11 と数えることがある）、10 は 10/J/Q/K
RANKS = list(range(1, 11))
# 無限デッキでの出現確率。10 だけ 4 倍
PROB = {r: (4 / 13 if r == 10 else 1 / 13) for r in RANKS}

H17 = False        # 親がソフト17で引くか
BJ_PAY = 1.5       # ブラックジャックの配当


def total(cards):
    """手の合計と、A を 11 と数えられているか（ソフトか）。"""
    s = sum(cards)
    soft = 1 in cards and s + 10 <= 21
    return (s + 10, True) if soft else (s, False)


# ---------------------------------------------------------------- 親の分布

@lru_cache(maxsize=None)
def dealer_from(s, soft):
    """親が合計 s（soft なら A を11と数えている）から引き終えたときの分布。

    返すのは {17,18,19,20,21,'bust'} → 確率。ブラックジャックは別で扱う。
    """
    if s > 21:
        return {'bust': 1.0}
    if s >= 18 or (s == 17 and not (soft and H17)):
        return {s: 1.0} if s >= 17 else None
    if s == 17 and soft and H17:
        pass  # 引く
    out = {}
    for r in RANKS:
        p = PROB[r]
        ns, nsoft = s + r, soft
        if r == 1 and not soft and ns + 10 <= 21:
            ns, nsoft = ns + 10, True
        elif nsoft and ns > 21:
            ns, nsoft = ns - 10, False
        for k, v in dealer_from(ns, nsoft).items():
            out[k] = out.get(k, 0.0) + p * v
    return out


@lru_cache(maxsize=None)
def dealer_dist(up):
    """親のアップカードから、最終結果の分布を返す。

    'bj' はブラックジャック（アップカードと伏せ札の2枚で21）。
    のぞき見しないので、こちらが倍にしたあとで判明することがある。
    """
    out = {}
    for hole in RANKS:
        p = PROB[hole]
        if (up == 1 and hole == 10) or (up == 10 and hole == 1):
            out['bj'] = out.get('bj', 0.0) + p
            continue
        s, soft = total([up, hole])
        for k, v in dealer_from(s, soft).items():
            out[k] = out.get(k, 0.0) + p * v
    return out


# ------------------------------------------------------------ こちらの期待値

def stand_ev(s, up):
    """いま止めたときの期待値（1賭けあたり）。こちらは21以下とする。"""
    d = dealer_dist(up)
    ev = 0.0
    for k, p in d.items():
        if k == 'bj':
            ev -= p                      # のぞき見しないので全額負ける
        elif k == 'bust':
            ev += p
        elif s > k:
            ev += p
        elif s < k:
            ev -= p
    return ev


@lru_cache(maxsize=None)
def play_ev(s, soft, up):
    """引く／止めるを最善に選び続けたときの期待値。倍と分割は含まない。"""
    if s > 21:
        return -1.0
    return max(stand_ev(s, up), hit_only_ev(s, soft, up))


@lru_cache(maxsize=None)
def hit_only_ev(s, soft, up):
    """いま必ず1枚引き、そのあとは最善に打つときの期待値。"""
    ev = 0.0
    for r in RANKS:
        ns, nsoft = s + r, soft
        if r == 1 and not soft and ns + 10 <= 21:
            ns, nsoft = ns + 10, True
        elif nsoft and ns > 21:
            ns, nsoft = ns - 10, False
        ev += PROB[r] * (play_ev(ns, nsoft, up) if ns <= 21 else -1.0)
    return ev


def double_ev(s, soft, up):
    """倍にして1枚だけ引く。負けも勝ちも2倍。"""
    ev = 0.0
    for r in RANKS:
        ns, nsoft = s + r, soft
        if r == 1 and not soft and ns + 10 <= 21:
            ns, nsoft = ns + 10, True
        elif nsoft and ns > 21:
            ns, nsoft = ns - 10, False
        ev += PROB[r] * (stand_ev(ns, up) if ns <= 21 else -1.0)
    return 2 * ev


def split_ev(pair, up):
    """同じ数字を分けたときの期待値（2つの手の合計、元の1賭けあたり）。

    再分割は無い。分けた手は引けるし倍にもできる。
    """
    ev = 0.0
    for r in RANKS:
        s, soft = total([pair, r])
        best = max(play_ev(s, soft, up), double_ev(s, soft, up))
        ev += PROB[r] * best
    return 2 * ev


def best_action(cards, up, can_double=True, can_split=True):
    """最善の行動と、その期待値。S=止める H=引く D=倍 P=分ける"""
    s, soft = total(cards)
    acts = {'S': stand_ev(s, up), 'H': hit_only_ev(s, soft, up)}
    if can_double and len(cards) == 2:
        acts['D'] = double_ev(s, soft, up)
    if can_split and len(cards) == 2 and cards[0] == cards[1]:
        acts['P'] = split_ev(cards[0], up)
    # 同点のときは 止める > 引く > 倍 > 分ける の順で安全側に寄せる
    order = {'S': 0, 'H': 1, 'D': 2, 'P': 3}
    a = min(acts, key=lambda k: (-acts[k], order[k]))
    return a, acts[a], acts


# ---------------------------------------------------------------- 全体の控除率

def overall_ev():
    """最初の2枚と親のアップカードを全通り重みづけして平均した期待値。"""
    ev = 0.0
    for c1 in RANKS:
        for c2 in RANKS:
            for up in RANKS:
                p = PROB[c1] * PROB[c2] * PROB[up]
                s, _ = total([c1, c2])
                if s == 21:                       # ブラックジャック
                    pbj = dealer_dist(up).get('bj', 0.0)
                    ev += p * (1 - pbj) * BJ_PAY
                    continue
                _, v, _ = best_action([c1, c2], up)
                ev += p * v
    return ev


def insurance_ev():
    """親のAに対する保険。賭け金の半分を出し、当たると2対1で戻る。

    1賭けあたりの損得（賭け金を1としたときの保険ぶんの損得）。
    """
    p = PROB[10]                 # 伏せ札が10の確率（無限デッキ）
    return 0.5 * (p * 2 - (1 - p))


# -------------------------------------------------- 実装どおりのシューで実測

def simulate(rounds, strategy, seed=1, decks=6, h17=False, pay=1.5):
    """public/play/blackjack/index.html と同じ札の配り方で回す。

    strategy(cards, up, can_double, can_split) -> 'H'/'S'/'D'/'P'
    返すのは 1賭けあたりの平均損得。
    """
    rng = random.Random(seed)
    shoe = []

    def new_shoe():
        shoe.clear()
        for _ in range(decks):
            for i in range(52):
                shoe.append(i)
        rng.shuffle(shoe)

    def draw():
        if not shoe:
            new_shoe()
        return shoe.pop()

    def val(card):
        r = card % 13            # 0=A, 12=K
        return 1 if r == 0 else min(10, r + 1)

    def d_total(cs):
        return total(cs)

    new_shoe()
    staked = 0.0
    gain = 0.0
    for _ in range(rounds):
        if len(shoe) < decks * 52 * 0.25:
            new_shoe()
        player = [val(draw()), val(draw())]
        dealer = [val(draw()), val(draw())]
        up = dealer[0]
        hands, bets = [player], [1.0]
        pbj = (total(player)[0] == 21)
        dbj = (total(dealer)[0] == 21)

        if not pbj:
            i = 0
            while i < len(hands):
                while True:
                    h = hands[i]
                    a = strategy(tuple(h), up, len(h) == 2,
                                 len(h) == 2 and len(hands) == 1 and h[0] == h[1])
                    if a == 'P':
                        bets.append(bets[i])
                        hands[i] = [h[0], val(draw())]
                        hands.append([h[1], val(draw())])
                        continue
                    if a == 'D':
                        bets[i] *= 2
                        hands[i] = h + [val(draw())]
                        break
                    if a == 'H':
                        hands[i] = h + [val(draw())]
                        if total(hands[i])[0] > 21:
                            break
                        continue
                    break
                i += 1

        # 親の番
        if not (all(total(h)[0] > 21 for h in hands) or (pbj and len(hands) == 1)):
            while True:
                s, soft = d_total(dealer)
                if s < 17:
                    dealer.append(val(draw())); continue
                if s == 17 and soft and h17:
                    dealer.append(val(draw())); continue
                break
        ds = total(dealer)[0]

        staked += sum(bets)
        for h, b in zip(hands, bets):
            ps = total(h)[0]
            if ps > 21:
                gain -= b; continue
            if pbj and len(hands) == 1:
                gain += 0.0 if dbj else int(b * pay * 100) / 100
                continue
            if dbj:
                gain -= b; continue
            if ds > 21 or ps > ds:
                gain += b
            elif ps < ds:
                gain -= b
    return gain / staked


def basic_strategy_table():
    """基本戦略表を作る。キーは ('hard'|'soft'|'pair', 合計 or 札), 値は up->行動。"""
    out = {'hard': {}, 'soft': {}, 'pair': {}}
    for s in range(5, 21):
        out['hard'][s] = {}
        for up in RANKS:
            # ハードの合計 s を作る2枚（A を含まない）
            c1 = min(10, s - 2)
            cards = [c1, s - c1]
            a, _, _ = best_action(cards, up, can_double=True, can_split=False)
            out['hard'][s][up] = a
    for other in range(2, 10):
        s = 11 + other
        out['soft'][s] = {}
        for up in RANKS:
            a, _, _ = best_action([1, other], up, can_double=True, can_split=False)
            out['soft'][s][up] = a
    for pair in RANKS:
        out['pair'][pair] = {}
        for up in RANKS:
            a, _, _ = best_action([pair, pair], up, can_double=True, can_split=True)
            out['pair'][pair][up] = a
    return out


def clear_caches():
    dealer_from.cache_clear()
    dealer_dist.cache_clear()
    play_ev.cache_clear()
    hit_only_ev.cache_clear()


NAME = {1: 'A', 10: '10'}
def label(r):
    return NAME.get(r, str(r))


if __name__ == '__main__':
    results = {}

    print('=== 親の最終結果の分布（アップカード別、無限デッキ）')
    for h in (False, True):
        H17 = h
        clear_caches()
        print(f'  親はソフト17で{"引く" if h else "止まる"}')
        print('    up  | ' + '  '.join(f'{k:>6}' for k in ['bj', 17, 18, 19, 20, 21, 'bust']))
        for up in RANKS:
            d = dealer_dist(up)
            row = '  '.join(f'{d.get(k, 0.0) * 100:6.2f}' for k in ['bj', 17, 18, 19, 20, 21, 'bust'])
            print(f'    {label(up):>3} | {row}')
        results[f'dealer_h17_{h}'] = {str(up): {str(k): v for k, v in dealer_dist(up).items()}
                                      for up in RANKS}
    print()

    H17 = False
    clear_caches()
    print('=== 基本戦略表（初期設定: 6デッキ / 親はソフト17で止まる / 3対2）')
    tbl = basic_strategy_table()
    hdr = '        ' + ' '.join(f'{label(u):>3}' for u in [2,3,4,5,6,7,8,9,10,1])
    for kind, title in (('hard', 'ハード'), ('soft', 'ソフト'), ('pair', 'ペア')):
        print(f'  {title}')
        print(hdr)
        for k in sorted(tbl[kind]):
            row = ' '.join(f'{tbl[kind][k][u]:>3}' for u in [2,3,4,5,6,7,8,9,10,1])
            name = f'{label(k)},{label(k)}' if kind == 'pair' else str(k)
            print(f'    {name:>5} {row}')
        print()
    results['strategy'] = tbl

    print('=== 設定ごとの控除率（無限デッキ・基本戦略どおりに打った場合）')
    print('   配当    親ソフト17   1賭けあたりの期待値   控除率')
    edges = {}
    for pay, pname in ((1.5, '3対2'), (1.2, '6対5'), (2.0, '2対1')):
        for h, hname in ((False, '止まる'), (True, '引く')):
            BJ_PAY = pay; H17 = h
            clear_caches()
            ev = overall_ev()
            edges[f'{pname}/{hname}'] = ev
            print(f'   {pname}    {hname:>6}      {ev:+.5f}            {-ev * 100:+.3f}%')
    results['edges'] = edges
    print()

    BJ_PAY = 1.5; H17 = False
    clear_caches()
    print(f'=== 保険の期待値: 賭け金1に対して {insurance_ev():+.5f}'
          f'（保険の賭け金あたり {insurance_ev() / 0.5 * 100:+.2f}%）')
    results['insurance'] = insurance_ev()

    with open(os.path.join(os.path.dirname(__file__), 'results.json'), 'w',
              encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=1)
    print('results.json に書き出しました')


# ------------------------------------------------------ 戦略を関数にして実測する

def make_strategy(tbl):
    """basic_strategy_table() の表どおりに打つ関数を作る。"""
    def f(cards, up, can_double, can_split):
        cards = list(cards)
        s, soft = total(cards)
        if can_split and len(cards) == 2 and cards[0] == cards[1]:
            a = tbl['pair'][cards[0]][up]
            if a == 'P':
                return 'P'
        if soft and s in tbl['soft']:
            a = tbl['soft'][s][up]
        elif s in tbl['hard']:
            a = tbl['hard'][s][up]
        else:
            a = 'S' if s >= 17 else 'H'
        if a == 'D' and not can_double:
            # 倍にできないときは、引くか止めるかの良いほうに落とす
            a = 'H' if hit_only_ev(s, soft, up) > stand_ev(s, up) else 'S'
        if a == 'P':
            a = 'H' if hit_only_ev(s, soft, up) > stand_ev(s, up) else 'S'
        return a
    return f


def naive_strategies(tbl):
    """よくある打ち方。基本戦略からどれだけ損するかを測るため。"""
    base = make_strategy(tbl)

    def mimic(cards, up, cd, cs):      # 親のまねをする（17で止まる）
        s, _ = total(list(cards))
        return 'S' if s >= 17 else 'H'

    def never_bust(cards, up, cd, cs):  # 絶対にバーストしない
        s, soft = total(list(cards))
        if soft:
            return 'S' if s >= 18 else 'H'
        return 'S' if s >= 12 else 'H'

    def no_double(cards, up, cd, cs):
        a = base(cards, up, cd, cs)
        if a == 'D':
            s, soft = total(list(cards))
            a = 'H' if hit_only_ev(s, soft, up) > stand_ev(s, up) else 'S'
        return a

    def no_split(cards, up, cd, cs):
        return base(cards, up, cd, False)

    def stand16(cards, up, cd, cs):     # 16 は親が何でも止める
        s, soft = total(list(cards))
        if not soft and s == 16:
            return 'S'
        return base(cards, up, cd, cs)

    def split_tens(cards, up, cd, cs):  # 10のペアを分ける
        c = list(cards)
        if cs and len(c) == 2 and c[0] == c[1] == 10:
            return 'P'
        return base(cards, up, cd, cs)

    return {
        '基本戦略': base,
        '親のまねをする（17で止める）': mimic,
        '絶対にバーストしない（12以上で止める）': never_bust,
        '倍にしない': no_double,
        '分けない': no_split,
        '16は必ず止める': stand16,
        '10のペアも分ける': split_tens,
    }
