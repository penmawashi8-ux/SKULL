// 打ちかたを1つずつ変えて、CPU3人・おすすめ3人と戦わせる。  ./match 局数 読む打ちかたの局数 読む回数
#include "dai.hpp"
struct M { std::string n; Pol p; int N; }; struct O { std::string n; Pol p; };
static void table(const std::vector<M> &me, const std::vector<O> &op) { const int CH = 16; std::vector<Acc> z(me.size() * op.size()); std::mutex mu; par_(z.size() * CH, [&](int k) { int o = k / CH / me.size(), i = k / CH % me.size(); G g(k % CH + 1 + 100 * o); Acc t; Pol w[4] = {me[i].p, op[o].p, op[o].p, op[o].p}; for (int q = 0; q < me[i].N / CH; q++) { St s; deal(s, 4, g); run(s, w, g); t.add(s.rank(0), 4); } std::lock_guard<std::mutex> L(mu); z[k / CH].mg(t); });
  for (size_t o = 0; o < op.size(); o++) { printf("相手: %s 3人\n", op[o].n.c_str()); for (size_t i = 0; i < me.size(); i++) { Acc &a = z[o * me.size() + i]; printf("%s ｜%ld局 平均順位 %.3f 標準誤差 %.3f 1位 %.1f 4位 %.1f\n", me[i].n.c_str(), a.n, a.m(), a.se(), 100 * a.w / a.n, 100 * a.l / a.n); } } fflush(stdout); }
int main(int c, char **a) {
  int N = atoi(a[1]), NM = atoi(a[2]), K = atoi(a[3]); Pol R = osusume(), mc{MC}; mc.plays = K; std::vector<M> me; auto add = [&](std::string n, std::function<void(Pol &)> f) { Pol p = R; f(p); me.push_back({n, p, N}); };
  std::vector<O> op = {{"よわい", {L1}}, {"ふつう", {L2}}, {"つよい", {L3}}, {"おすすめ", R}};
  puts("== 打ちかた"); me = {{"CPUよわい", {L1}, N}, {"CPUふつう", {L2}, N}, {"CPUつよい", {L3}, N}}; add("おすすめ", [](Pol &) {}); me.push_back({"読む打ちかた", mc, NM});
  add("ペアもいつでも崩す", [](Pol &p) { p.keep = 0; }); add("2とAの組も崩さない", [](Pol &p) { p.keep = 13; }); add("上がりが見えても弱い札から", [](Pol &p) { p.fin = 0; }); add("相手の残り枚数を見ない", [](Pol &p) { p.danger = 0; }); add("ジョーカーもすぐ出す", [](Pol &p) { p.atJ = 99; }); add("ジョーカーを組にも使う", [](Pol &p) { p.wild = 1; });
  add("親で枚数の多い組から", [](Pol &p) { p.lead = 1; }); add("親で強い札から", [](Pol &p) { p.lead = 2; }); add("親で論文の式", [](Pol &p) { p.lead = 3; }); add("8を手札7枚以下まで残す", [](Pol &p) { p.at8 = 7; }); add("8を手札4枚以下まで残す", [](Pol &p) { p.at8 = 4; });
  table(me, op); auto two = std::vector<O>(op.begin() + 1, op.end());
  puts("== 強い札を残す"); me.clear(); for (int t : {99, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3}) add(t == 99 ? "すぐ出す" : "手札" + std::to_string(t) + "枚以下から", [&](Pol &p) { p.at2 = p.atA = p.atJ = t; }); table(me, two);
  struct V { std::string n; Rule r; }; std::vector<V> vs(6); vs[0].n = "パスしたら場が流れるまで出せない"; vs[0].r.bind = 1; vs[1].n = "スチールセブンなし"; vs[1].r.steal = 0; vs[2].n = "8切りなし"; vs[2].r.cut8 = 0; vs[3].n = "革命なし"; vs[3].r.rev = 0; vs[4].n = "ジョーカーなし"; vs[4].r.jokers = 0; vs[5].n = "パスしたら出せない・スチールセブンなし・ジョーカー1枚"; vs[5].r.bind = 1; vs[5].r.steal = 0; vs[5].r.jokers = 1;
  me.clear(); add("おすすめ", [](Pol &) {}); add("ペアもいつでも崩す", [](Pol &p) { p.keep = 0; }); add("上がりが見えても弱い札から", [](Pol &p) { p.fin = 0; }); add("すぐ出す", [](Pol &p) { p.atJ = 99; }); add("手札10枚以下から", [](Pol &p) { p.at2 = p.atA = p.atJ = 10; }); add("手札3枚以下から", [](Pol &p) { p.at2 = p.atA = p.atJ = 3; }); me.push_back({"CPUつよい", {L3}, N});
  for (auto &v : vs) { printf("== ルール: %s\n", v.n.c_str()); RU = v.r; table(me, {op[1], op[2]}); }
}
