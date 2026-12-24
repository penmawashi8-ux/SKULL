#include "ms.h"
/* 引数なし: 局面数を数える。 gen N: でたらめに進めた局面と指せる手の一覧を出す（verify.py が別のプログラムと比べる） */
static const char *PC = " PSGBRK";
static void fen(const Pos *p) {
  for (int r = 0; r < 5; r++) { int e = 0; for (int c = 0; c < 5; c++) { int x = p->b[r * 5 + c]; if (!x) { e++; continue; } if (e) printf("%d", e); e = 0; if (PR(x)) putchar('+'); putchar(PC[TY(x)] + (SD(x) ? 32 : 0)); } if (e) printf("%d", e); if (r < 4) putchar('/'); }
  putchar('['); for (int c = 0; c < 2; c++) for (int k = 1; k < 6; k++) for (int i = 0; i < p->h[c][k]; i++) putchar(PC[k] + (c ? 32 : 0)); printf("] %c", p->t ? 'b' : 'w');
}
static void usi(int m) { int f = m & 31, t = (m >> 5) & 31; if (f >= 25) printf("%c@", PC[f - 25]); else printf("%c%d", 'a' + f % 5, 5 - f / 5); printf("%c%d%s", 'a' + t % 5, 5 - t / 5, m >> 10 ? "+" : ""); }
int main(int ac, char **av) {
  init(); Pos p; start(&p);
  if (ac > 2) { if (ac > 3) rs += (u64)atoi(av[3]) * 0x9E3779B97F4A7C15ULL; int N = atoi(av[2]); for (int i = 0; i < N;) { start(&p); for (int k = 0; k < 200 && i < N; k++) { int l[256], n = legal(&p, l); fen(&p); printf("|%d|", incheck(&p)); for (int j = 0; j < n; j++) { usi(l[j]); putchar(' '); } putchar('\n'); i++; if (!n) break; mk(&p, l[rn(n)]); Pos q = p; refresh(&q); if (q.key != p.key || q.sc != p.sc) { puts("NG key"); return 1; } } } return 0; }
  for (int d = 1; d <= 6; d++) printf("%d手 %llu通り\n", d, (unsigned long long)perft(&p, d));
}
