#!/usr/bin/env python3
"""録った場面を並べて見る。python3 sheet.py <作業フォルダ> <出力.png> ゲーム…（場面ごとに、はじめ・中ほど・終わり）"""
import json,sys
from PIL import Image
w,out,G=sys.argv[1],sys.argv[2],sys.argv[3:];rows=[]
for g in G:
    r=json.load(open(f'{w}/{g}/rec.json'));L=[]
    for a,b in r['segs']:
        for t in (a+.05,(a+b)/2,b-.05):
            f=[x[1] for x in r['fr'] if x[0]<=t+.001][-1];L.append(Image.open(f'{w}/{g}/f/{f}').resize((225,285)))
    rows.append(L)
im=Image.new('RGB',(229*max(map(len,rows)),289*len(rows)),'white')
for y,L in enumerate(rows):
    for x,i in enumerate(L): im.paste(i,(x*229+(x//3)*0,y*289))
im.save(out)
