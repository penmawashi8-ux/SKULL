int main(int ac, char **av) {
  init_masks();
  /* 物差しの調整用。何も渡さなければ本番の値 */
  { char *e; if ((e = getenv("W"))) sscanf(e, "%lf,%lf,%lf,%lf,%lf,%lf", &W1, &W2, &W3, &LAM, &PD, &SELF);
    if ((e = getenv("K"))) sscanf(e, "%d,%lf,%d", &KMIN, &KTH, &KMAX);
    if ((e = getenv("RULE"))) sscanf(e, "%d,%d,%d", &SAKE, &KOI2, &SEVEN2); }   /* 花見月見,こいこい返し,7点2倍 */
  const char *m = ac > 1 ? av[1] : "";
  int n = ac > 2 ? atoi(av[2]) : 100000;
  if (ac > 3) { rs ^= (uint64_t)atoll(av[3]) * 0x9E3779B97F4A7C15ULL; for (int i = 0; i < 20; i++) rnd(); }
  Pol R = { 0 }, N = { 1, KMIN, KTH, KMAX, 0 };
  Pol S = { 1, 99, 0, 0, 0 }, A = { 1, 1, 1e9, 9999, 0 };   /* 必ず勝負 / 必ずこいこい */
  if (!strcmp(m, "ktune")) {
    int km[] = { 1, 2, 3, 4, 5, 6 }; double kt[] = { .5, 1, 1.5, 2, 3 }; int kx[] = { 1, 3, 6, 10 };
    for (int a = 0; a < 6; a++) for (int b = 0; b < 5; b++) for (int c = 0; c < 4; c++) {
      Pol q = { 1, km[a], kt[b], kx[c], 0 }; char s[80]; sprintf(s, "%d,%.1f,%d", km[a], kt[b], kx[c]); show(s, match(q, S, n));
    }
  }
  /* 打ち方くらべ */
  if (!strcmp(m, "styles")) {
    show("ふつう 対 でたらめ", match(N, R, n));
    show("必ずこいこい 対 必ず勝負", match(A, S, n));
    show("見きわめる 対 必ず勝負", match(N, S, n));
    show("見きわめる 対 必ずこいこい", match(N, A, n));
    Pol H0 = { 1, 1, -1, 6, 0 }, H1 = { 1, 1, -2, 6, 0 }, H2 = { 1, 1, -1, 9999, 0 };
    show("目安（リーチ0・7点未満） 対 必ず勝負", match(H0, S, n));
    show("目安（リーチ1まで・7点未満） 対 必ず勝負", match(H1, S, n));
    show("目安（リーチ0・点は見ない） 対 必ず勝負", match(H2, S, n));
  }
  /* 親（先手）の有利と、上がり役・流れ・長さ */
  if (!strcmp(m, "base")) {
    double w[3] = {0}, pt = 0, ss = 0, len = 0, wp = 0; long yc[NY] = {0}, wins = 0, ko = 0, k7 = 0;
    for (int i = 0; i < n; i++) {
      G g; deal(&g, 0); Pol P[2] = { N, N }; int v = 0, p = 0;
      while (g.hand[g.turn]) { p = g.turn; v = step(&g, P); if (v) break; }
      if (v) { int q[NY]; int r = yaku(g.cap[p], q); wins++; wp += v; if (r >= 7) k7++; if (g.koi[p]) ko++; for (int y = 0; y < NY; y++) yc[y] += q[y] > 0; }
      len += g.sp; int d = v ? (p ? -v : v) : 0; w[v ? p : 2]++; pt += d; ss += (double)d * d;
    }
    double a = pt / n; printf("局 %d 親の勝ち %.2f%% 子の勝ち %.2f%% 流れ %.2f%% 親の平均 %+.3f点 ±%.3f\n", n, 100 * w[0] / n, 100 * w[1] / n, 100 * w[2] / n, a, 1.96 * sqrt((ss / n - a * a) / n));
    printf("決着までの手番 %.2f 上がりの平均 %.2f点 7点以上 %.2f%% こいこいしてから上がり %.2f%%\n", len / n, wp / wins, 100. * k7 / wins, 100. * ko / wins);
    for (int y = 0; y < NY; y++) printf("役 %s %.2f%%\n", YN[y], 100. * yc[y] / wins);
  }
  /* 決まりを変えると何が変わるか */
  if (!strcmp(m, "rules")) {
    struct { const char *n; int s, k, v; } V[] = { { "標準", 1, 1, 1 }, { "花見・月見なし", 0, 1, 1 }, { "こいこい返しなし", 1, 0, 1 }, { "7点2倍なし", 1, 1, 0 }, { "全部なし", 0, 0, 0 } };
    for (int j = 0; j < 5; j++) {
      SAKE = V[j].s; KOI2 = V[j].k; SEVEN2 = V[j].v; double w[3] = {0}, pt = 0, ss = 0, wp = 0; long ko = 0;
      for (int i = 0; i < n; i++) { G g; deal(&g, 0); Pol P[2] = { N, N }; int v = run(&g, P); w[v > 0 ? 0 : v < 0 ? 1 : 2]++; pt += v; ss += (double)v * v; wp += abs(v); if (g.koi[0] | g.koi[1]) ko++; }
      double a = pt / n; printf("%s 親 %.2f%% 子 %.2f%% 流れ %.2f%% 親の平均 %+.3f点 ±%.3f 上がりの平均 %.2f点 こいこいが出た局 %.2f%%\n", V[j].n, 100 * w[0] / n, 100 * w[1] / n, 100 * w[2] / n, a, 1.96 * sqrt((ss / n - a * a) / n), wp / (w[0] + w[1]), 100. * ko / n);
    }
  }
  /* 役ができた場面で、勝負とこいこいのどちらが得か。同じ局面から両方を最後まで打って差を取る */
  if (!strcmp(m, "koi")) {
    /* [残り手札 1..7][いまの点 0:1-2 1:3-6 2:7以上（2倍で14以上）][相手が「あと1枚」の役の数 0,1,2以上] */
    static double c[8][3][3], sv[8][3][3], kv[8][3][3], kk[8][3][3], win[8][3][3], lose[8][3][3], T[3][3][3];
    for (int i = 0; i < n; i++) {
      G g; deal(&g, i & 1); Pol P[2] = { N, N };
      while (g.hand[g.turn]) {
        int p = g.turn; Pol F[2] = { S, S }; G t = g;   /* まず「必ず勝負」で打って、役ができる手番かを見る */
        int v = step(&t, F);
        if (v && t.hand[p]) {
          int h = PC(t.hand[p]), b = v <= 2 ? 0 : v <= 6 ? 1 : 2, o = reach1(t.cap[p ^ 1], t.cap[p]); if (o > 2) o = 2;
          if (!t.koi[p ^ 1]) {
            G u = t; u.koi[p] = 1; u.base[p] = raw(u.cap[p]); u.turn ^= 1; int q = run(&u, P); if (p) q = -q;
            c[h][b][o]++; sv[h][b][o] += v; kv[h][b][o] += q; double d = q - v; kk[h][b][o] += d * d; T[b][o][0]++; T[b][o][1] += d; T[b][o][2] += d * d; win[h][b][o] += q > 0; lose[h][b][o] += q < 0;
          }
          break;
        }
        g = t; if (v) break;
      }
    }
    const char *bn[] = { "1-2点", "3-6点", "7点以上" }, *on[] = { "リーチ0", "リーチ1", "リーチ2以上" };
    for (int o = 0; o < 3; o++) for (int b = 0; b < 3; b++) { double k = T[b][o][0], d = T[b][o][1] / k; printf("合計 %s %s 件数 %.0f 差 %+.2f ±%.2f\n", on[o], bn[b], k, d, 1.96 * sqrt((T[b][o][2] / k - d * d) / k)); }
    for (int o = 0; o < 3; o++) for (int b = 0; b < 3; b++) for (int h = 7; h >= 1; h--) if (c[h][b][o] >= 200) {
      double k = c[h][b][o], d = (kv[h][b][o] - sv[h][b][o]) / k;
      printf("%s %s 残り%d枚 件数 %.0f 勝負 %.2f こいこい %.2f 差 %+.2f ±%.2f 上がれる %.1f%% 上がられる %.1f%%\n", on[o], bn[b], h, k, sv[h][b][o] / k, kv[h][b][o] / k, d, 1.96 * sqrt((kk[h][b][o] / k - d * d) / k), 100 * win[h][b][o] / k, 100 * lose[h][b][o] / k);
    }
  }
  /* 配られた手札に札 c があると、その局は平均で何点よくなるか */
  if (!strcmp(m, "cards")) {
    static double s1[48], n1[48], q1[48], w1[48];
    for (int i = 0; i < n; i++) {
      G g; deal(&g, i & 1); u64 h0 = g.hand[0], h1 = g.hand[1]; Pol P[2] = { N, N }; int v = run(&g, P);
      for (u64 h = h0; h; h &= h - 1) { int c = CTZ(h); n1[c]++; s1[c] += v; q1[c] += (double)v * v; w1[c] += v > 0; }
      for (u64 h = h1; h; h &= h - 1) { int c = CTZ(h); n1[c]++; s1[c] -= v; q1[c] += (double)v * v; w1[c] += v < 0; }
    }
    for (int c = 0; c < 48; c++) { double a = s1[c] / n1[c]; printf("札 %d 月 %d 種 %c 平均 %+.3f ±%.3f 勝ち %.2f%%\n", c, c / 4 + 1, KIND[c], a, 1.96 * sqrt((q1[c] / n1[c] - a * a) / n1[c]), 100 * w1[c] / n1[c]); }
  }
  /* 決まりの検算と、配りの確率（シミュレーション側。厳密値は exact.py） */
  if (!strcmp(m, "deal")) {
    long f4 = 0, h4 = 0, p4 = 0;
    for (int i = 0; i < n; i++) { uint8_t d[48]; for (int k = 0; k < 48; k++) d[k] = k; for (int k = 0; k < 8; k++) { int j = k + rn(48 - k); uint8_t t = d[k]; d[k] = d[j]; d[j] = t; } u64 h = 0; for (int k = 0; k < 8; k++) h |= B(d[k]); if (four(h)) f4++; if (pairs4(h)) p4++; (void)h4; }
    printf("8枚に同じ月が4枚 %.4f%% 同じ月2枚が4組 %.4f%% (%d回)\n", 100. * f4 / n, 100. * p4 / n, n);
  }
  /* 手順を流し込む（ゲーム本体との突き合わせ）。標準入力の書式は README */
  if (!strcmp(m, "replay")) {
    int gi, dl; long games = 0, steps = 0;
    while (scanf(" G %d %d", &gi, &dl) == 2) {
      G g; memset(&g, 0, sizeof g); g.turn = dl; int d;
      for (int i = 0; i < 48; i++) { if (scanf("%d", &d) != 1) return 1; if (i < 8) g.hand[0] |= B(d); else if (i < 16) g.hand[1] |= B(d); else if (i < 24) g.field |= B(d); else g.st[i - 24] = d; }
      games++; int c, f1, f2, k; char t[4]; int res = 0, end = 0;
      while (scanf(" %1s", t) == 1) {
        if (t[0] == 'G') { ungetc('G', stdin); break; }
        if (scanf("%d %d %d %d", &c, &f1, &f2, &k) != 4) return 1;
        int bf, bc = pickN(&g, &bf);
        int p = g.turn; if (!(g.hand[p] & B(c)) || end) { printf("NG 手札に無い札 局%d\n", gi); return 1; }
        g.hand[p] &= ~B(c); put(&g, c, f1); put(&g, g.st[g.sp++], f2); steps++;
        int r = raw(g.cap[p]), nw = r > g.base[p];
        if (nw != (k >= 0)) { printf("NG 役の有無 局%d\n", gi); return 1; }
        if (nw) { if (k == 1) { g.koi[p] = 1; g.base[p] = r; } else { res = payoff(r, g.koi[p ^ 1]); if (p) res = -res; end = 1; } }
        printf("S %d %d %d %llu %llu %llu %llu %llu %d\n", gi, bc, bf, (unsigned long long)g.hand[0], (unsigned long long)g.hand[1], (unsigned long long)g.cap[0], (unsigned long long)g.cap[1], (unsigned long long)g.field, res);
        g.turn ^= 1;
      }
    }
    fprintf(stderr, "局 %ld 手番 %ld\n", games, steps);
  }
  if (!strcmp(m, "mc")) { Pol M = { 2, 0, 0, 0, ac > 4 ? atoi(av[4]) : 30 }; show("つよい 対 ふつう", match(M, N, n)); }
  /* 物差しどうしの比較: いまの値の「ふつう」が、でたらめと基準に対して何点取るか */
  if (!strcmp(m, "vsbase")) {
    /* 基準は いまの本番の値。手番ごとに物差しを入れ替えて打つ */
    double cur[6] = { W1, W2, W3, LAM, PD, SELF }, bas[6] = { .30, .10, .03, .4, .55, .1 }; double S = 0, SS = 0;
    for (int i = 0; i < n; i++) {
      G g; deal(&g, i & 1); double sum = 0;
      for (int k = 0; k < 2; k++) {
        G t = g; if (k) { u64 h = t.hand[0]; t.hand[0] = t.hand[1]; t.hand[1] = h; t.turn ^= 1; }
        Pol P[2] = { N, N }; int v = 0;
        while (t.hand[t.turn]) { double *q = t.turn ? bas : cur; W1 = q[0]; W2 = q[1]; W3 = q[2]; LAM = q[3]; PD = q[4]; SELF = q[5]; int p = t.turn; v = step(&t, P); if (v) { if (p) v = -v; break; } }
        sum += v;
      }
      S += sum; SS += sum * sum;
    }
    double me = S / n / 2; printf("%s 平均 %+.3f ±%.3f\n", getenv("W") ? getenv("W") : "-", me, 1.96 * sqrt((SS / n - 4 * me * me) / n) / 2);
  }
  return 0;
}
