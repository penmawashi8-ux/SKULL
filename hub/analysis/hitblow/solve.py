"""ヒットアンドブロー（/play/hitblow/）を全数で解析する。

ゲーム側のルールに合わせてある:
  ・桁数は 3 / 4 / 5
  ・「同じ数字は使わない」を入れると答えに重複が無い。切ると重複あり
  ・ヒット = 位置も数字も合う / ブロー = 数字だけ合う
    （判定は public/play/hitblow/index.html の judge() と同じ式）
  ・「回数を決める」を入れると 10 回で負け（index.html の LIMIT = 10）

やっていること:
  答えの候補をすべて挙げ、次の1手を
  「いちばん分かれ方が悪かった場合でも、残る候補がいちばん少なくなる手」
  で選び続ける。これを答えの全通りについて最後までたどり、何手で当たるかを数える。
  打つ手は候補に残っていないものからも選ぶ（絞るためだけの手を許す）。

  この選び方が最善である保証は無い。出てくる最大手数は
  「この手順なら必ずこの手数以内で当たる」という上限として読むこと。
  最善手順はこれ以下になることはあっても、これを超えることはない。

  候補が多い場面で打つ手を全部試すと終わらないので、
  CAP を超える場面では一部だけ試す。絞ったぶん手数が悪くなることはあっても
  良くなることは無いので、上限としての正しさは保たれる。

使い方:
  python3 solve.py            # 6通りすべて
  python3 solve.py 4 uniq     # 1通りだけ
"""

import os
import sys
import json
import random
from itertools import permutations, product

import numpy as np

LIMIT = 10        # index.html の LIMIT と合わせること
CAP = int(os.environ.get('HB_CAP', 1500))   # 1場面で試す手の上限（環境変数で下げられる）
SEED = 20261220


def all_codes(length, uniq):
    src = permutations(range(10), length) if uniq else product(range(10), repeat=length)
    return np.array(list(src), dtype=np.int8)


def digit_counts(codes):
    out = np.zeros((len(codes), 10), dtype=np.int8)
    for d in range(10):
        out[:, d] = (codes == d).sum(axis=1)
    return out


def feedback(g, gc, codes, counts):
    """1手を codes 全部と突き合わせ、hit*(L+1)+blow を返す。"""
    hit = (codes == g).sum(axis=1)
    total = np.minimum(counts, gc).sum(axis=1)
    return (hit * (codes.shape[1] + 1) + (total - hit)).astype(np.int32)


def shape_reps(codes):
    """並びの型が同じ手は結果が同じなので、1つだけ残す（012 と 345 は同じ型）。"""
    seen, keep = set(), []
    for i, c in enumerate(codes):
        order, key = {}, []
        for d in c:
            if d not in order:
                order[d] = len(order)
            key.append(order[d])
        k = tuple(key)
        if k not in seen:
            seen.add(k)
            keep.append(i)
    return keep


def solve(length, uniq, verbose=True):
    codes = all_codes(length, uniq)
    counts = digit_counts(codes)
    n = len(codes)
    nfb = (length + 1) * (length + 1) + 1
    win = length * (length + 1)
    rng = random.Random(SEED)

    def pick(part):
        """part に残った候補を、いちばん効率よく分ける1手を返す。"""
        part_set = set(part.tolist())
        if len(part) <= 2:
            return int(part[0])
        # 試す手。候補に残っているものは当たりの目があるので必ず入れる
        if n <= CAP:
            pool = range(n)
        else:
            pool = set(rng.sample(range(n), CAP))
            pool |= part_set if len(part) <= CAP else set(rng.sample(part.tolist(), CAP))
        sub, subc = codes[part], counts[part]
        best, best_key = None, None
        for g in pool:
            fb = feedback(codes[g], counts[g], sub, subc)
            cnt = np.bincount(fb, minlength=nfb)
            worst = int(cnt.max())
            # 最悪が同じなら全体がよく散るほう、さらに同じなら当たりの目がある手
            key = (worst, int((cnt.astype(np.int64) ** 2).sum()), 0 if g in part_set else 1, g)
            if best_key is None or key < best_key:
                best, best_key = g, key
        return int(best)

    # 最初の1手は、並びの型が違う代表手だけ試せば足りる
    reps = shape_reps(codes)
    best, best_key = None, None
    for g in reps:
        fb = feedback(codes[g], counts[g], codes, counts)
        cnt = np.bincount(fb, minlength=nfb)
        key = (int(cnt.max()), int((cnt.astype(np.int64) ** 2).sum()), g)
        if best_key is None or key < best_key:
            best, best_key = g, key
    first = int(best)

    depth_of = np.zeros(n, dtype=np.int16)
    stack = [(np.arange(n), 1, first)]
    nodes = 0
    while stack:
        part, depth, guess = stack.pop()
        nodes += 1
        fb = feedback(codes[guess], counts[guess], codes[part], counts[part])
        for val in np.unique(fb):
            sub = part[fb == val]
            if val == win:
                depth_of[sub[0]] = depth
            elif len(sub) == 1:
                depth_of[sub[0]] = depth + 1
            else:
                stack.append((sub, depth + 1, pick(sub)))

    d = depth_of
    dist = np.bincount(d)
    name = f"{length}桁 " + ("重複なし" if uniq else "重複あり")
    res = {
        "name": name, "length": length, "uniq": uniq, "n": n,
        "first": ''.join(map(str, codes[first])),
        "max": int(d.max()), "mean": round(float(d.mean()), 2),
        "dist": {int(k): int(dist[k]) for k in range(1, len(dist)) if dist[k]},
        "over_limit": int((d > LIMIT).sum()),
        "nodes": nodes,
    }
    if verbose:
        print(f"=== {name}  候補 {n:,} 通り")
        print(f"    最初の1手: {res['first']}")
        print(f"    最大 {res['max']} 手 / 平均 {res['mean']} 手 / 探索した場面 {nodes:,}")
        for k, v in res["dist"].items():
            print(f"      {k:2d}手: {v:7,} 通り ({v/n*100:5.2f}%)")
        print(f"    {LIMIT}手を超える答え: {res['over_limit']} 通り "
              f"({res['over_limit']/n*100:.2f}%)")
    return res


if __name__ == "__main__":
    if len(sys.argv) == 3:
        solve(int(sys.argv[1]), sys.argv[2] == "uniq")
    else:
        out = []
        for length in (3, 4, 5):
            for uniq in (True, False):
                out.append(solve(length, uniq))
                print()
        with open("results.json", "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        print("results.json に書き出しました")
