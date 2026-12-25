// コナネの小さい盤を、最後まで読み切る。盤 R×C、黒が先に1つ取り、白がとなりを取る。
// 使い方: solve R C [細かく]   勝つのは黒か白か、はじめの取り方ごとに出す
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
typedef uint64_t u64; static int R, C; static u64 BL; static u64 nodes;
typedef struct { u64 k; } E; static u64 *T; static u64 MASK;   // k = 盤*4 + 手番*2 + 勝ち（盤は石のある所のビット。色はマスで決まる）
static u64 hsh(u64 x) { x ^= x >> 31; x *= 0x9E3779B97F4A7C15ull; x ^= x >> 29; x *= 0xBF58476D1CE4E5B9ull; return x ^ x >> 32; }
static int gen(u64 b, int t, u64 *out) {          // 次の盤を並べる。同じ向きの続け取りも別の手
  int n = 0; u64 own = b & (t ? ~BL : BL);
  while (own) { int s = __builtin_ctzll(own); own &= own - 1; int r = s / C, c = s % C;
    for (int d = 0; d < 4; d++) { int dr = d == 0 ? -1 : d == 1 ? 1 : 0, dc = d == 2 ? -1 : d == 3 ? 1 : 0; u64 x = b ^ (1ull << s); int y = r, z = c;
      for (;;) { int a = y + 2 * dr, e = z + 2 * dc; if (a < 0 || e < 0 || a >= R || e >= C) break; u64 m = 1ull << ((y + dr) * C + z + dc), g = 1ull << (a * C + e); if (!(x & m) || (b & g)) break; x ^= m; out[n++] = x | g; y = a; z = e; } } }
  return n; }
static int mob(u64 b, int t) { u64 o[256]; return gen(b, t, o); }
static int win(u64 b, int t) {                    // 手番 t が勝てるか
  u64 key = b << 2 | (u64)t << 1 | 1ull << 63, h = hsh(key) & MASK; for (int i = 0; i < 4; i++) if ((T[(h + i) & MASK] & ~1ull) == key) return T[(h + i) & MASK] & 1;
  nodes++; u64 o[256]; int n = gen(b, t, o), v = 0; int sc[256]; for (int i = 0; i < n; i++) sc[i] = mob(o[i], t ^ 1) * 4 - mob(o[i], t);
  for (int i = 0; i < n && !v; i++) { int k = i; for (int j = i + 1; j < n; j++) if (sc[j] < sc[k]) k = j; u64 x = o[k]; o[k] = o[i]; o[i] = x; int y = sc[k]; sc[k] = sc[i]; sc[i] = y; if (!win(x, t ^ 1)) v = 1; }
  int p = 0; for (int i = 0; i < 4; i++) if (!T[(h + i) & MASK]) { p = i; break; } else p = nodes & 3; T[(h + p) & MASK] = key | v; return v; }
int main(int c, char **a) {
  R = atoi(a[1]); C = atoi(a[2]); int bits = c > 3 ? atoi(a[3]) : 24; T = calloc(1ull << bits, 8); MASK = (1ull << bits) - 1; for (int i = 0; i < R * C; i++) if ((i / C + i % C) % 2 == 0) BL |= 1ull << i;
  u64 all = R * C == 64 ? ~0ull : (1ull << (R * C)) - 1; int B = 0; printf("%dx%d\n", R, C);
  for (int s = 0; s < R * C; s++) if (BL >> s & 1) { int r = s / C, q = s % C, cor = (r == 0 || r == R - 1) && (q == 0 || q == C - 1), cen = (r == R / 2 || r == (R - 1) / 2) && (q == C / 2 || q == (C - 1) / 2); if (!cor && !cen) continue; int bl = 1; printf(" 黒が(%d,%d)%s:", r + 1, q + 1, cor ? "かど" : "まん中");
    for (int d = 0; d < 4; d++) { int y = r + (d == 0 ? -1 : d == 1), z = q + (d == 2 ? -1 : d == 3); if (y < 0 || z < 0 || y >= R || z >= C) continue; int w = win(all ^ (1ull << s) ^ (1ull << (y * C + z)), 0); printf(" 白(%d,%d)→%s", y + 1, z + 1, w ? "黒の勝ち" : "白の勝ち"); if (!w) bl = 0; fflush(stdout); }
    printf(" ＝%s\n", bl ? "黒が勝てる" : "白が勝てる"); B |= bl; }
  printf(" 結論: %s  調べた局面 %llu\n", B ? "先手（黒）の勝ち" : "後手（白）の勝ち", (unsigned long long)nodes); }
