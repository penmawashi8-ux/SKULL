// ぶたのしっぽ（3〜6人）。ルールとCPUの元: Card リポジトリ buta/src/lib/gameLogic.ts, cpuAI.ts
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <string>
#include <random>
#include <algorithm>
using namespace std;
static thread_local mt19937 rng(1);
inline int R(int n) { return rng() % n; }
enum { MINE, EASY, NORMAL, OLDHARD, FLIP, READ };
struct Pol {
  int kind = MINE;
  int minPile = 0;     // 山がこの枚数より少なければ、手札を使わずにめくる
  int suit = 0;        // 手札から出すマーク: 0=でたらめ 1=輪に多く残るマーク 2=輪に少ないマーク 3=自分の手札に多いマーク 4=次の人の手札が空なら1、そうでなければ3
  bool lead = false;   // 手札の枚数がだれよりも少ないか同じなら、手札を使わずにめくる
  int sims = 0;        // READ のとき、1つの手につき最後まで打ってみる回数
};
// いちばん良かった打ちかた（「強い」CPUに入れたもの）
inline Pol best() { Pol p; p.suit = 4; p.lead = true; return p; }
struct G {
  int N; int circ[52], nc; vector<int> pile, hand[6]; int cur; bool num; int hits, turns; int left[4];  // 札は マーク*13+数字
  void init(int n, bool sameNum) { N = n; num = sameNum; nc = 52; for (int i = 0; i < 52; i++) circ[i] = i; for (int i = 51; i > 0; i--) swap(circ[i], circ[R(i + 1)]); pile.clear(); for (auto& h : hand) h.clear(); cur = hits = turns = 0; for (int& x : left) x = 13; }
  bool bad(int c) const { if (pile.empty()) return false; int t = pile.back(); return t / 13 == c / 13 || (num && t % 13 == c % 13); }
  // h<0 なら輪からめくる
  void act(int h) { int c; turns++; if (h < 0) { c = circ[--nc]; left[c / 13]--; } else { c = hand[cur][h]; hand[cur].erase(hand[cur].begin() + h); } bool b = bad(c); pile.push_back(c); if (b) { hits++; hand[cur].insert(hand[cur].end(), pile.begin(), pile.end()); pile.clear(); } cur = (cur + 1) % N; }
  int read(int sims);
  int choose(const Pol& P) {
    auto& H = hand[cur]; if (H.empty() || P.kind == FLIP) return -1;
    if (P.kind == READ) return read(P.sims);
    if (P.kind == EASY) return R(10) < 3 ? R(H.size()) : -1;
    if (pile.empty() && P.kind) return -1;
    int safe[60], n = 0; for (int i = 0; i < (int)H.size(); i++) if (!bad(H[i])) safe[n++] = i; if (!n) return -1;
    if (P.kind == NORMAL) return safe[0];
    if (P.kind == OLDHARD) { int sc[4] = {}; for (int c : pile) sc[c / 13]++; int b = safe[0]; for (int k = 0; k < n; k++) if (sc[H[safe[k]] / 13] <= sc[H[b] / 13]) b = safe[k]; return b; }
    if ((int)pile.size() < P.minPile) return -1;
    if (P.lead) { int o = 99; for (int p = 0; p < N; p++) if (p != cur) o = min(o, (int)hand[p].size()); if ((int)H.size() <= o) return -1; }
    int mode = P.suit == 4 ? (hand[(cur + 1) % N].empty() ? 1 : 3) : P.suit;
    if (!mode) return safe[R(n)];
    int own[4] = {}; for (int c : H) own[c / 13]++;
    int b = -1; double bs = -1e9; for (int k = 0; k < n; k++) { int s = H[safe[k]] / 13; double v = (mode == 1 ? left[s] : mode == 2 ? -left[s] : own[s]) + R(1000) * 1e-6; if (v > bs) bs = v, b = safe[k]; } return b;
  }
  // 1位の取り分（同じ枚数なら分け合う）
  static double share(const int* t, int n, int me) { int lo = 9999, c = 0; for (int p = 0; p < n; p++) lo = min(lo, t[p]); for (int p = 0; p < n; p++) c += t[p] == lo; return t[me] == lo ? 1.0 / c : 0; }
};
// 読む: 輪の並びを混ぜ直して最後まで打ってみる（自分は best、ほかの人は「普通」と考える）
inline int G::read(int sims) {
  auto& H = hand[cur]; vector<int> mv; mv.push_back(-1); bool seen[4] = {}; for (int i = 0; i < (int)H.size(); i++) if (!bad(H[i]) && !seen[H[i] / 13]) { seen[H[i] / 13] = true; mv.push_back(i); }
  if (mv.size() == 1) return -1; int me = cur, bst = -1; double bv = -1; Pol A = best(), B; B.kind = NORMAL;
  for (int m : mv) { double v = 0; for (int k = 0; k < sims; k++) { G g = *this; for (int i = g.nc - 1; i > 0; i--) swap(g.circ[i], g.circ[R(i + 1)]); g.act(m); while (g.nc) g.act(g.choose(g.cur == me ? A : B)); int t[6]; for (int p = 0; p < N; p++) t[p] = g.hand[p].size(); v += share(t, N, me); } if (v > bv) bv = v, bst = m; }
  return bst;
}
