// 大富豪の盤と打ちかた。ルールは public/play/daifugo/index.html の初期設定（革命・8切り・♠3返し・スチールセブン・上がり流し、ジョーカー2枚）。
// しばり・階段は初期設定で切なので、マークは♠3と♦3だけ区別する。CPUもゲーム画面の写し。
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <random>
#include <vector>
#include <string>
#include <thread>
#include <atomic>
#include <mutex>
#include <algorithm>
#include <functional>
typedef std::mt19937 G; typedef unsigned char u8;
constexpr int R8 = 5, R7 = 4, RK = 10, RA = 11, R2 = 12, JK = 13;
struct Rule { bool rev = true, cut8 = true, steal = true, bind = false; int jokers = 2; };   // bind: 一度パスしたら、場が流れるまで出せない（このサイトは出せる）
static Rule RU;
struct Mv { int r = -1, c = 0, j = 0; int n() const { return c + j; } };   // 数字 r を c 枚＋ジョーカー j 枚。r=JK はジョーカー1枚。n()==0 はパス
struct St {
  u8 h[4][14], n[4], seen[14]; int np, cur, s3, fr, fc, last, pas, nf, fin[4]; bool rev;   // s3: ♠3を持つ人(-1なし)  fc: 場の枚数(0なし)
  int e(int r) const { return r == JK ? 13 : rev ? 12 - r : r; }
  bool al(int p) const { return n[p]; }
  int next(int p) const { for (int k = 1; k <= np; k++) { int q = (p + k) % np; if (al(q)) return q; } return p; }
  int alive() const { int k = 0; for (int p = 0; p < np; p++) k += al(p); return k; }
  void clear() { fc = 0; last = -1; pas = 0; }
  bool can(const Mv &m) const {
    if (!fc) return true; if (fr == JK) return m.r == 0 && m.n() == 1 && m.c == 1 && s3 == cur; return m.n() == fc && e(m.r) > e(fr); }
  // 戻り値 false で終わり
  bool pass() { pas |= 1 << cur; bool all = true; for (int i = 0; i < np; i++) if (al(i) && i != last && !(pas >> i & 1)) all = false;
    if (all) { int l = last >= 0 && al(last) ? last : next(cur); clear(); cur = l; return true; }
    cur = next(cur); while (RU.bind && (pas >> cur & 1 || cur == last)) cur = next(cur); return true; }
  bool play(const Mv &m, G &g) {
    int p = cur; bool s3used = fc && fr == JK; h[p][m.r] -= m.c; h[p][JK] -= m.j; n[p] -= m.n(); seen[m.r == JK ? JK : m.r] += m.c; seen[JK] += m.j;
    if (m.r == 0 && s3 == p) s3 = -2;   // 3を出すときは♠3から
    if (!RU.bind) pas = 0; fr = m.r; fc = m.n(); last = p; if (RU.rev && fc == 4) rev = !rev;
    bool out = !n[p]; if (out) fin[nf++] = p; if (alive() <= 1) { for (int q = 0; q < np; q++) if (al(q)) fin[nf++] = q; return false; }
    if (!out && RU.steal && m.r == R7) { int b = -1; for (int i = 0; i < np; i++) if (i != p && n[i] >= 2 && (b < 0 || n[i] < n[b])) b = i; if (b >= 0) { int k = g() % n[b], r = 0; while (k >= h[b][r]) k -= h[b][r++]; h[b][r]--; n[b]--; h[p][r]++; n[p]++; if (r == 0 && s3 == b && k == 0) s3 = p; } }
    if (s3used || (RU.cut8 && m.r == R8)) { clear(); cur = out ? next(p) : p; return true; }
    if (out) { clear(); cur = next(p); return true; }
    cur = next(p); while (RU.bind && pas >> cur & 1 && cur != p) cur = next(cur); if (cur == p) clear(); return true; }
  int rank(int p) const { for (int i = 0; i < nf; i++) if (fin[i] == p) return i + 1; return np; }
};
static void deal(St &s, int np, G &g) { memset(&s, 0, sizeof s); s.np = np; s.last = -1; s.s3 = -2; int N = 52 + RU.jokers, d[54]; for (int i = 0; i < N; i++) d[i] = i; for (int i = N - 1; i > 0; i--) std::swap(d[i], d[g() % (i + 1)]);
  for (int i = 0; i < N; i++) { int p = i % np; s.h[p][d[i] >= 52 ? JK : d[i] % 13]++; s.n[p]++; if (d[i] == 0) s.s3 = p; if (d[i] == 26) s.cur = p; } }

