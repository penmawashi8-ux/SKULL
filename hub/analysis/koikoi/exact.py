# 配られた8枚の確率を、数え上げで正確に出す（シミュレーションの検算にも使う）
from math import comb
from fractions import Fraction as F
T = comb(48, 8)
four = 12 * comb(44, 4) - comb(12, 2)            # 同じ月が4枚（2組あるものを引く）
pairs = comb(12, 4) * comb(4, 2) ** 4             # 2枚組が4つちょうど
print(f'手四 {float(F(four, T))*100:.4f}% = {T/four:.0f}回に1回')
print(f'くっつき {float(F(pairs, T))*100:.4f}% = {T/pairs:.0f}回に1回')
print(f'どちらかが2人のうち誰かに（おおよそ） {T/(four+pairs)/2:.0f}局に1回')
# 光札が手札に1枚も無い
print(f'光札が1枚も無い {comb(43,8)/T*100:.2f}%')
