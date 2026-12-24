// すごろく（31マス・2〜4人）。ルールの元: public/play/sugoroku/index.html
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <random>
#include <algorithm>
using namespace std;
const int GOAL = 31;
enum { NONE, FWD, BACK, REST, AGAIN, RESET };
struct Ev { int t = 0, n = 0; };
struct Board { Ev e[GOAL + 1]; };
static thread_local mt19937 rng(1);
inline int R(int n) { return rng() % n; }
// mask: 入れるマスの種類。1すすむ 2もどる 4休み 8もう1回 16ふりだし
inline Board rawBoard(int mask = 31) {
  Board b; int c[40], m = 0; for (int i = 2; i < GOAL - 1; i++) c[m++] = i; for (int i = m - 1; i > 0; i--) swap(c[i], c[R(i + 1)]);
  static const Ev D[11] = {{FWD, 2}, {FWD, 2}, {FWD, 3}, {BACK, 2}, {BACK, 2}, {BACK, 4}, {REST, 0}, {REST, 0}, {REST, 0}, {AGAIN, 0}, {AGAIN, 0}};
  for (int k = 0; k < 11; k++) if (mask >> (D[k].t - 1) & 1) b.e[c[k]] = D[k];
  if (mask & 16) for (int k = 11; k < m; k++) if (c[k] >= 16) { b.e[c[k]] = {RESET, 0}; break; }
  return b;
}
// p に止まったあと、指示をたどって最後に着くマス
inline int land(const Board& b, int p) { for (int ch = 0; ch < 4 && p < GOAL; ch++) { Ev e = b.e[p]; if (e.t == FWD) p = min(GOAL, p + e.n); else if (e.t == BACK) p = max(0, p - e.n); else { if (e.t == RESET) p = 0; break; } } return p; }
// どのマスにいても、いつかはゴールできるか（そうでない盤は、入ると出られない場所がある）
inline bool canGoal(const Board& b, bool all = true) { bool s[32] = {}; s[GOAL] = true; for (bool ch = true; ch;) { ch = false; for (int p = 0; p < GOAL; p++) if (!s[p]) for (int d = 1; d <= 6; d++) if (s[land(b, min(GOAL, p + d))]) { s[p] = ch = true; break; } } if (!all) return s[0]; for (int p = 0; p < GOAL; p++) if (!s[p]) return false; return true; }
// 相手がどのマス a にいても、当てずに番を終える目がどのマスからもあるか。
// これと canGoal がそろえば、どの局面からもゴールする道が残るので、試合は必ず終わる。
// そうでない盤では、ドッスンで互いに追い出し合って、だれも進めなくなることがある
inline bool noLock(const Board& b) {
  static thread_local int L[32][7]; for (int p = 0; p < GOAL; p++) for (int d = 1; d <= 6; d++) L[p][d] = land(b, min(GOAL, p + d));
  for (int a = 1; a < GOAL; a++) { bool ok[32] = {}; for (bool ch = true; ch;) { ch = false; for (int p = 0; p < GOAL; p++) if (!ok[p]) for (int d = 1; d <= 6; d++) { int x = L[p][d]; if (x != a && (x == GOAL || b.e[x].t != AGAIN || ok[x])) { ok[p] = ch = true; break; } } } for (int p = 0; p < GOAL; p++) if (!ok[p]) return false; }
  return true;
}
inline Board makeBoard(int mask = 31) { for (;;) { Board b = rawBoard(mask); if (canGoal(b) && noLock(b)) return b; } }
struct Res { int win, rolls, moves[4], hits; int lead[4]; int resets; };  // lead: だれかが16マスに着いたときの順位づけ用の位置
inline Res play(const Board& b, int n, bool dossun, int cap = 1 << 30) {
  int pos[4] = {}, rest[4] = {}, cur = 0; Res r; memset(&r, 0, sizeof r); bool half = false;
  for (;;) {
    if (++r.rolls > cap) { r.win = -1; return r; } r.moves[cur]++; int& p = pos[cur]; p = min(GOAL, p + 1 + R(6)); bool again = false;
    for (int ch = 0; ch < 4 && p < GOAL; ch++) { Ev e = b.e[p]; if (e.t == FWD) p = min(GOAL, p + e.n); else if (e.t == BACK) p = max(0, p - e.n); else { if (e.t == REST) rest[cur] = 1; else if (e.t == AGAIN) again = true; else if (e.t == RESET) p = 0, r.resets++; break; } }
    if (p >= GOAL) { r.win = cur; if (!half) memcpy(r.lead, pos, sizeof pos); return r; }
    if (dossun && p > 0) for (int i = 0; i < n; i++) if (i != cur && pos[i] == p) { pos[i] = max(0, pos[i] - 3); r.hits++; }
    if (!half && p >= 16) { half = true; memcpy(r.lead, pos, sizeof pos); }
    if (again) continue;
    for (;;) { cur = (cur + 1) % n; if (rest[cur]) { rest[cur]--; continue; } break; }
  }
}