// 打ちかた。下の L1〜L3 は画面の「よわい・ふつう・つよい」
enum { L1 = 1, L2, L3, PAR, MC };
struct Pol { int kind;
  int at2 = 99, atA = 99, atJ = 3, at8 = 99;   // その札を（追いかけて）出してよい、手札の枚数の上限。99=出せるならすぐ出す
  int keep = 0;      // この強さより弱い札は、組を崩して出さない（0=いつでも崩す）
  int lead = 0;      // 親のとき 0=弱い札から 1=枚数の多い組から 2=強い札から 3=論文(2015)の式
  int split = 0;     // 親のとき、2・Aを1枚ずつ出す
  bool fin = false;  // 上がりが見えたら、返されない札から出す
  bool danger = true; int plays = 0; bool wild = false; int bal = 99; };   // bal: 「場を取れる札の数 >= 弱い組の数 - bal」になるまで強い札を残す
static int hit(const St &s, int p, int r, int k) { int c = 0; for (int q = 0; q < 13; q++) if (s.e(q) > s.e(r) && 4 - s.seen[q] - s.h[p][q] >= k) c++; return c; }   // 返せる数字の種類（ジョーカーは数えない）
static Mv cpu(const St &s, int lv, G &g) {
  int p = s.cur; Mv c[16]; int k = 0; const u8 *h = s.h[p];
  if (!s.fc) { for (int r = 0; r < 13; r++) if (h[r]) c[k++] = {r, h[r], 0}; if (!k) return {JK, 1, 0}; }
  else if (s.fr == JK) { if (s.s3 == p) c[k++] = {0, 1, 0}; }
  else { for (int r = 0; r < 13; r++) if (h[r] >= s.fc && s.e(r) > s.e(s.fr)) c[k++] = {r, s.fc, 0}; if (h[JK] && s.fc == 1 && s.n[p] <= 3) c[k++] = {JK, 1, 0}; }
  if (!k) return {}; if (lv == 1) return c[g() % k];
  std::sort(c, c + k, [&](const Mv &a, const Mv &b) { return s.e(a.r) < s.e(b.r); });
  if (lv == 2) { if (g() & 1) return c[0]; int m = k; if (m > 1 && c[m - 1].r == JK) m--; return c[g() % m]; }
  bool dg = false; for (int i = 0; i < s.np; i++) if (i != p && s.al(i) && s.n[i] <= 2) dg = true;
  if (dg && s.fc) for (int i = 0; i < k; i++) if (c[i].r != JK && !hit(s, p, c[i].r, c[i].c)) return c[i];
  return c[0];
}
static bool strong(const St &s, int r) { return r == JK || r == R8 && RU.cut8 || s.e(r) >= RA; }
static Mv par(const St &s, const Pol &w) {
  int p = s.cur, n = s.n[p]; const u8 *h = s.h[p]; if (s.fc && s.fr == JK) return s.s3 == p ? Mv{0, 1, 0} : Mv{};
  auto lim = [&](int r) { return r == JK ? w.atJ : r == R8 && RU.cut8 ? w.at8 : s.e(r) == R2 ? w.at2 : s.e(r) == RA ? w.atA : 99; };
  int top = 0, weak = 0; if (w.bal < 99 || w.fin) { for (int r = 0; r < 14; r++) if (h[r]) { if (strong(s, r) || !hit(s, p, r, h[r])) top += strong(s, r) ? h[r] : 1; else weak++; } }
  bool go = w.fin && weak <= 1;   // 弱い組が1つ以下 = あとは場を取れる札だけ
  bool dg = false; if (w.danger) for (int i = 0; i < s.np; i++) if (i != p && s.al(i) && s.n[i] <= 2) dg = true;
  if (!s.fc) {
    Mv b; int bv = -9999;
    for (int r = 0; r < 14; r++) if (h[r]) { bool st = strong(s, r); int c = r == JK || (w.split && st && !(h[r] == n)) ? 1 : h[r], v;
      if (w.lead == 2) v = s.e(r); else if (w.lead == 1) v = c * 20 - s.e(r); else if (w.lead == 3) { int sm = 0; for (int q = 0; q < 13; q++) if (h[q] == h[r]) sm++; v = 14 - s.e(r) + 2 * sm - (st ? 40 : 0); } else v = -s.e(r);
      if (w.lead != 2 && w.split && st) v -= 40; if (r == JK) v -= 60; if (go) v = st || !hit(s, p, r, c) ? 100 - s.e(r) : -100; if (c == n) v = 9999;
      if (v > bv) bv = v, b = {r, c, 0}; }
    return b;
  }
  Mv b; int be = 99; for (int r = 0; r < 13; r++) if (h[r] >= s.fc && s.e(r) > s.e(s.fr)) { if (h[r] > s.fc && s.e(r) < w.keep && r != R8 && !dg) continue; if (n > s.fc && !dg && !go) { if (n > lim(r)) continue; if (w.bal < 99 && strong(s, r) && top < weak - w.bal) continue; }
      int v = s.e(r) - ((dg || go) && !hit(s, p, r, s.fc) ? 50 : 0); if (v < be) be = v, b = {r, s.fc, 0}; }   // 誰かが残り2枚以下・上がりが見えたら、返されない札を優先
  if (b.r < 0 && h[JK] && s.fc == 1 && (n <= w.atJ || go || (w.bal < 99 && top >= weak - w.bal))) b = {JK, 1, 0};
  if (b.r < 0 && w.wild && h[JK] && s.fc >= 2 && (n <= w.atJ || go)) for (int r = 0; r < 13; r++) if (h[r] && h[r] < s.fc && h[r] + h[JK] >= s.fc && s.e(r) > s.e(s.fr) && s.e(r) < be) be = s.e(r), b = {r, h[r], s.fc - h[r]};
  return b;
}
static Mv pick(const St &s, const Pol &w, G &g);
static void run(St &s, const Pol *w, G &g) { for (;;) { Mv m = pick(s, w[s.cur], g); if (!m.n()) s.pass(); else if (!s.play(m, g)) return; } }
static Pol osusume() { Pol p{PAR}; p.keep = 11; p.atJ = 6; p.fin = true; return p; }   // おすすめ: K以下の組は崩さない・ジョーカーは手札6枚以下から・上がりが見えたら返されない札から
static Pol BASE = osusume();   // 読みの中で使う打ちかた
static int all(const St &s, Mv *o) { int p = s.cur, k = 0; const u8 *h = s.h[p]; for (int r = 0; r < 13; r++) for (int c = 1; c <= h[r]; c++) for (int j = 0; j <= h[JK] && c + j <= 4; j++) { Mv m{r, c, j}; if (s.can(m)) o[k++] = m; } if (h[JK] && (!s.fc || (s.fc == 1 && s.fr != JK))) o[k++] = {JK, 1, 0}; if (s.fc) o[k++] = {}; return k; }
static void redeal(St &x, int me, G &g) { u8 d[54]; int k = 0; for (int p = 0; p < x.np; p++) if (p != me) { for (int r = 0; r < 14; r++) for (int i = 0; i < x.h[p][r]; i++) d[k++] = r == 0 && i == 0 && x.s3 == p ? 14 : r; memset(x.h[p], 0, 14); } for (int i = k - 1; i > 0; i--) std::swap(d[i], d[g() % (i + 1)]); int q = 0; for (int p = 0; p < x.np; p++) if (p != me) for (int i = 0; i < x.n[p]; i++) { int r = d[q++]; if (r == 14) x.s3 = p, r = 0; x.h[p][r]++; } }
static Mv pick(const St &s, const Pol &w, G &g) {
  if (w.kind <= L3) return cpu(s, w.kind, g); if (w.kind == PAR) return par(s, w);
  Mv o[200]; int k = all(s, o), me = s.cur; if (k == 1) return o[0]; std::vector<double> v(k, 0); Pol z[4] = {BASE, BASE, BASE, BASE};
  int T = w.plays; for (int t = 0; t < T; t++) { St y = s; redeal(y, me, g); for (int i = 0; i < k; i++) { St x = y; if (!o[i].n()) x.pass(); else if (!x.play(o[i], g)) { v[i] += x.rank(me); continue; } run(x, z, g); v[i] += x.rank(me); } }
  return o[std::min_element(v.begin(), v.end()) - v.begin()];
}
static int TH() { const char *e = getenv("TH"); return e ? atoi(e) : 4; }
static void par_(int n, const std::function<void(int)> &f) { std::atomic<int> nx{0}; std::vector<std::thread> t; for (int i = 0; i < TH(); i++) t.emplace_back([&] { for (int k; (k = nx++) < n;) f(k); }); for (auto &x : t) x.join(); }
struct Acc { double r = 0, r2 = 0, w = 0, l = 0; long n = 0; void add(int k, int np) { r += k; r2 += k * k; w += k == 1; l += k == np; n++; } void mg(const Acc &a) { r += a.r; r2 += a.r2; w += a.w; l += a.l; n += a.n; } double m() const { return r / n; } double se() const { return std::sqrt((r2 / n - m() * m()) / n); } };
