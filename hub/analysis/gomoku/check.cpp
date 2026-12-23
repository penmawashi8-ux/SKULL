// solve.cpp が書き出した「黒の手の表」だけを信じず、白の全部の手に対して本当に勝てるかを独立に確かめる。
// 盤の扱いも四の読みも、solve.cpp とは別に素朴に書いてある。  ./check ファイル 黒番の局面のマス...
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <algorithm>
#include <unordered_map>
#include <unordered_set>
constexpr int S = 11, N = S * S; static char b[N]; typedef std::string St;
static int mapc(int m, int k) { int r = m / S, c = m % S; if (k & 1) r = S - 1 - r; if (k & 2) c = S - 1 - c; if (k & 4) std::swap(r, c); return r * S + c; }
static St canon(int &k0) { St best; for (int k = 0; k < 8; k++) { St s(N, '.'); for (int i = 0; i < N; i++) s[mapc(i, k)] = "._O"[(int)b[i]]; if (best.empty() || s < best) best = s, k0 = k; } return best; }
static bool five(int m, int p) { static const int D[4][2] = {{0,1},{1,0},{1,1},{1,-1}}; for (auto &d : D) { int n = 1; for (int s = -1; s < 2; s += 2) { int r = m / S, c = m % S; for (;;) { r += d[0] * s; c += d[1] * s; if (r < 0 || c < 0 || r >= S || c >= S || b[r * S + c] != p) break; n++; } } if (n >= 5) return true; } return false; }
static void near(int m, std::vector<int> &o) { static const int D[8][2] = {{0,1},{1,0},{1,1},{1,-1},{0,-1},{-1,0},{-1,-1},{-1,1}}; o.clear(); for (auto &d : D) for (int k = 1; k < 5; k++) { int r = m / S + d[0] * k, c = m % S + d[1] * k; if (r < 0 || c < 0 || r >= S || c >= S) break; if (!b[r * S + c]) o.push_back(r * S + c); } }
static std::vector<int> wins(int p) { std::vector<int> o; for (int i = 0; i < N; i++) if (!b[i] && five(i, p)) o.push_back(i); return o; }
// 黒番。四を続けるだけで勝てるか。白の五になる所 w5 は呼び出し側から受け取る
static long lim; static std::unordered_set<St> bad;
static bool vcf(std::vector<int> w5) {
  if (--lim < 0) return false; if (w5.size() > 1) return false; St key(b, N); if (bad.count(key)) return false;
  std::vector<std::pair<int, int>> next; std::vector<int> nb;
  for (int m = 0; m < N; m++) if (!b[m] && (w5.empty() || w5[0] == m)) { b[m] = 1; near(m, nb); int e = -1, n = 0; for (int q : nb) if (five(q, 1)) { e = q; n++; } b[m] = 0; if (n > 1) return true; if (n == 1) next.push_back({m, e}); }
  for (auto [m, e] : next) { b[m] = 1; b[e] = 2; std::vector<int> f; near(e, nb); for (int q : nb) if (five(q, 2)) f.push_back(q); bool r = vcf(f); b[m] = b[e] = 0; if (r) return true; if (lim < 0) return false; }
  bad.insert(key); return false;
}
static std::unordered_map<St, int> tab; static std::unordered_set<St> done; static long nb = 0, nw = 0, nv = 0, used = 0; static int deep = 0;
static bool black(int d);
static bool white(int d) {   // 白番。どこに打っても黒が勝つか
  deep = std::max(deep, d); if (!wins(2).empty()) return false; int k; St s = canon(k); s += 'w'; if (done.count(s)) return true; nw++;
  bool any = false; for (int m = 0; m < N; m++) if (!b[m]) { any = true; b[m] = 2; bool r = black(d + 1); b[m] = 0; if (!r) return false; } if (!any) return false; done.insert(s); return true;
}
static bool black(int d) {
  deep = std::max(deep, d); if (!wins(1).empty()) return true; std::vector<int> w = wins(2); if (w.size() > 1) return false; int k; St s = canon(k); if (done.count(s)) return true; nb++;
  auto it = tab.find(s); if (it != tab.end()) { used++; int m = -1; for (int i = 0; i < N; i++) if (mapc(i, k) == it->second) m = i; if (b[m] || (w.size() == 1 && w[0] != m)) return false; b[m] = 1; bool r = white(d + 1); b[m] = 0; if (r) done.insert(s); return r; }
  lim = 200000; if (bad.size() > 3000000) bad.clear(); nv++; bool r = vcf(w); if (r) done.insert(s); else { printf("勝ちを確かめられない局面:\n"); for (int i = 0; i < N; i++) printf("%c%s", ".XO"[(int)b[i]], i % S == S - 1 ? "\n" : ""); } return r;
}
int main(int c, char **v) {
  FILE *f = fopen(v[1], "rb"); if (!f) return 2; char q[N + 1]; while (fread(q, 1, N + 1, f) == N + 1) { memcpy(b, q, N); int k; St s = canon(k); tab.emplace(s, mapc(q[N], k)); } fclose(f); memset(b, 0, N);
  int p = 1; for (int i = 2; i < c; i++) { b[atoi(v[i])] = p; p = 3 - p; } bool r = p == 1 ? black(0) : white(0);
  printf("%s %s 表 %zu 使った %ld 黒番 %ld 白番 %ld 四の読み %ld 深さ %d手＋四の連続\n", v[1], r ? "確認: 黒の勝ち" : "確認できない", tab.size(), used, nb, nw, nv, deep); return !r;
}
