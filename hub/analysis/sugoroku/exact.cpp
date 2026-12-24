// 検算: 指示のない盤で、何回目にゴールするかの確率を式で出し、席ごとの勝つ確率を計算する
#include <cstdio>
int main() { double p[32] = {1}, T[40] = {}; for (int k = 1; k <= 31; k++) { double q[32] = {}; for (int i = 0; i < 31; i++) for (int d = 1; d <= 6; d++) { if (i + d >= 31) T[k] += p[i] / 6; else q[i + d] += p[i] / 6; } for (int i = 0; i < 32; i++) p[i] = q[i]; }
  double e = 0; for (int k = 1; k < 40; k++) e += k * T[k]; printf("ゴールまで振る回数の平均 %.4f\n", e);
  for (int n = 2; n <= 4; n++) { printf("%d人 席ごとの1位", n); for (int s = 0; s < n; s++) { double w = 0; for (int k = 1; k < 40; k++) { double a = 0, b = 0; for (int j = k; j < 40; j++) a += T[j]; b = a - T[k]; double x = T[k]; for (int i = 0; i < n; i++) if (i != s) x *= i < s ? b : a; w += x; } printf(" %.3f", 100 * w); } puts(""); } }
