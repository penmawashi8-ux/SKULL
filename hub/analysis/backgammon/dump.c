#include "bg.h"
/* 対局の途中の形を書き出す: 形52個 目2つ | 動かしかたの数 使えた目の数 形ごとのハッシュの合計 | ネットの出力 */
int main(int ac, char **av) { init(); rs += atoi(av[2]) * 77777ULL; for (int i = 0; i < 9; i++) rnd(); load("net.bin"); static List L; int N = atoi(av[1]); Pos p = START;
  while (N) { int a = 1 + rn(6), b = 1 + rn(6); gen(&L, &p, a, b); u64 h = 0; for (int i = 0; i < L.n; i++) { uint32_t x = 7; for (int s = 0; s < 2; s++) for (int k = 0; k < 26; k++) x = x * 31 + L.p[i].a[s][k]; h += x; } float o[3]; eval(&p, o);
    if (rn(3) == 0) { for (int s = 0; s < 2; s++) for (int k = 0; k < 26; k++) printf("%d ", p.a[s][k]); printf("%d %d %d %d %llu %.4f %.4f %.4f\n", a, b, L.n, L.best, (unsigned long long)h, o[0], o[1], o[2]); N--; }
    Pos q = L.p[rn(4) ? choose(&L) : rn(L.n)]; if (done(&q, 0)) p = START; else p = flip(&q); } }
