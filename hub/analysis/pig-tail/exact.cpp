// 検算: 全員が輪からめくるだけのとき、1ラウンドで山を引き取る回数の平均を、残り枚数の漸化式で正確に出す
#include <cstdio>
#include <algorithm>
double f[14][14][14][14][5];  // 残りの枚数（4マーク）と、台札のマーク（4=台札なし）
int main() {
  for (int a = 0; a < 14; a++) for (int b = 0; b < 14; b++) for (int c = 0; c < 14; c++) for (int d = 0; d < 14; d++) for (int t = 0; t < 5; t++) {
    int L[4] = {a, b, c, d}, n = a + b + c + d; double v = 0; if (n) for (int s = 0; s < 4; s++) if (L[s]) { L[s]--; v += (L[s] + 1.0) / n * (s == t ? 1 + f[L[0]][L[1]][L[2]][L[3]][4] : f[L[0]][L[1]][L[2]][L[3]][s]); L[s]++; } f[a][b][c][d][t] = v; }
  printf("引き取る回数の平均 %.4f\n", f[13][13][13][13][4]); printf("2枚目がぶつかる確率 マークだけ %.2f%% 数字も %.2f%%\n", 100 * 12. / 51, 100 * 15. / 51);
}
