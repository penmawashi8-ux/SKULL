// 先手（黒）が必ず勝てるかを、証明数探索（df-pn）で調べる。黒の候補は絞るが、白の受けは全部調べる。
// ./solve 秒 マス... （マスは黒白交互に置いた手。行*S+列）
#include "gomo.hpp"
struct E { U k; u32 pn, dn; int mv; }; constexpr u32 INF = 100000000;
static E *T; static U MASK; static double END; static long nodes = 0;
static double now() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
static E *find(U k) { E *e = &T[k & MASK & ~3ULL]; for (int i = 0; i < 4; i++) if (e[i].k == k) return e + i; return nullptr; }
static void store(U k, u32 pn, u32 dn, int mv = -1) { E *e = &T[k & MASK & ~3ULL], *w = e; for (int i = 0; i < 4; i++) { if (e[i].k == k) { w = e + i; break; } if (!e[i].k) { w = e + i; break; } auto wt = [](E *x) { return x->pn == 0 ? 4000000000u : x->dn == 0 ? 3000000000u : x->pn + x->dn; }; if (wt(e + i) < wt(w)) w = e + i; } *w = {k, pn, dn, mv}; }
static Pos P; static VCF V; static int KMAX = 14; static int RB = 20000, DMAX = 32, DW = 1; static u32 QP = 30;   // QP: おどしでない手の重み
static U key(int p) { return P.key() ^ (p ? 0x5851F42D4C957F2DULL : 0); }
// 局面を調べる。戻り: 0=未定 1=黒の勝ち -1=黒は勝てない（この読みの範囲で）。mv に手の候補
static int SYM[8][NN];   // SYM[k][代表の向きでのマス] = 今の向きでのマス
static int fwd(int m, int k) { int a = m / S, b = m % S; if (k & 1) a = S - 1 - a; if (k & 2) b = S - 1 - b; if (k & 4) std::swap(a, b); return a * S + b; }
static int canon(int m) { U r = P.key(); for (int k = 0; k < 8; k++) if (P.h[k] == r) return fwd(m, k); return m; }
static int expand(int p, std::vector<int> &mv, bool want) {
  mv.clear(); int f[2]; int me = p, op = 1 - p; const int win = p == 0 ? 1 : -1;
  if (P.mx(me) >= V5) return win; int k = P.five(op, f); if (k > 1) return -win; if (k == 1) { mv.push_back(f[0]); return 0; }
  if (P.n == NN) return -1; if (P.n >= DMAX && p == 0) return V.win(P, 0) ? 1 : -1;   // 深すぎる所は「見つからない」とする
  if (V.win(P, me)) return win;
  static thread_local int ln[128]; int L = 0; bool th = V.win(P, op); if (th) { L = V.len; memcpy(ln, V.line, sizeof(int) * L); }
  if (p == 1) {
    if (!th) { for (int i = 0; i < NN; i++) if (!P.b[i]) mv.push_back(i); if (want) std::sort(mv.begin(), mv.end(), [](int a, int b) { return P.v[0][a] + P.v[1][a] > P.v[0][b] + P.v[1][b]; }); return 0; }
    for (int w = 0; w < NN; w++) if (!P.b[w]) { P.put(w, 1); bool r = V.replay(P, 0, ln, L); P.undo(w, 1); if (!r) mv.push_back(w); }
    return mv.empty() ? 1 : 0;
  }
  std::vector<std::pair<long, int>> c;
  for (int i = 0; i < NN; i++) if (!P.b[i]) {
    if (th && P.v[0][i] < V4) { P.put(i, 0); bool r = V.replay(P, 1, ln, L); P.undo(i, 0); if (r) continue; }
    long s = 0; for (int e = 0; e < 2; e++) { u32 x = P.v[e][i]; long y = ((x >> 16) & 15) * 600 + ((x >> 8) & 15) * 500 + ((x >> 4) & 15) * 60 + (x & 15) * 10; if (((x >> 8) & 15) + ((x >> 16) & 15) >= 2) y += 3000; s += e ? y * 2 / 3 : y; }
    if (s) c.push_back({-s, i});
  }
  std::sort(c.begin(), c.end()); if ((int)c.size() > KMAX) c.resize(KMAX); for (auto &x : c) mv.push_back(x.second);
  return mv.empty() ? -1 : 0;
}
// 少しだけちがう局面（ちがいのハッシュが w）での勝ち手順が表にあれば、今の局面でそのままたどる。たどれたら黒の勝ち
static int budget; static std::vector<U> tried(1 << 22);
static U baseKey(const U *w) { U m = ~0ULL; for (int k = 0; k < 8; k++) m = std::min(m, P.h[k] ^ w[k]); return m; }
static bool rp(int p, const U *w) {
  if (--budget < 0) return false; nodes++; U k = key(p); if (E *e = find(k)) { if (e->pn == 0) return true; if (e->dn == 0) return false; }
  int f[2]; bool ok = false; int m = -1;
  if (p == 0) {
    if (P.mx(0) >= V5) return true; int q = P.five(1, f); if (q > 1) return false;
    if (V.win(P, 0)) ok = true;
    else { if (q == 1) m = f[0]; else { E *e = find(baseKey(w)); if (!e || e->pn || e->mv < 0) return false; m = e->mv; }
      if (q != 1) { // 表の手は対称形のどれかなので、向きを合わせる
        U bk = baseKey(w); int g = 0; for (int j = 0; j < 8; j++) if ((P.h[j] ^ w[j]) == bk) { g = j; break; } m = SYM[g][m]; }
      if (P.b[m]) return false; P.put(m, 0); ok = rp(1, w); P.undo(m, 0); }
  } else {
    if (P.mx(1) >= V5) return false; int q = P.five(0, f); if (q > 1) ok = true;
    else if (q == 1) { P.put(f[0], 1); ok = rp(0, w); P.undo(f[0], 1); }
    else { if (V.win(P, 1)) return false;
      if (!V.win(P, 0)) {   // おどしでない手のあと。もとの局面で全部の返しに勝てていたときだけ、たどる
        E *e = find(baseKey(w) ^ 0x5851F42D4C957F2DULL); if (!e || e->pn) return false; ok = true; std::vector<std::pair<long, int>> o; for (int i = 0; i < NN; i++) if (!P.b[i]) o.push_back({-(long)(P.v[0][i] + P.v[1][i]), i}); std::sort(o.begin(), o.end());
        for (auto &x : o) { P.put(x.second, 1); ok = rp(0, w); P.undo(x.second, 1); if (!ok) return false; }
        store(k, 0, INF); return true;
      }
      int L = V.len; std::vector<int> ln(V.line, V.line + L); ok = true;
      for (int i = 0; i < NN && ok; i++) if (!P.b[i]) { P.put(i, 1); if (!V.replay(P, 0, ln.data(), L)) ok = rp(0, w); P.undo(i, 1); } }
  }
  if (ok) store(k, 0, INF, m < 0 ? -1 : canon(m)); return ok;
}
static void leaf(int p, u32 &pn, u32 &dn) { U k = key(p); if (E *e = find(k)) { pn = e->pn; dn = e->dn; return; } nodes++; std::vector<int> mv; int r = expand(p, mv, false); if (r) { pn = r > 0 ? 0 : INF; dn = r > 0 ? INF : 0; } else if (p == 0) { pn = (mv.size() == 1 ? 1 : 2) + P.n * DW; dn = mv.size(); } else { int n = mv.size(); pn = (n > 40 ? QP + 2 : n) + P.n * DW; dn = n > 40 ? 3 : 1; } store(k, pn, dn); }
static void stuck(int w, u32 a, u32 b, u32 c, u32 d) { static int n = 0; if (now() < END && n++ < 5) fprintf(stderr, "空回り %d しきい値 %u %u 値 %u %u 石 %d\n", w, a, b, c, d, P.n); }
static void mid(int p, u32 tp, u32 td) {
  U k = key(p); std::vector<int> mv; int r = expand(p, mv, true); if (r) { store(k, r > 0 ? 0 : INF, r > 0 ? INF : 0); return; }
  bool quiet = p == 1 && mv.size() > 40 && P.mx(0) < V5;
  if (quiet) {   // おどしでない手: まず白がパスしたら勝てるかを見る。勝てないなら、その手は使わない
    U k0 = key(0);
    for (;;) { u32 a, b; leaf(0, a, b); if (a == 0) break; if (b == 0 || a >= INF) { store(k, INF, 0); return; } if (a + QP >= tp || b >= td || now() > END) { store(k, std::min(a + QP, INF), b); return; } mid(0, tp - QP, td); u32 a2, b2; leaf(0, a2, b2); if (a2 == a && b2 == b) stuck(1, tp, td, a, b); }
    (void)k0; std::vector<int> rest; std::vector<U> seen;
    for (int w : mv) { P.put(w, 1); U q = key(0); bool dup = std::find(seen.begin(), seen.end(), q) != seen.end(); bool done = dup; if (!dup) { seen.push_back(q); E *e = find(q); done = e && e->pn == 0; if (!done && !(e && e->dn == 0) && tried[q & (tried.size() - 1)] != q) { budget = RB; done = rp(0, Z[1][w]); if (!done) tried[q & (tried.size() - 1)] = q; } } P.undo(w, 1); if (!done) rest.push_back(w); }
    mv = rest; if (mv.empty()) { store(k, 0, INF); return; }
  }
  int n = mv.size(); std::vector<u32> a(n), b(n); for (int i = 0; i < n; i++) { P.put(mv[i], p); leaf(1 - p, a[i], b[i]); P.undo(mv[i], p); }
  for (;;) {   // 黒番: pn=最小, dn=和。白番: pn=最大+残り, dn=最小
    u32 pn, dn, s2 = INF; int bi = -1;
    if (p == 0) { pn = INF; U sum = 0; for (int i = 0; i < n; i++) { if (a[i] < pn || bi < 0) { s2 = bi < 0 ? INF : pn; pn = a[i]; bi = i; } else s2 = std::min(s2, a[i]); if (b[i] < INF) sum += b[i]; else if (a[i] == 0) sum = INF; } dn = std::min<U>(sum, INF); if (pn == 0) dn = INF; else if (pn >= INF) dn = 0; }
    else { dn = INF; u32 m = 0, cnt = 0; bool dead = false; for (int i = 0; i < n; i++) { if (b[i] < dn || bi < 0) { s2 = bi < 0 ? INF : dn; dn = b[i]; bi = i; } else s2 = std::min(s2, b[i]); if (a[i] >= INF) dead = true; else if (a[i]) { cnt++; m = std::max(m, a[i]); } } pn = dead ? INF : cnt ? m + (cnt - 1) : 0; if (dead || dn == 0) pn = INF, dn = 0; }
    if (pn >= tp || dn >= td || pn == 0 || dn == 0 || now() > END) { store(k, pn, dn, p == 0 && pn == 0 ? canon(mv[bi]) : -1); return; }
    u32 cp, cd;
    if (p == 0) { cp = std::min<U>(tp, (U)s2 + 1 + s2 / 4); cd = td - dn + b[bi]; } else { cd = std::min<U>(td, (U)s2 + 1 + s2 / 4); cp = tp - pn + a[bi]; }
    P.put(mv[bi], p); u32 oa = a[bi], ob = b[bi]; mid(1 - p, std::min(cp, INF), std::min(cd, INF)); leaf(1 - p, a[bi], b[bi]); if (oa == a[bi] && ob == b[bi]) stuck(2 + p, cp, cd, oa, ob); P.undo(mv[bi], p);
    if (p == 1 && a[bi] == 0) for (int i = 0; i < n; i++) if (a[i] && b[i]) {   // 解けた受けの勝ち手順を、残りの受けにもためす
      U d[8]; for (int q = 0; q < 8; q++) d[q] = Z[1][mv[i]][q] ^ Z[1][mv[bi]][q];
      P.put(mv[i], 1); budget = RB / 4; if (rp(0, d)) a[i] = 0, b[i] = INF; else { budget = 0; } P.undo(mv[i], 1); }
  }
}
// 解けた局面から、黒の手の表を書き出す。四の連続だけで勝てる局面は書かない（check.cpp が自分で読む）
#include <unordered_set>
static std::unordered_set<U> walked; static FILE *OUT; static long miss = 0; static bool okay = true;
static void walk(int p) {
  if (!okay) return; int f[2]; U k = key(p); if (!walked.insert(k).second) return;
  if (p == 0) {
    if (P.mx(0) >= V5) return; int q = P.five(1, f), m; if (q == 1 && !V.win(P, 0)) m = f[0]; else if (V.win(P, 0)) return;
    else { E *e = find(k); if ((!e || e->mv < 0) && V.win(P, 0, 100000)) return;   // 向きによって読む順がちがい、上限にかかることがある
      if (!e || e->pn || e->mv < 0) { miss++; store(k, 1, 1); END = now() + 300; mid(0, INF, INF); e = find(k); if (!e || e->pn || e->mv < 0) { okay = false; return; } }
      int g = 0; for (int j = 0; j < 8; j++) if (P.h[j] == P.key()) { g = j; break; } m = SYM[g][e->mv]; }
    if (P.b[m]) { okay = false; return; } u8 b[NN + 1]; memcpy(b, P.b, NN); b[NN] = m; fwrite(b, 1, NN + 1, OUT); P.put(m, 0); walk(1); P.undo(m, 0); return;
  }
  if (P.five(0, f) == 1) { P.put(f[0], 1); walk(0); P.undo(f[0], 1); return; } if (P.five(0, f) > 1) return;
  for (int i = 0; i < NN; i++) if (!P.b[i]) { P.put(i, 1); walk(0); P.undo(i, 1); }
}
static bool dump(const char *fn) { OUT = fopen(fn, "wb"); walked.clear(); okay = true; miss = 0; walk(0); long n = ftell(OUT) / (NN + 1); fclose(OUT); printf("  手順 %s 黒の手 %ld 局面 %ld 解き直し %ld %s\n", fn, n, (long)walked.size(), miss, okay ? "" : "書き出し失敗"); if (!okay) remove(fn); return okay; }
int main(int c, char **v) {
  init(); for (int k = 0; k < 8; k++) for (int m = 0; m < NN; m++) SYM[k][fwd(m, k)] = m; END = now() + atof(v[1]); int bits = getenv("BITS") ? atoi(getenv("BITS")) : 27; if (getenv("KMAX")) KMAX = atoi(getenv("KMAX")); if (getenv("RB")) RB = atoi(getenv("RB")); if (getenv("DMAX")) DMAX = atoi(getenv("DMAX")); if (getenv("DW")) DW = atoi(getenv("DW")); if (getenv("VL")) VL = atoi(getenv("VL")); if (getenv("QP")) QP = atoi(getenv("QP")); T = (E *)calloc(1ULL << bits, sizeof(E)); MASK = (1ULL << bits) - 1;
  if (getenv("CAND")) { P.clear(); int p = 0; for (int i = 2; i < c; i++) { P.put(atoi(v[i]), p); p ^= 1; } std::vector<int> m; expand(0, m, true); for (int x : m) printf("%d ", x); puts(""); fflush(stdout); _exit(0); }
  if (getenv("ALL")) {   // ALL=秒: 並べた局面（白番）のあと、白の全部の返しを1つずつ解く。PART=i/n で分担
    double lim = atof(getenv("ALL")); int pi = 0, pn = 1; if (getenv("PART")) sscanf(getenv("PART"), "%d/%d", &pi, &pn); P.clear(); int p = 0; for (int i = 2; i < c; i++) { P.put(atoi(v[i]), p); p ^= 1; }
    std::vector<std::pair<long, int>> ws; std::vector<U> seen; for (int w = 0; w < NN; w++) if (!P.b[w]) { P.put(w, 1); U q = key(0); P.undo(w, 1); if (std::find(seen.begin(), seen.end(), q) != seen.end()) continue; seen.push_back(q); ws.push_back({P.v[0][w] + P.v[1][w], w}); }
    std::sort(ws.begin(), ws.end()); int ok = 0, tot = 0; std::vector<int> left; double t0 = now(); { END = now() + lim * 4; mid(0, INF, INF); E *e = find(key(0)); printf("白がパスしたら %s %.1f秒\n", e && e->pn == 0 ? "黒の勝ち" : "未定", now() - t0); if (getenv("NEEDPASS") && !(e && e->pn == 0)) { puts("白の返し 0 のうち 0 を解いた"); fflush(stdout); _exit(0); } }
    if (getenv("TAIL")) { int t = atoi(getenv("TAIL")); if ((int)ws.size() > t) ws.erase(ws.begin(), ws.end() - t); std::reverse(ws.begin(), ws.end()); }   // 急所に近い返しだけ
    for (size_t j = pi; j < ws.size(); j += pn) { int w = ws[j].second; P.put(w, 1); budget = RB; if (!rp(0, Z[1][w])) { END = now() + lim; mid(0, INF, INF); } E *e = find(key(0)); tot++; bool won = e && e->pn == 0; if (won && getenv("DUMP")) { char fn[300]; snprintf(fn, 300, "%s_%d", getenv("DUMP"), w); won = dump(fn); } if (won) ok++; else left.push_back(w); printf("%d,%d %s %.0f秒\n", w / S, w % S, won ? "黒の勝ち" : "未定", now() - t0); fflush(stdout); P.undo(w, 1); }
    printf("白の返し %d のうち %d を解いた %.1f秒 残り", tot, ok, now() - t0); for (int w : left) printf(" %d,%d", w / S, w % S); puts(""); fflush(stdout); _exit(0);
  }
  P.clear(); int p = 0; for (int i = 2; i < c; i++) { P.put(atoi(v[i]), p); p ^= 1; } double t = now(); mid(p, INF, INF); E *e = find(key(p));
  printf("%dx%d", S, S); for (int i = 2; i < c; i++) printf(" %d,%d", atoi(v[i]) / S, atoi(v[i]) % S); printf("  %s pn %u dn %u  局面 %ld  %.1f秒\n", !e ? "?" : e->pn == 0 ? "黒の勝ち" : e->dn == 0 ? "見つからない" : "未定", e ? e->pn : 0, e ? e->dn : 0, nodes, now() - t); if (e && e->pn == 0 && getenv("DUMP") && p == 0) dump(getenv("DUMP")); fflush(stdout); _exit(0);
}
