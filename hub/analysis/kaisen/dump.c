#include "ks.h"
/* 途中の盤と、置ける場所を数えた重みを書き出す（crosscheck.cjs 用） */
int main(void) { for (int g = 0; g < 1500; g++) { setn(g & 1 ? 10 : 8); APART = g >> 1 & 1; Side S; deploy(&S, 0); int k = 3 + rn(30); for (int i = 0; i < k; i++) { int l = 0; for (int f = 0; f < NF; f++) l += S.alive[f]; if (l < 2) break; fire(&S, aim(&S, 2 + rn(2))); } heat(&S); printf("%d %d", N, APART); for (int i = 0; i < N * N; i++) printf(" %d", S.view[i]); for (int f = 0; f < NF; f++) printf(" %d", S.alive[f]); for (int i = 0; i < N * N; i++) printf(" %.0f", S.view[i] ? 0 : H[i]); putchar('\n'); } }
