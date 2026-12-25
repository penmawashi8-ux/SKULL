# solve.c の答え合わせ。ちがう言語・ちがう考え方（石の集合をそのまま持ち、並べ替えも表の工夫もしない）で解き直す
import sys; sys.setrecursionlimit(10000)
def solve(R, C):
    col = lambda r, c: (r + c) % 2; memo = {}                       # 0 黒 1 白
    def moves(b, t):
        for (r, c) in b:
            if col(r, c) != t: continue
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                x = b - {(r, c)}; y, z = r, c
                while (y + dr, z + dc) in x and 0 <= y + 2 * dr < R and 0 <= z + 2 * dc < C and (y + 2 * dr, z + 2 * dc) not in b:
                    x = x - {(y + dr, z + dc)}; y += 2 * dr; z += 2 * dc; yield x | {(y, z)}
    def win(b, t):
        k = (b, t)
        if k not in memo: memo[k] = any(not win(x, 1 - t) for x in moves(b, t))
        return memo[k]
    full = frozenset((r, c) for r in range(R) for c in range(C)); mid = lambda v, n: v in ((n - 1) // 2, n // 2); ans = []
    for r, c in sorted(full):
        if col(r, c) == 0 and ((r in (0, R - 1) and c in (0, C - 1)) or (mid(r, R) and mid(c, C))):
            ans.append(all(win(full - {(r, c), q}, 0) for q in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)) if q in full))
    return any(ans), len(memo)
for R, C, w in ((4, 4, 0), (4, 5, 0), (5, 4, 0), (4, 6, 0), (5, 5, 1)):
    a, n = solve(R, C); print(f'{R}x{C}', '先手' if a else '後手', 'の勝ち', n, '局面', '○' if a == bool(w) else '×'); assert a == bool(w)
