// 謀略の一騎打ち（2人・残り1枚ずつ）のつり合いを、後悔最小化（モンテカルロCFR）で求める。
// 使い方: duel 秒数 捨て札1 捨て札2 制限   制限: 0なし 1=片方はうそをつけない 2=片方は疑えない
// キャラ: 0将軍 1刺客 2海賊 3忍者 4女王。自分の番に7枚以上あればクーデターで勝ち。
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <random>
#include <chrono>
using namespace std;
enum { INC, FA, TAX, STEAL, EXCH, ASSA };              // 手番の行動
enum { ALLOW, CHAL, BLK1, BLK2 };                      // 反応
const int CLAIM[6] = {-1, -1, 0, 2, 3, 1};
const int CAP = 60;                                     // これを超えたら引き分け(0.5)
struct Node { uint64_t key; float reg[6], avg[6]; };
struct Tab {
  vector<Node> t; uint64_t mask; size_t n = 0;
  Tab(int bits) : t(1ull << bits), mask((1ull << bits) - 1) {}
  Node& get(uint64_t k) { uint64_t h = k * 0x9E3779B97F4A7C15ull; h ^= h >> 31; for (h &= mask;; h = (h + 1) & mask) { if (t[h].key == k) return t[h]; if (!t[h].key) { if (++n > t.size() * 9 / 10) { puts("表があふれた"); exit(1); } t[h].key = k; return t[h]; } } }
  Node* find(uint64_t k) { uint64_t h = k * 0x9E3779B97F4A7C15ull; h ^= h >> 31; for (h &= mask;; h = (h + 1) & mask) { if (t[h].key == k) return &t[h]; if (!t[h].key) return nullptr; } }
};
struct S { int card[2], coin[2], said[2]; int turn, ply; int deck[5]; int kind, act, blk; int hold[3]; };
// kind: 0=手番 1=宣言への反応 2=ブロックへの反応 3=探索で残す札
mt19937 rng(1);
double U() { return rng() / 4294967296.0; }
int drawCard(S& s) { int n = 0; for (int c : s.deck) n += c; int r = rng() % n; for (int c = 0; c < 5; c++) { if (r < s.deck[c]) { s.deck[c]--; return c; } r -= s.deck[c]; } return 0; }
int who(const S& s) { return s.kind == 1 ? 1 - s.turn : s.turn; }
int LIMIT = 0;                                          // 制限はプレイヤー0にかかる
int blockChar(int act, int r) { return act == FA ? 0 : act == ASSA ? 4 : r == BLK1 ? 3 : 2; }
int legal(const S& s, int* a) {
  int n = 0, p = who(s); bool honest = LIMIT == 1 && p == 0, mute = LIMIT == 2 && p == 0;
  if (s.kind == 0) { for (int x = 0; x < 6; x++) { if (x == ASSA && s.coin[p] < 3) continue; if (x == STEAL && !s.coin[1 - p]) continue; if (honest && CLAIM[x] >= 0 && CLAIM[x] != s.card[p]) continue; a[n++] = x; } }
  else if (s.kind == 1) {
    if (s.act != ASSA) a[n++] = ALLOW;    // 暗殺を黙って受けると必ず負けるので選ばない
    if (s.act != FA && !(mute && s.act != ASSA)) a[n++] = CHAL; // 疑えない人も、暗殺だけは疑える（ほかに手がないため）
    if (s.act == FA || s.act == ASSA || s.act == STEAL) { if (!honest || s.card[p] == blockChar(s.act, BLK1)) a[n++] = BLK1; if (s.act == STEAL && (!honest || s.card[p] == 2)) a[n++] = BLK2; }
  } else if (s.kind == 2) { a[n++] = ALLOW; if (!mute) a[n++] = CHAL; }
  else for (int i = 0; i < 3; i++) if (i == 0 || (s.hold[i] != s.hold[0] && (i == 1 || s.hold[i] != s.hold[1]))) a[n++] = i;
  return n;
}
uint64_t keyOf(const S& s) {
  int p = who(s), own = s.card[p]; if (s.kind == 3) { int c[5] = {}; for (int x : s.hold) c[x]++; own = 5; for (int i = 0; i < 5; i++) own = own * 4 + c[i]; }
  uint64_t k = 1; k = k * 2 + (LIMIT ? p : 0); k = k * 4 + s.kind; k = k * 8192 + own; k = k * 16 + s.coin[p]; k = k * 16 + s.coin[1 - p]; k = k * 32 + s.said[p]; k = k * 32 + s.said[1 - p]; k = k * 8 + (s.kind ? s.act : 0); k = k * 8 + (s.kind == 2 ? s.blk : 0); return k;
}
// 1手すすめる。終わったら勝者(0/1)、引き分け2、続くなら-1
int nextTurn(S& s) { s.turn ^= 1; s.kind = 0; if (++s.ply > CAP) return 2; return s.coin[s.turn] >= 7 ? s.turn : -1; }
int step(S& s, int a) {
  int t = s.turn, o = 1 - t;
  auto resolve = [&]() -> int {
    if (s.act == FA) s.coin[t] += 2; else if (s.act == TAX) s.coin[t] += 3;
    else if (s.act == STEAL) { int m = min(2, s.coin[o]); s.coin[o] -= m; s.coin[t] += m; }
    else if (s.act == ASSA) return t;
    else if (s.act == EXCH) { s.hold[0] = s.card[t]; s.hold[1] = drawCard(s); s.hold[2] = drawCard(s); s.kind = 3; return -1; }
    return nextTurn(s); };
  if (s.kind == 0) { if (a == INC) { s.coin[t]++; return nextTurn(s); } s.act = a; s.kind = 1; if (a == ASSA) s.coin[t] -= 3; if (CLAIM[a] >= 0) s.said[t] |= 1 << CLAIM[a]; return -1; }
  if (s.kind == 1) { if (a == CHAL) return s.card[t] == CLAIM[s.act] ? t : o; if (a == ALLOW) return resolve(); s.blk = blockChar(s.act, a); s.said[o] |= 1 << s.blk; s.kind = 2; return -1; }
  if (s.kind == 2) { if (a == CHAL) return s.card[o] == s.blk ? o : t; return nextTurn(s); }
  for (int i = 0; i < 3; i++) if (i != a) s.deck[s.hold[i]]++;
  s.card[t] = s.hold[a]; s.said[t] = 0; return nextTurn(s);
}
void strat(const float* r, int n, const int* a, double* q) { double z = 0; for (int i = 0; i < n; i++) z += q[i] = max(0.f, r[a[i]]); for (int i = 0; i < n; i++) q[i] = z > 0 ? q[i] / z : 1.0 / n; }
int pick(const double* q, int n) { double u = U(); for (int i = 0; i < n - 1; i++) if ((u -= q[i]) < 0) return i; return n - 1; }
void deal(S& s, int d1, int d2, int c0, int c1) { memset(&s, 0, sizeof s); for (int& x : s.deck) x = 3; s.deck[d1]--; s.deck[d2]--; s.card[0] = drawCard(s); s.card[1] = drawCard(s); s.coin[0] = c0; s.coin[1] = c1; }
// 平均戦略（表）でひと勝負すすめる。useAvg=0なら今の戦略
double score(int w, int me) { return w == 2 ? 0.5 : w == me; }
struct Player { Tab* t; bool avg; };
int choose(S& s, Player pl, int* a, int n) { if (n == 1) return 0; double q[6]; Node* e = pl.t->find(keyOf(s)); if (!e) return rng() % n; strat(pl.avg ? e->avg : e->reg, n, a, q); return pick(q, n); }
int playout(S s, Player p0, Player p1) { int a[6], w; for (;;) { int n = legal(s, a), i = choose(s, who(s) ? p1 : p0, a, n); if ((w = step(s, a[i])) >= 0) return w; } }
// me の後悔を更新する。相手は tab の今の戦略（fix があれば、その平均戦略）
void train(S s, int me, Tab& tab, Tab* fix) {
  int a[6], w = -1;
  Player mine{&tab, false}, opp = fix ? Player{fix, true} : mine;
  while (w < 0) {
    int n = legal(s, a), p = who(s), i = 0;
    if (n > 1) {
      if (p == me) {
        Node& e = tab.get(keyOf(s)); double q[6], v[6], ev = 0; strat(e.reg, n, a, q);
        for (int j = 0; j < n; j++) { S c = s; int x = step(c, a[j]); if (x < 0) x = me ? playout(c, opp, mine) : playout(c, mine, opp); v[j] = score(x, me); ev += q[j] * v[j]; }
        for (int j = 0; j < n; j++) e.reg[a[j]] = max(0.0, e.reg[a[j]] + v[j] - ev);
        if (fix) for (int j = 0; j < n; j++) e.avg[a[j]] += q[j];
        i = U() < 0.4 ? rng() % n : pick(q, n);
      } else if (fix) i = choose(s, opp, a, n);
      else { Node& e = tab.get(keyOf(s)); double q[6]; strat(e.reg, n, a, q); for (int j = 0; j < n; j++) e.avg[a[j]] += q[j]; i = pick(q, n); }
    }
    w = step(s, a[i]);
  }
}
double secs() { return chrono::duration<double>(chrono::steady_clock::now().time_since_epoch()).count(); }
int main(int c, char** v) {
  double T = c > 1 ? atof(v[1]) : 20; int d1 = c > 2 ? atoi(v[2]) : 0, d2 = c > 3 ? atoi(v[3]) : 4; LIMIT = c > 4 ? atoi(v[4]) : 0; int M = c > 5 ? atoi(v[5]) : 200000;
  rng.seed(1000 + d1 * 10 + d2 + LIMIT * 100);
  if (c > 6) { // 検算: 先番3枚・相手9枚。暗殺が通らなければ負けるので、勝ち = 自分が刺客で相手が女王でない確率（手計算できる）
    Tab z(16); S s; for (int k = 0; k < 3000000; k++) { deal(s, d1, d2, 3, 9); s.turn = 0; train(s, k & 1, z, nullptr); }
    double w = 0; int m = 2000000; Player A{&z, true}; for (int i = 0; i < m; i++) { deal(s, d1, d2, 3, 9); w += score(playout(s, A, A), 0); }
    int as = 3 - (d1 == 1) - (d2 == 1), qu = 3 - (d1 == 4) - (d2 == 4); printf("検算 捨て札 %d %d 解いた値 %.4f 手計算 %.4f\n", d1, d2, w / m, as / 13.0 * (12 - qu) / 12); return 0; }
  Tab tab(22); long it = 0; S s; double t0 = secs(), half = T / 2; bool cut = false;
  while (secs() - t0 < T) { for (int k = 0; k < 2000; k++, it++) { deal(s, d1, d2, rng() % 7, rng() % 7); s.turn = rng() & 1; train(s, it & 1, tab, nullptr); } if (!cut && secs() - t0 > half) { cut = true; for (auto& e : tab.t) for (float& x : e.avg) x *= 0.01f; } }
  printf("捨て札 %d %d 制限 %d 学習 %ld局 情報集合 %zu\n", d1, d2, LIMIT, it, tab.n);
  Player A{&tab, true};
  auto wr = [&](int c0, int c1, int turn, Player x, Player y, int m) { double z = 0; for (int i = 0; i < m; i++) { deal(s, d1, d2, c0, c1); s.turn = turn < 0 ? (i & 1) : turn; z += score(playout(s, x, y), 0); } return z / m; };
  if (LIMIT) { printf("制限のある側の勝ち 2枚ずつ %.4f", wr(2, 2, -1, A, A, M)); double z = 0; int m = M; for (int i = 0; i < m; i++) { deal(s, d1, d2, rng() % 7, rng() % 7); s.turn = i & 1; z += score(playout(s, A, A), 0); } printf(" いろいろ %.4f\n", z / m); return 0; }
  printf("先番の勝ち"); for (int x = 0; x < 7; x++) for (int y = 0; y < 7; y++) printf(" %.3f", wr(x, y, 0, A, A, M / 20)); printf("\n先番の勝ち 2枚ずつ %.4f\n", wr(2, 2, 0, A, A, M));
  // つけこみ: 平均戦略を固定し、それだけを相手に学習した人がどれだけ勝てるか（つり合いなら50%）
  { Tab ex(21); double t1 = secs(); long k = 0; while (secs() - t1 < T / 2) for (int j = 0; j < 2000; j++, k++) { deal(s, d1, d2, rng() % 7, rng() % 7); s.turn = k & 1; train(s, 0, ex, &tab); }
    double z = 0, zz = 0; for (int i = 0; i < M; i++) { int x = rng() % 7, y = rng() % 7; deal(s, d1, d2, x, y); s.turn = i & 1; z += score(playout(s, Player{&ex, false}, A), 0); deal(s, d1, d2, x, y); s.turn = i & 1; zz += score(playout(s, A, A), 0); }
    printf("つけこみ学習 %ld局 勝ち %.4f 同じ戦略どうし %.4f\n", k, z / M, zz / M); }
  // 2枚ずつから始めた勝負で、宣言のうそ・疑われた割合・どう決着したか
  long cl[5] = {}, lie[5] = {}, ch[5] = {}, act[6][2] = {}, bc[5] = {}, bl[5] = {}, bch[5] = {}, first[5][6] = {}, turns = 0, endc = 0, have[5][2] = {}, assR[2][2] = {};
  for (int g = 0; g < M; g++) { deal(s, d1, d2, 2, 2); s.turn = 0; int a[6], w = -1; bool f = true;
    while (w < 0) { int n = legal(s, a), p = who(s), i = choose(s, A, a, n), m = a[i];
      if (s.kind == 0) { turns++; if (f) first[s.card[p]][m]++; f = false; int r = CLAIM[m]; if (r >= 0) { cl[r]++; lie[r] += s.card[p] != r; } }
      else if (s.kind == 1) { if (CLAIM[s.act] >= 0) ch[CLAIM[s.act]] += m == CHAL; if (s.act == ASSA) assR[s.card[p] == 4][m == CHAL]++; if (m >= BLK1) { int r = blockChar(s.act, m); bc[r]++; bl[r] += s.card[p] != r; } }
      else if (s.kind == 2) bch[s.blk] += m == CHAL;
      if (m == CHAL && (s.kind == 1 || s.kind == 2)) endc++; w = step(s, m); } }
  const char* N[5] = {"将軍", "刺客", "海賊", "忍者", "女王"};
  for (int r = 0; r < 5; r++) printf("%s 宣言 %ld うそ %ld 疑われた %ld ブロック %ld うそ %ld 疑われた %ld\n", N[r], cl[r], lie[r], ch[r], bc[r], bl[r], bch[r]);
  printf("手番 %ld 勝負 %d チャレンジで決着 %ld\n暗殺への反応 女王なし 女王と名乗る %ld 疑う %ld 女王あり 名乗る %ld 疑う %ld\n", turns, M, endc, assR[0][0], assR[0][1], assR[1][0], assR[1][1]);
  for (int r = 0; r < 5; r++) { printf("最初の手 %s", N[r]); for (int k = 0; k < 6; k++) printf(" %ld", first[r][k]); puts(""); }
}
