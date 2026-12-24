// 謀略（2〜6人）のルールと、ゲームのCPU、くらべる打ちかた。ルールの元: Coup リポジトリ lib/game-engine.ts, lib/cpu-ai.ts
// 0将軍 1刺客 2海賊 3忍者 4女王。席0が人間（いつも最初の番で、反応も最初に聞かれる）
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <random>
#include <algorithm>
using namespace std;
enum { INC, FA, TAX, STEAL, EXCH, ASSA, COUP };
const int CLAIM[7] = {-1, -1, 0, 2, 3, 1, -1};
static thread_local mt19937 rng(1);
inline double U() { return rng() / 4294967296.0; }
struct Pol {
  int site = 0;                       // 1=ゲームのCPU  2=直す前のCPU
  double tax = 0, ass = 0, stl = 0;   // 持っていないときに名乗る割合
  double bAss = 0, bStl = 0, bFa = 0; // 持っていないのにブロックする割合
  double theta = 0;                   // 相手が持っている確率（枚数だけで計算）がこれ以下なら疑う
  double chal = 0;                    // それとは別に、いつもこの割合で疑う
  bool lastAss = true;                // 残り1枚で暗殺されたら、女王と名乗るか疑うかする
};
struct Pl { int h[4], n, coin; bool human; };
struct Stat { long claim = 0, lie = 0, caught = 0, chal = 0, chalOk = 0, blk = 0, blkLie = 0, blkCaught = 0; };
struct Game {
  int N, deck[5], open[5]; Pl p[6]; const Pol* pol[6]; int turn; Stat st[6]; int hit[6];  // hit: 暗殺とクーデターでねらわれた回数
  bool has(int i, int c) const { for (int k = 0; k < p[i].n; k++) if (p[i].h[k] == c) return true; return false; }
  int alive() const { int a = 0; for (int i = 0; i < N; i++) a += p[i].n > 0; return a; }
  int draw() { int n = 0; for (int c : deck) n += c; int r = rng() % n; for (int c = 0; c < 5; c++) { if (r < deck[c]) { deck[c]--; return c; } r -= deck[c]; } abort(); }
  void remove(int i, int k) { p[i].h[k] = p[i].h[--p[i].n]; }
  void lose(int i) {
    static const int OLD[5] = {1, 4, 3, 2, 0}, NEW[5] = {1, 0, 2, 3, 4}; // OLD: 大きいほうを捨てる / NEW: 値が大きい=大事でない
    if (!p[i].n) return; int k = 0; const int* o = pol[i]->site == 2 ? OLD : NEW;
    if (p[i].n == 2 && o[p[i].h[1]] > o[p[i].h[0]]) k = 1;
    open[p[i].h[k]]++; remove(i, k);
  }
  int strongest(int me) { int b = -1, bs = -1, c = 0; for (int i = 0; i < N; i++) if (i != me && p[i].n) { int s = p[i].coin + 5 * p[i].n; if (s > bs) bs = s, b = i, c = 1; else if (s == bs && rng() % ++c == 0) b = i; } return b; }
  int richest(int me) { int b = -1, bs = 0, c = 0; for (int i = 0; i < N; i++) if (i != me && p[i].n) { int s = p[i].coin; if (s > bs) bs = s, b = i, c = 1; else if (s && s == bs && rng() % ++c == 0) b = i; } return b; }
  int oldTarget(int me) { int b = -1; for (int i = 0; i < N; i++) if (i != me && p[i].n && p[i].human) b = i; if (b >= 0) return b; for (int i = 0; i < N; i++) if (i != me && p[i].n) return i; return -1; }
  int oldRich(int me) { int b = -1, bs = 0; for (int i = 0; i < N; i++) if (i != me && p[i].n && p[i].coin > bs) bs = p[i].coin, b = i; return b; }
  int accounted(int i, int c) const { int n = open[c]; for (int k = 0; k < p[i].n; k++) n += p[i].h[k] == c; return n; }
  double pHas(int i, int who, int c) const { int u = 15 - p[i].n; for (int x : open) u -= x; int k = 3 - accounted(i, c), h = p[who].n; double q = 1; for (int j = 0; j < h; j++) q *= double(u - k - j) / (u - j); return k <= 0 ? 0 : 1 - q; }
  void act(int i, int& a, int& t) {
    const Pol& P = *pol[i]; Pl& m = p[i]; t = -1;
    if (P.site) {
      int s = P.site == 2 ? oldTarget(i) : strongest(i);
      if (m.coin >= 10) { a = COUP; t = s; return; }
      if (m.coin >= 7 && (p[s].n == 1 || m.coin >= 9)) { a = COUP; t = s; return; }
      if (has(i, 1) && m.coin >= 3) { a = ASSA; t = s; return; }
      if (has(i, 0)) { a = TAX; return; }
      if (has(i, 2)) { int r = P.site == 2 ? oldRich(i) : richest(i); if (r >= 0) { a = STEAL; t = r; return; } }
      if (has(i, 3)) { a = EXCH; return; }
      if (m.coin >= 5) { a = ASSA; t = s; return; }
      a = rng() % 2 ? TAX : FA; return;
    }
    int s = strongest(i), r = richest(i);
    if (m.coin >= 7) { a = COUP; t = s; return; }
    if (m.coin >= 3 && (has(i, 1) || U() < P.ass)) { a = ASSA; t = s; return; }
    if (has(i, 0) || U() < P.tax) { a = TAX; return; }
    if (r >= 0 && p[r].coin >= 2 && (has(i, 2) || U() < P.stl)) { a = STEAL; t = r; return; }
    a = has(i, 3) ? EXCH : FA;
  }
  // 0何もしない 1疑う 2+c ブロック（cと名乗る）
  int react(int i, int a, int act_, int t) {
    const Pol& P = *pol[i]; int c = CLAIM[a]; bool tgt = t == i;
    if (P.site) {
      if (a == FA && has(i, 0)) return 2;
      if (tgt && a == ASSA) { if (has(i, 4)) return 6; if (rng() % 3 == 0) return 6; }
      if (tgt && a == STEAL) { if (has(i, 3)) return 5; if (has(i, 2)) return 4; }
      return c >= 0 && doubt(i, c, tgt) ? 1 : 0;
    }
    if (a == FA) return has(i, 0) || U() < P.bFa ? 2 : 0;
    if (tgt && a == ASSA) { if (has(i, 4)) return 6; if (c >= 0 && pHas(i, act_, c) <= P.theta) return 1; if (U() < P.bAss) return 6; if (p[i].n == 1 && P.lastAss) return rng() % 2 ? 6 : 1; }
    if (tgt && a == STEAL) { if (has(i, 3)) return 5; if (has(i, 2)) return 4; if (U() < P.bStl) return 4; }
    return pHas(i, act_, c) <= P.theta || U() < P.chal ? 1 : 0;
  }
  bool doubt(int i, int c, bool tgt) { int n = accounted(i, c); bool d = p[i].n <= 1 && tgt; if (n >= 3 && rng() % 4) return true; if (n >= 2 && rng() % 4 == 0) return true; if (d && rng() % 3 == 0) return true; return tgt ? rng() % 10 == 0 : rng() % 20 == 0; }
  bool reactBlock(int i, int c, int actor, int blocker) {
    const Pol& P = *pol[i]; if (i != actor) return false;
    if (P.site) return doubt(i, c, true);
    return pHas(i, blocker, c) <= P.theta || U() < P.chal;
  }
  // 疑われた人 w が c を見せられれば true（札は引き直す）。負けた側は1枚失う
  bool challenge(int w, int c, int by) {
    for (int k = 0; k < p[w].n; k++) if (p[w].h[k] == c) { deck[c]++; p[w].h[k] = p[w].h[p[w].n - 1]; p[w].h[p[w].n - 1] = draw(); lose(by); st[by].chal++; return true; }
    lose(w); st[by].chal++; st[by].chalOk++; return false;
  }
  void resolve(int i, int a, int t) {
    if (a == FA) p[i].coin += 2; else if (a == TAX) p[i].coin += 3;
    else if (a == STEAL) { int m = min(2, p[t].coin); p[t].coin -= m; p[i].coin += m; }
    else if (a == ASSA) lose(t);
    else if (a == EXCH) {
      int n = p[i].n; p[i].h[n] = draw(); p[i].h[n + 1] = draw(); static const int V[5] = {1, 0, 2, 3, 4};
      if (pol[i]->site) sort(p[i].h, p[i].h + n + 2, [](int x, int y) { return V[x] < V[y]; });
      else { sort(p[i].h, p[i].h + n + 2, [](int x, int y) { return V[x] < V[y]; }); if (n == 2 && p[i].h[0] == p[i].h[1]) for (int k = 2; k < 4; k++) if (p[i].h[k] != p[i].h[0]) { swap(p[i].h[1], p[i].h[k]); break; } }
      deck[p[i].h[n]]++; deck[p[i].h[n + 1]]++;
    }
  }
  void deal(int n, const Pol* const* q) { N = n; for (int c = 0; c < 5; c++) deck[c] = 3, open[c] = 0; memset(st, 0, sizeof st); memset(hit, 0, sizeof hit); for (int i = 0; i < n; i++) { pol[i] = q[i]; p[i].n = 2; p[i].coin = 2; p[i].human = i == 0; } for (int i = 0; i < n; i++) { p[i].h[0] = draw(); p[i].h[1] = draw(); } turn = 0; }
  void step() {
    int i = turn, a, t; act(i, a, t);
    if (t >= 0 && a != STEAL) hit[t]++;
    if (a == INC) p[i].coin++;
    else if (a == COUP) { p[i].coin -= 7; lose(t); }
    else {
      int c = CLAIM[a]; if (a == ASSA) p[i].coin -= 3;
      bool lied = c >= 0 && !has(i, c); if (c >= 0) st[i].claim++, st[i].lie += lied;
      int r = 0, by = -1; for (int j = 0; j < N && !r; j++) if (j != i && p[j].n) { r = react(j, a, i, t); by = j; }
      if (r == 1) { if (challenge(i, c, by)) { if (alive() > 1) resolve(i, a, t); } else { st[i].caught++; if (a == ASSA) p[i].coin += 3; } }
      else if (r >= 2) { int bc = r - 2, x = -1; bool bl = !has(by, bc); st[by].blk++; st[by].blkLie += bl; for (int j = 0; j < N && x < 0; j++) if (j != by && p[j].n && reactBlock(j, bc, i, by)) x = j;
        if (x >= 0 && !challenge(by, bc, x)) { st[by].blkCaught++; if (alive() > 1) resolve(i, a, t); } }
      else resolve(i, a, t);
    }
    if (alive() > 1) do turn = (turn + 1) % N; while (!p[turn].n);
  }
  int play(int* turns = nullptr) { int k = 0; while (alive() > 1) { step(); if (++k > 5000) return -1; } if (turns) *turns = k; for (int i = 0; i < N; i++) if (p[i].n) return i; return -1; }
};
