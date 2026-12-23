// リバーシの盤と読み切り。どの大きさの盤も 8×8 のビット盤の中に置く。
// おかわりマス（stars）つき。星に置いて、まだ自分に打てる所があれば、もう1手。
#pragma once
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <thread>
#include <atomic>
#include <mutex>
#include <string>
#include <algorithm>
#include <chrono>
#include <cstring>
typedef uint64_t U;
static inline int pop(U x) { return __builtin_popcountll(x); }
static const U NA = 0xfefefefefefefefeULL, NH = 0x7f7f7f7f7f7f7f7fULL;
template <int D> static inline U sh(U x) {
  if constexpr (D == 0) return (x << 1) & NA; if constexpr (D == 1) return (x >> 1) & NH;
  if constexpr (D == 2) return x << 8; if constexpr (D == 3) return x >> 8;
  if constexpr (D == 4) return (x << 9) & NA; if constexpr (D == 5) return (x >> 9) & NH;
  if constexpr (D == 6) return (x << 7) & NH; if constexpr (D == 7) return (x >> 7) & NA;
}
template <int D> static inline U mv1(U P, U O, U E) { U f = sh<D>(P) & O; for (int i = 0; i < 5; i++) f |= sh<D>(f) & O; return sh<D>(f) & E; }
static inline U moves(U P, U O, U E) { return mv1<0>(P,O,E)|mv1<1>(P,O,E)|mv1<2>(P,O,E)|mv1<3>(P,O,E)|mv1<4>(P,O,E)|mv1<5>(P,O,E)|mv1<6>(P,O,E)|mv1<7>(P,O,E); }
template <int D> static inline U fl1(U m, U P, U O) { U f = 0, x = sh<D>(m); while (x & O) { f |= x; x = sh<D>(x); } return (x & P) ? f : 0; }
static inline U flips(U m, U P, U O) { return fl1<0>(m,P,O)|fl1<1>(m,P,O)|fl1<2>(m,P,O)|fl1<3>(m,P,O)|fl1<4>(m,P,O)|fl1<5>(m,P,O)|fl1<6>(m,P,O)|fl1<7>(m,P,O); }

