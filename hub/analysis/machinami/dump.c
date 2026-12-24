#include "machi.h"
/* でたらめに打った対局を書き出す。crosscheck.cjs がゲーム本体で同じ手順をなぞって比べる */
int main(int ac, char **av) { init(); int G = atoi(av[1]); for (int g = 0; g < G; g++) { N = 5 + g % 3; St S; int8_t dk[64]; memset(&S, 0, sizeof S); u64 save = rs; deal(&S, 2 + g % 3); u64 after = rs; (void)save; (void)after;
    /* 配ったあとの山を復元: 山の残り + 場3枚(引いた逆順) + はじめの1枚 */
    int n = 0; for (int i = 0; i < S.nd; i++) dk[n++] = S.deck[i]; for (int i = 2; i >= 0; i--) dk[n++] = S.mk[i]; dk[n++] = S.b[(N / 2) * N + N / 2];
    printf("G %d %d", N, S.np); for (int i = 0; i < n; i++) printf(" %d", dk[i]); putchar('\n');
    while (ready(&S)) { Mv m[600]; int k = moves(&S, m); Mv x = pick(&S, rn(2), 1); int gn = gain(&S, x.s, x.t); printf("M %d %d %d %d %d\n", k, x.m, x.s, x.t, gn); put(&S, x); }
    printf("E %d", S.left); for (int i = 0; i < S.np; i++) printf(" %d", S.score[i]); putchar('\n'); } }
