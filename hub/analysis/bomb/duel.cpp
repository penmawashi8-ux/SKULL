// BOMB 2人戦を、終わりのほうから順に解く（CFR+）。 duel 反復回数
// 手札は枚数だけが相手に見える（ゲームの画面と同じ）。爆弾を失ったかどうかは、本人しか知らない。
// 近似: ラウンドの始めの「相手が爆弾を持っている確率」は、残り枚数/4 とする（前のラウンドで見えたことは使わない）。
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <algorithm>
#include <future>
#include <atomic>
#include <string>
using namespace std;
const int NT = 6;            // 0=爆弾を失っている 1=爆弾は手の中 2..5=山の下から1..4枚目
typedef double Vec[NT];
struct St { int n[2], w[2], s; };        // 手札の枚数・勝ち点・始める人。席0が先
double V[5][5][2][2][2][2][2];           // 席0が優勝する確率。最後の2つは、それぞれが爆弾を持っているか
double val(const St& t, int h0, int h1) { if (t.w[0] >= 2 || !t.n[1]) return 1; if (t.w[1] >= 2 || !t.n[0]) return 0; return V[t.n[0]][t.n[1]][t.w[0]][t.w[1]][t.s][h0][h1]; }
double mean(const St& t) { double v = 0; for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) v += (a ? t.n[0] : 4 - t.n[0]) * (b ? t.n[1] : 4 - t.n[1]) / 16.0 * val(t, a, b); return v; }
struct Node { int kind, c[2], p, bid, last; vector<int> ch, act; vector<double> reg, sum; };  // kind 0=置く段 1=宣言 2=めくる。act: -1りんご -2爆弾 0降りる n宣言
struct Round {
  St t; vector<Node> n; double suc[2][2][2], fail[2][2][2]; double wt = 0; Vec pri[2];
  bool legal(const Node& x, int ty, int a) const { int p = x.p, c = x.c[p]; if (a == -1) return c - (ty > 1) < t.n[p] - (ty > 0); if (a == -2) return ty == 1; return true; }
  int add(int kind, int c0, int c1, int p, int bid, int last) {
    int id = n.size(); n.push_back({}); { Node& x = n[id]; x.kind = kind; x.c[0] = c0; x.c[1] = c1; x.p = p; x.bid = bid; x.last = last; } if (kind == 2) return id;
    vector<int> ch, act; int T = c0 + c1; int c[2] = {c0, c1};
    if (kind == 0) { int d[2] = {c0, c1}; d[p]++; int q = 1 - p; int k; if (d[q] < t.n[q]) k = add(0, d[0], d[1], q, 0, -1); else if (d[p] < t.n[p]) k = add(0, d[0], d[1], p, 0, -1); else k = add(1, d[0], d[1], 0, 0, -1); act = {-1, -2}; ch = {k, k}; }
    if (kind == 1 && last >= 0) act.push_back(0), ch.push_back(add(2, c0, c1, last, bid, last));
    if (kind == 1 || (c[0] && c[1])) for (int b = bid + 1; b <= T; b++) act.push_back(b), ch.push_back(b == T ? add(2, c0, c1, p, b, p) : add(1, c0, c1, 1 - p, b, p));
    Node& x = n[id]; x.ch = ch; x.act = act; x.reg.assign(ch.size() * NT, 0); x.sum = x.reg; return id;
  }
  Round(const St& s) : t(s) {
    for (int p = 0; p < 2; p++) { memset(pri[p], 0, sizeof(Vec)); pri[p][1] = t.n[p] / 4.0; pri[p][0] = 1 - pri[p][1]; St u = t; u.w[p]++; u.s = p; St d = t; d.n[p]--; d.s = d.n[p] ? p : 1 - p;
      for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) { suc[p][a][b] = val(u, a, b); int h = p ? b : a; double k = p ? val(d, a, 0) : val(d, 0, b); fail[p][a][b] = h ? (k + (t.n[p] - 1) * val(d, a, b)) / t.n[p] : k; } }
    add(0, 0, 0, t.s, 0, -1); }
  // 宣言した人 p の成否
  static bool ok(int own, int ob, int oth, int xb, int bid) { ob = max(0, ob - 1); xb = max(0, xb - 1); int k = min(bid, own); if (ob && ob > own - k) return false; int r = bid - k; return !(xb && xb > oth - r && r > 0); }
  void strat(const Node& x, int ty, double* o, bool avg) const { int A = x.act.size(); double s = 0; int L = 0; const vector<double>& v = avg ? x.sum : x.reg; for (int a = 0; a < A; a++) { bool l = legal(x, ty, x.act[a]); L += l; o[a] = l ? max(0.0, v[a * NT + ty]) : 0; s += o[a]; } for (int a = 0; a < A; a++) o[a] = s > 0 ? o[a] / s : legal(x, ty, x.act[a]) && L ? 1.0 / L : 0; }
  int nty(int ty, int a, int c) const { return a == -2 ? c + 2 : ty; }
  // me から見た価値（相手の到達確率 ro で重みづけ）。mode 0=学習 1=平均戦略 2=最善応答
  void go(int id, int me, const Vec& rm, const Vec& ro, Vec& out, int mode) {
    Node& x = n[id]; memset(out, 0, sizeof(Vec));
    if (x.kind == 2) { int p = x.p, q = 1 - p; for (int i = 0; i < NT; i++) for (int j = 0; j < NT; j++) if (ro[j] > 0) { bool k = p == me ? ok(x.c[p], i, x.c[q], j, x.bid) : ok(x.c[p], j, x.c[q], i, x.bid); int a = me ? j > 0 : i > 0, b = me ? i > 0 : j > 0; double v = k ? suc[p][a][b] : fail[p][a][b]; out[i] += ro[j] * (me ? 1 - v : v); } return; }
    int A = x.act.size(), c = x.c[x.p]; double st[NT][16];
    if (x.p != me) { for (int i = 0; i < NT; i++) strat(x, i, st[i], mode > 0); int a0 = 0; if (x.kind == 0) { Vec r = {}; for (int i = 0; i < NT; i++) for (int a = 0; a < 2; a++) if (st[i][a] > 0) r[nty(i, x.act[a], c)] += ro[i] * st[i][a]; Vec o; go(x.ch[0], me, rm, r, o, mode); for (int i = 0; i < NT; i++) out[i] += o[i]; a0 = 2; } for (int a = a0; a < A; a++) { Vec r, o; double s = 0; for (int i = 0; i < NT; i++) s += r[i] = ro[i] * st[i][a]; if (s <= 0) continue; go(x.ch[a], me, rm, r, o, mode); for (int i = 0; i < NT; i++) out[i] += o[i]; } return; }
    for (int i = 0; i < NT; i++) strat(x, i, st[i], mode == 1); double q[16][NT]; int a0 = 0;
    if (x.kind == 0) { Vec r = {}, o; for (int i = 0; i < NT; i++) for (int a = 0; a < 2; a++) if (st[i][a] > 0) r[nty(i, x.act[a], c)] += rm[i] * st[i][a]; go(x.ch[0], me, r, ro, o, mode); for (int i = 0; i < NT; i++) for (int a = 0; a < 2; a++) { int j = nty(i, x.act[a], c); q[a][i] = j < NT ? o[j] : 0; } a0 = 2; }
    for (int a = a0; a < A; a++) { Vec r, o; for (int i = 0; i < NT; i++) r[i] = rm[i] * st[i][a]; go(x.ch[a], me, r, ro, o, mode); for (int i = 0; i < NT; i++) q[a][i] = o[i]; }
    for (int i = 0; i < NT; i++) { double v = 0, b = -1; for (int a = 0; a < A; a++) if (legal(x, i, x.act[a])) v += st[i][a] * q[a][i], b = max(b, q[a][i]); if (b < 0) { out[i] = 0; continue; } out[i] = mode == 2 ? b : v; if (!mode) for (int a = 0; a < A; a++) if (legal(x, i, x.act[a])) { double& r = x.reg[a * NT + i]; r = max(0.0, r + q[a][i] - v); x.sum[a * NT + i] += wt * rm[i] * st[i][a]; } }
  }
  double value(int me, int mode) { Vec o; go(0, me, pri[me], pri[1 - me], o, mode); return o[0] * pri[me][0] + o[1] * pri[me][1]; }
  double gap; double solve(int I) { for (int i = 1; i <= I; i++) { wt = i; value(0, 0); value(1, 0); } double b0 = value(0, 2), b1 = value(1, 2); gap = b0 + b1 - 1; return value(0, 1); }
  void store() { for (int b = 0; b < 2; b++) { Vec e = {}, o; e[b] = 1; go(0, 0, pri[0], e, o, 1); for (int a = 0; a < 2; a++) V[t.n[0]][t.n[1]][t.w[0]][t.w[1]][t.s][a][b] = o[a]; } }
};
double worst = 0, tot = 0; int cnt = 0;
void table(int I) {
  vector<vector<St>> L(100);
  for (int f = 1; f < 5; f++) for (int g = 1; g < 5; g++) for (int w = 0; w < 2; w++) for (int z = 0; z < 2; z++) for (int s = 0; s < 2; s++) L[(2 - w - z) * 10 + f + g].push_back({{f, g}, {w, z}, s});
  for (auto& l : L) { if (l.empty()) continue; atomic<int> k{0}; vector<double> g(l.size()); future<void> F[4]; for (auto& x : F) x = async(launch::async, [&] { for (int i; (i = k++) < (int)l.size();) { Round r(l[i]); r.solve(I); g[i] = r.gap; r.store(); } }); for (auto& x : F) x.get(); for (double x : g) worst = max(worst, x), tot += x, cnt++; }
}
#ifndef LIB
int main(int c, char** v) {
  int I = atoi(v[1]); table(I);
  printf("局面 %d すき 最大 %.5f 平均 %.5f\n", cnt, worst, tot / cnt); puts("");
  for (int st = 0; st < 2; st++) for (int w = 0; w < 2; w++) for (int z = 0; z < 2; z++) for (int f = 4; f; f--) { printf("勝ち点 %d-%d 始める人 %d 自分%d枚 相手4〜1枚:", w, z, st, f); for (int g = 4; g; g--) printf(" %.1f", 100 * mean({{f, g}, {w, z}, st})); puts(""); }
  // 手札4枚どうしで、勝ち点ごとの1枚目と宣言（席0が始める）
  for (int w = 0; w < 2; w++) for (int z = 0; z < 2; z++) { Round q({{4, 4}, {w, z}, 0}); q.solve(I); double o[16]; auto g = [&](int id, int ty, int act) { Node& x = q.n[id]; q.strat(x, ty, o, true); for (size_t a = 0; a < x.act.size(); a++) if (x.act[a] == act) return 100 * o[a]; return 0.0; }; auto to = [&](int id, int act) { Node& x = q.n[id]; for (size_t a = 0; a < x.act.size(); a++) if (x.act[a] == act) return x.ch[a]; return -1; };
    int b = to(0, -1), k = to(b, -1), one = to(k, 1); printf("勝ち点%d-%d 1枚目に爆弾 始める人 %.1f 後の人 %.1f / 始める人の宣言 りんごなら 1枚 %.1f 2枚 %.1f もう1枚置く %.1f 爆弾なら 1枚 %.1f 2枚 %.1f もう1枚置く %.1f / 1枚と言われた人 りんごなら2枚 %.1f 爆弾なら2枚 %.1f すき %.4f\n", w, z, g(0, 1, -2), g(b, 1, -2), g(k, 1, 1), g(k, 1, 2), g(k, 1, -1) + g(k, 1, -2), g(k, 2, 1), g(k, 2, 2), g(k, 2, -1), g(one, 1, 2), g(one, 2, 2), q.gap); }
  Round r({{4, 4}, {0, 0}, 0}); r.solve(I * 4); printf("1ラウンド目のすき %.5f\n", r.gap);
  // 1ラウンド目の指し手。到達確率つきでたどる
  struct D { double r[2][NT]; }; double first[2] = {}, bombIn[2] = {}, open[9] = {}, openB[9] = {}, fin[9] = {}, finOk[9] = {}, len[9] = {}, bidder[2] = {}, bluffCall = 0, sucs = 0;
  vector<pair<int, D>> q; { D d{}; d.r[0][1] = d.r[1][1] = 1; q.push_back({0, d}); }
  while (!q.empty()) { auto [id, d] = q.back(); q.pop_back(); Node& x = r.n[id]; double s0 = 0, s1 = 0; for (int i = 0; i < NT; i++) s0 += d.r[0][i], s1 += d.r[1][i]; if (s0 * s1 < 1e-9) continue;
    if (x.kind == 2) { for (int i = 0; i < NT; i++) for (int j = 0; j < NT; j++) { double m = d.r[x.p][i] * d.r[1 - x.p][j]; fin[x.bid] += m; if (Round::ok(x.c[x.p], i, x.c[1 - x.p], j, x.bid)) finOk[x.bid] += m; } bidder[x.p] += s0 * s1; continue; }
    double st[NT][16]; for (int i = 0; i < NT; i++) r.strat(x, i, st[i], true); int p = x.p, c = x.c[p]; double so = p ? s0 : s1;
    if (s0 * s1 > .004) { printf("%s 枚数 %d-%d 宣言 %d 番 %d 到達 %.3f\n", x.kind ? "宣言" : "置く", x.c[0], x.c[1], x.bid, p, s0 * s1); for (int i = 0; i < NT; i++) if (d.r[p][i] > 1e-4) { printf("   爆弾%s 割合 %.3f:", i > 1 ? (to_string(i - 1) + "枚目").c_str() : i ? "は手の中" : "なし", d.r[p][i] / (p ? s1 : s0)); for (size_t a = 0; a < x.act.size(); a++) if (st[i][a] > .003) printf(" %s=%.3f", x.act[a] == -1 ? "りんご" : x.act[a] == -2 ? "爆弾" : x.act[a] ? to_string(x.act[a]).c_str() : "降りる", st[i][a]); printf("\n"); } }
    if (x.kind == 0) { if (c == 0) first[p] = st[1][1]; D e = d; memset(e.r[p], 0, sizeof e.r[p]); for (int i = 0; i < NT; i++) for (int a = 0; a < 2; a++) if (st[i][a] > 0) e.r[p][r.nty(i, x.act[a], c)] += d.r[p][i] * st[i][a]; q.push_back({x.ch[0], e}); }
    for (size_t a = x.kind == 0 ? 2 : 0; a < x.act.size(); a++) { D e = d; double m = 0, mb = 0; for (int i = 0; i < NT; i++) { e.r[p][i] *= st[i][a]; m += e.r[p][i]; if (i > 1) mb += e.r[p][i]; } if (x.kind == 0 || x.last < 0) open[x.act[a]] += m * so, openB[x.act[a]] += mb * so, len[x.c[0] + x.c[1]] += m * so; q.push_back({x.ch[a], e}); } }
  printf("1枚目に爆弾 先 %.2f 後 %.2f\n", 100 * first[0], 100 * first[1]); double ob = 0, fo = 0; for (int i = 1; i < 9; i++) { ob += openB[i]; fo += finOk[i]; printf("%d枚 最初の宣言 %.2f うち山に爆弾 %.2f / 最後の宣言 %.2f うち成功 %.2f / 宣言が始まる総数 %.2f\n", i, 100 * open[i], open[i] > 1e-6 ? 100 * openB[i] / open[i] : 0, 100 * fin[i], fin[i] > 1e-6 ? 100 * finOk[i] / fin[i] : 0, 100 * len[i]); } printf("最初の宣言のうち山に爆弾 %.2f 成功 %.2f めくる人 先 %.2f\n", 100 * ob, 100 * fo, 100 * bidder[0]);
}
#endif
