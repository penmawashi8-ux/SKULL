# 指せる手の一覧が、別の人が作った Fairy-Stockfish（pyffish）と全局面で同じかを確かめる
import pyffish as sf, subprocess, os, sys
D = os.path.dirname(os.path.abspath(__file__)); N = int(sys.argv[1]) if len(sys.argv) > 1 else 30000
out = subprocess.run([D + '/perft', 'gen', str(N), sys.argv[2] if len(sys.argv) > 2 else '0'], capture_output=True, text=True).stdout.splitlines(); ng = 0; drops = 0; mv = 0
for l in out:
    f, ck, m = l.split('|'); a = set(m.split()); b = set(sf.legal_moves('minishogi', f + ' - - 0 1', [])); mv += len(b)
    # 向こうは「打ち歩詰め」を手の一覧から外さず、あとで勝敗として扱う。詰みになる歩打ちだけ取りのぞいて比べる
    x = {q for q in b - a if q[0] == 'P' and not sf.legal_moves('minishogi', f + ' - - 0 1', [q]) and sf.gives_check('minishogi', f + ' - - 0 1', [q])}; b -= x; drops += len(x)
    if a != b or bool(int(ck)) != bool(sf.gives_check('minishogi', f + ' - - 0 1', [])):
        ng += 1
        if ng < 4: print(l, sorted(a ^ b))
print(f'局面 {len(out)} 指せる手 {mv} 打ち歩詰め {drops} 食い違い {ng}')
sys.exit(ng > 0)
