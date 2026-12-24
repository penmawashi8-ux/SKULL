"""運をなくしたとき、★3の馬が脚質ごとに何秒でゴールするか。元のコード（gamekeiba/backend/horse_engine.py）を使う。"""
import os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
sys.path.insert(0, os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else HERE + '/../../../../gamekeiba') + '/backend')
import horse_engine as E
random.gauss = lambda m, s: m
for s in E.RUNNING_STYLES:
    h = E.Horse(1, 'x', 3, s); h.setup_race(); h.base_speed = (E.BASE_SPEED_MIN + E.BASE_SPEED_MAX) / 2; t = 0; half = 0
    while h.x < E.TRACK_LENGTH: h.update(.01); t += .01; half = half or (t if h.x >= E.TRACK_LENGTH / 2 else 0)
    print(f'{s} {t:.2f}秒 前半 {half:.2f}秒')