struct Board { int W, H; U B, corner, X, C, center; U b, w; };
static inline U bit(int r, int c) { return 1ULL << (r * 8 + c); }
// H 行 W 列。cross=true はサイトと同じ「たがいちがい」、false は論文の「リバーシ盤」（同じ色が縦にならぶ）
static Board mk(int H, int W, bool cross = true) {
  Board z{W, H, 0, 0, 0, 0, 0, 0, 0}; int r0 = (8 - H) / 2, c0 = (8 - W) / 2, r1 = r0 + H - 1, c1 = c0 + W - 1;
  for (int r = r0; r <= r1; r++) for (int c = c0; c <= c1; c++) z.B |= bit(r, c);
  for (int a = 0; a < 2; a++) for (int d = 0; d < 2; d++) {
    int r = a ? r1 : r0, c = d ? c1 : c0, rr = a ? r - 1 : r + 1, cc = d ? c - 1 : c + 1;
    z.corner |= bit(r, c); z.X |= bit(rr, cc); z.C |= bit(rr, c) | bit(r, cc);
  }
  z.center = bit(3,3) | bit(3,4) | bit(4,3) | bit(4,4); z.X &= ~z.center;
  if (cross) { z.w = bit(3,3) | bit(4,4); z.b = bit(3,4) | bit(4,3); } else { z.b = bit(3,3) | bit(4,3); z.w = bit(3,4) | bit(4,4); }
  return z;
}
struct Ent { std::atomic<U> a, b, d; };
struct TT {
  std::vector<Ent> t; U mask;
  TT(int bits) : t(1ULL << bits), mask((1ULL << bits) - 1) {}
  void clear() { memset((void *)t.data(), 0, t.size() * sizeof(Ent)); }
};
struct Solver {
  const Board &z; TT *tt; U nodes = 0; std::atomic<bool> *stop = nullptr; unsigned seed = 0;
  Solver(const Board &z, TT *t) : z(z), tt(t) {}
  // 決着: 石の差。全滅のときだけ、空きマスも勝った側に足す（論文と同じ数えかた）
  int fin(U P, U O) const { int p = pop(P), o = pop(O), e = pop(z.B) - p - o; return !o ? p + e : !p ? -o - e : p - o; }
  static inline U hx(U a, U b) { U h = a * 0x9E3779B97F4A7C15ULL ^ (b + 0x632BE59BD9B4E019ULL) * 0xC2B2AE3D27D4EB4FULL; h ^= h >> 32; h *= 0xD6E8FEB86659FD93ULL; return h ^ h >> 32; }
  int go(U P, U O, U S, int al, int be) {     // P の手番。S = 残っている星
    nodes++;
    U E = z.B & ~(P | O), m = moves(P, O, E);
    if (!m) { if (!moves(O, P, E)) return fin(P, O); return -go(O, P, S, -be, -al); }
    int e = pop(E);
    if (e == 1) { U f = flips(m, P, O); return fin(P | m | f, O & ~f); }
    if (e <= 4) {
      int best = -99;
      for (U r = m; r;) { U q = r & -r; r ^= q; int v = kid(P, O, S, q, al > best ? al : best, be); if (v > best) { best = v; if (v >= be) break; } }
      return best;
    }
    U ka = P | S, kb = O | S; Ent *en = nullptr; int hm = -1, a0 = al;
    if (tt) {
      en = &tt->t[hx(ka, kb) & tt->mask]; U a = en->a.load(std::memory_order_relaxed), b = en->b.load(std::memory_order_relaxed), d = en->d.load(std::memory_order_relaxed);
      if (d && (a ^ d) == ka && (b ^ d) == kb) {
        int lo = int(d & 255) - 100, hi = int(d >> 8 & 255) - 100; hm = int(d >> 16 & 255);
        if (lo >= be) return lo; if (hi <= al) return hi; if (lo == hi) return lo;
        al = std::max(al, lo); be = std::min(be, hi);
      }
    }
    struct M { U q; int s; } L[40]; int n = 0;
    for (U r = m; r;) {
      U q = r & -r; r ^= q; int s;
      if (hm >= 0 && q == 1ULL << hm) s = -100000;
      else {
        U f = flips(q, P, O), P2 = P | q | f, O2 = O & ~f, E2 = E ^ q, om = moves(O2, P2, E2);
        s = pop(om) * 16 + 8 * pop(om & z.corner) - ((q & z.corner) ? 40 : 0) + ((q & z.X) ? 12 : 0);
        U ring = 0; ring |= sh<0>(E2)|sh<1>(E2)|sh<2>(E2)|sh<3>(E2)|sh<4>(E2)|sh<5>(E2)|sh<6>(E2)|sh<7>(E2); s += 2 * pop(ring & P2);
        if (q & S) s -= 60;
        if (seed) s += (hx(q ^ seed, P) & 7);
      }
      int k = n++; while (k && L[k-1].s > s) { L[k] = L[k-1]; k--; } L[k] = {q, s};
    }
    int best = -99; U bm = L[0].q;
    for (int i = 0; i < n; i++) {
      if (stop && stop->load(std::memory_order_relaxed)) return 0;
      int lo = std::max(al, best), v;
      if (i && be - lo > 1) { v = kid(P, O, S, L[i].q, lo, lo + 1); if (v > lo && v < be) v = kid(P, O, S, L[i].q, v - 1 > lo ? v - 1 : lo, be); }
      else v = kid(P, O, S, L[i].q, lo, be);
      if (v > best) { best = v; bm = L[i].q; if (v >= be) break; }
    }
    if (en && !(stop && stop->load(std::memory_order_relaxed))) {
      int lo = best > al || best >= be ? best : -99, hi = best < be ? best : 99;
      (void)a0; U d = U(lo + 100) | U(hi + 100) << 8 | U(__builtin_ctzll(bm)) << 16 | 1ULL << 30;
      en->a.store(ka ^ d, std::memory_order_relaxed); en->b.store(kb ^ d, std::memory_order_relaxed); en->d.store(d, std::memory_order_relaxed);
    }
    return best;
  }
  inline int kid(U P, U O, U S, U q, int al, int be) {
    U f = flips(q, P, O), P2 = P | q | f, O2 = O & ~f;
    if (q & S) { U S2 = S ^ q; if (moves(P2, O2, z.B & ~(P2 | O2))) return go(P2, O2, S2, al, be); return -go(O2, P2, S2, -be, -al); }
    return -go(O2, P2, S, -be, -al);
  }
};
