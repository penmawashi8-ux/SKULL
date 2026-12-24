// 2人・手札が全部見えているときの読み切り。  ./two 配りの数
// 1) 深川 (2012) の「2列なら、自分が最後の札を持つ列を優先するのが最善」を全通り確かめ、3列の反例を探す（パスは出せないときだけ・何度でも）
// 2) このサイトのルール（パス3回）で、配りごとに先手・後手のどちらが勝つか。止めてよい場合と、片方だけ止めを禁じた場合
#include "sev.hpp"
#include <map>
static int M; typedef std::vector<int> V;   // 列 = 札の持ち主のビット列 + 長さ
static std::map<std::vector<int>, bool> memo;
static bool winc(const std::vector<int> &st, int p) {   // st: 各列 (長さ*64+ビット)。最下位ビットが先頭。p の番で p が勝つか
  std::vector<int> k = st; std::sort(k.begin(), k.end()); k.push_back(p); auto it = memo.find(k); if (it != memo.end()) return it->second; bool any = false, r = false; int rem[2] = {0, 0}; for (int x : st) for (int i = 0; i < x / 64; i++) rem[x >> i & 1]++;
  if (!rem[1 - p]) return memo[k] = false; if (!rem[p]) return memo[k] = true;
  for (size_t i = 0; i < st.size() && !r; i++) { int L = st[i] / 64, b = st[i] % 64; if (L && (b & 1) == p) { any = true; auto t = st; t[i] = (L - 1) * 64 + (b >> 1); r = !winc(t, 1 - p); } }
  if (!any) r = !winc(st, 1 - p); return memo[k] = r;
}
static void small() {
  for (int cols = 2; cols <= 3; cols++) for (M = 1; M <= 6; M++) { memo.clear(); long n = 0, bad = 0; std::vector<std::vector<int>> all; int T = 1; for (int i = 0; i < cols; i++) T *= 1 << M;
      for (int z = 0; z < T; z++) { std::vector<int> st; for (int i = 0; i < cols; i++) st.push_back(M * 64 + (z >> (i * M) & ((1 << M) - 1))); winc(st, 0); winc(st, 1); }
      auto cp = memo; for (auto &e : cp) { auto st = e.first; int p = st.back(); st.pop_back(); if (!e.second) continue; int rem[2] = {0, 0}; for (int x : st) for (int i = 0; i < x / 64; i++) rem[x >> i & 1]++; if (!rem[0] || !rem[1]) continue; bool own = false, any = false, okAll = true, okAny = true; std::vector<int> ow, ot; for (int i = 0; i < cols; i++) { int L = st[i] / 64, b = st[i] % 64; if (!L || (b & 1) != p) continue; any = true; ((b >> (L - 1) & 1) == p ? ow : ot).push_back(i); }
        auto &use = ow.empty() ? ot : ow; (void)own; if (!any) continue; bool good = false; for (int i : use) { auto t = st; int L = st[i] / 64, b = st[i] % 64; t[i] = (L - 1) * 64 + (b >> 1); if (!winc(t, 1 - p)) good = true; } (void)okAll; (void)okAny; n++; bad += !good; }
      printf("%d列・各%d枚まで: 勝てる局面 %ld のうち、自分の列を優先すると勝てなくなる %ld\n", cols, M, n, bad); }
}
struct Two {   // 局面 = 各列の進み(7^8) × パス(4×4) × 手番。値は手番の人が勝つか
  std::vector<u8> w; int P7[8]; Two() { w.resize(5764801u * 4); int x = 1; for (int i = 0; i < 8; i++) P7[i] = x, x *= 7; }
  // can[p]: p が自分から止めてよいか。戻り: 先手が勝つか
  bool solve(const u8 *own, const bool *can) {
    int fr[8]; for (int i = 0; i < 8; i++) fr[i] = 6; int left[2] = {0, 0};
    for (int s = 5764800; s >= 0; s--) {
      u8 *v = &w[s * 4u]; if (s == 5764800) { memset(v, 0, 4); goto dec; }
      { int mv[2][8], k[2] = {0, 0}; for (int i = 0; i < 8; i++) if (fr[i] < 6) { int o = own[i * 6 + fr[i]]; mv[o][k[o]++] = i; }
        unsigned val = 0;   // ビット: 手番 p, 自分のパス a, 相手のパス b → p*16+a*4+b
        if (!left[0] || !left[1]) { for (int p = 0; p < 2; p++) for (int x = 0; x < 16; x++) if (!left[p]) val |= 1u << (p * 16 + x); }
        else {
          unsigned nx[2] = {0, 0};   // nx[p] の (a,b): p が出して勝てる
          for (int p = 0; p < 2; p++) for (int j = 0; j < k[p]; j++) { int i = mv[p][j]; bool last = left[p] == 1; if (last) { nx[p] = 0xffff; break; } unsigned t; memcpy(&t, &w[(s + P7[i]) * 4u], 4); unsigned o = t >> ((1 - p) * 16) & 0xffff; for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) if (!(o >> (b * 4 + a) & 1)) nx[p] |= 1u << (a * 4 + b); }
          for (int sum = 6; sum >= 0; sum--) for (int a = 0; a < 4; a++) { int b = sum - a; if (b < 0 || b > 3) continue; for (int p = 0; p < 2; p++) { bool r = nx[p] >> (a * 4 + b) & 1; if (!r && a < 3 && (!k[p] || can[p])) r = !(val >> ((1 - p) * 16 + b * 4 + a + 1) & 1); if (r) val |= 1u << (p * 16 + a * 4 + b); } }
        }
        memcpy(v, &val, 4); }
      dec: for (int i = 0; i < 8; i++) { if (fr[i]) { fr[i]--; left[own[i * 6 + fr[i]]]++; break; } for (int d = 0; d < 6; d++) left[own[i * 6 + d]]--; fr[i] = 6; }
    }
    unsigned t; memcpy(&t, &w[0], 4); return t & 1;
  }
};
// 検算: 表とは別に、局面からそのまま全部の手を試す
static bool naive(St s, int p, const bool *can) { if (!s.n[p]) return true; if (!s.n[1 - p]) return false; int mv[H], k = s.legal(p, mv); for (int i = 0; i < k; i++) { St x = s; x.place(p, mv[i]); if (!x.n[p] || !naive(x, 1 - p, can)) return true; } if (s.ps[p] < MAXPASS && (!k || can[p])) { St x = s; x.pass(p); return !naive(x, 1 - p, can); } return false; }
static void test(Two &t) {
  long n = 0, bad = 0; G g(99); bool c[4][2] = {{1, 1}, {0, 1}, {1, 0}, {0, 0}};
  for (int d = 0; d < 4; d++) { St s0; deal(s0, 2, g); t.solve(s0.own, c[d]); for (int z = 0; z < 500; z++) { St s = s0; int p = 0; while (s.n[0] + s.n[1] > 13 && s.n[0] > 1 && s.n[1] > 1) { int mv[H], k = s.legal(p, mv); if (k) s.place(p, mv[g() % k]); p ^= 1; } for (int q = 0; q < 2; q++) s.ps[q] = g() % 4;
      int ix = 0; for (int i = 0; i < 8; i++) ix += s.fr[i] * t.P7[i]; unsigned v; memcpy(&v, &t.w[ix * 4u], 4); n++; if ((v >> (p * 16 + s.ps[p] * 4 + s.ps[1 - p]) & 1) != (unsigned)naive(s, p, c[d])) bad++; } }
  printf("検算: 終盤の局面 %ld ちがい %ld\n", n, bad);
}
int main(int c, char **a) {
  init(); small(); int N = atoi(a[1]); std::mutex mu; int r[4] = {0}, n = 0, half = 0; std::vector<Two *> tb; for (int i = 0; i < TH(); i++) tb.push_back(new Two); test(*tb[0]); std::vector<std::thread> th; std::atomic<int> nx{0};
  for (int i = 0; i < TH(); i++) th.emplace_back([&, i] { for (int k; (k = nx++) < N;) { G g(k + 1); St s; deal(s, 2, g); bool c[4][2] = {{1, 1}, {0, 1}, {1, 0}, {0, 0}}, o[4]; for (int j = 0; j < 4; j++) o[j] = tb[i]->solve(s.own, c[j]); std::lock_guard<std::mutex> L(mu); n++; for (int j = 0; j < 4; j++) r[j] += o[j]; half += o[0] && !o[1]; } });
  for (auto &t : th) t.join(); printf("2人・手札公開 %d 通りの配り 先手の勝ち: 両方止めてよい %d、先手だけ止め禁止 %d、後手だけ止め禁止 %d、両方禁止 %d\n", n, r[0], r[1], r[2], r[3]);
}
