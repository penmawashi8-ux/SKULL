"""8パズル（/play/15puzzle/ の 3×3）の全局面を数える。

ゲーム側のルールに合わせてある:
  ・盤は 3×3 / 4×4 / 5×5。全数で数えきれるのは 3×3 だけ
  ・「まとめて動かす」を入れると、空きマスと同じ行・同じ列の札を押したとき
    間の札がまとめて動く（これを1手と数える）。切ると空きマスの隣だけ
  ・混ぜ方は、そろった形から合法手をランダムに 200*N 回行う
    （public/play/15puzzle/index.html の shuffle()）

出すもの:
  1. そろった形から何手で戻れるか、全 9!/2 = 181,440 局面ぶんの分布
     ・1枚ずつ動かす数え方
     ・まとめて動かす数え方（当サイトの初期設定）
  2. 「神の数字」＝ いちばん遠い局面までの手数
  3. 3×3 の全並べ方 9! = 362,880 のうち、そろえられるのは半分だけであること
     （ゲームの混ぜ方は合法手をたどるので、そろわない配置は出てこない）
"""

from collections import deque
import json

N = 3
SIZE = N * N
GOAL = tuple(list(range(1, SIZE)) + [0])


def neighbors_single(state):
    """空きマスの隣の札を1枚動かす。"""
    b = state.index(0)
    x, y = b % N, b // N
    out = []
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < N and 0 <= ny < N:
            j = ny * N + nx
            s = list(state)
            s[b], s[j] = s[j], s[b]
            out.append(tuple(s))
    return out


def neighbors_slide(state):
    """空きマスと同じ行・列の札を押して、間の札をまとめて動かす（1手）。"""
    b = state.index(0)
    bx, by = b % N, b // N
    out = []
    # 同じ行：空きマスの左右それぞれに、1〜N-1枚ぶん寄せる
    for x in range(N):
        if x == bx:
            continue
        s = list(state)
        if x < bx:                       # 左側の札を右へ寄せる
            for k in range(bx, x, -1):
                s[by * N + k] = s[by * N + k - 1]
        else:                            # 右側の札を左へ寄せる
            for k in range(bx, x):
                s[by * N + k] = s[by * N + k + 1]
        s[by * N + x] = 0
        out.append(tuple(s))
    for y in range(N):
        if y == by:
            continue
        s = list(state)
        if y < by:
            for k in range(by, y, -1):
                s[k * N + bx] = s[(k - 1) * N + bx]
        else:
            for k in range(by, y):
                s[k * N + bx] = s[(k + 1) * N + bx]
        s[y * N + bx] = 0
        out.append(tuple(s))
    return out


def bfs(nbr):
    dist = {GOAL: 0}
    q = deque([GOAL])
    while q:
        s = q.popleft()
        d = dist[s] + 1
        for t in nbr(s):
            if t not in dist:
                dist[t] = d
                q.append(t)
    return dist


def histogram(dist):
    h = {}
    for d in dist.values():
        h[d] = h.get(d, 0) + 1
    return dict(sorted(h.items()))


def parity_check():
    """9! 通りのうち、そろえられるのは何通りか（転倒数の偶奇で決まる）。"""
    from itertools import permutations
    ok = 0
    total = 0
    for p in permutations(range(SIZE)):
        total += 1
        tiles = [v for v in p if v != 0]
        inv = sum(1 for i in range(len(tiles)) for j in range(i + 1, len(tiles))
                  if tiles[i] > tiles[j])
        if inv % 2 == 0:
            ok += 1
    return ok, total


if __name__ == "__main__":
    out = {}
    for label, nbr in (("1枚ずつ", neighbors_single), ("まとめて", neighbors_slide)):
        dist = bfs(nbr)
        h = histogram(dist)
        god = max(h)
        avg = sum(d * c for d, c in h.items()) / len(dist)
        print(f"=== {label}動かす数え方")
        print(f"    届く局面 {len(dist):,} 通り")
        print(f"    神の数字（いちばん遠い局面）: {god} 手  "
              f"（{h[god]:,} 通り）")
        print(f"    平均 {avg:.2f} 手")
        for d, c in h.items():
            print(f"      {d:2d}手: {c:7,} 通り")
        out[label] = {"reachable": len(dist), "god": god, "mean": round(avg, 2),
                      "hist": h, "farthest_count": h[god]}
        print()

    ok, total = parity_check()
    print(f"=== 3×3 の札の並べ方")
    print(f"    全部で {total:,} 通り、そろえられるのは {ok:,} 通り（{ok/total:.0%}）")
    out["parity"] = {"all": total, "solvable": ok}

    with open("results.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("results.json に書き出しました")
