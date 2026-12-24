# net.bin → ゲームの net.js（16ビット整数にまるめて文字にする）
import struct, base64, array
b = open('net.bin', 'rb').read(); H = struct.unpack('i', b[:4])[0]; NI, NHM = 200, 80; f = array.array('f'); f.frombytes(b[4:])
w = [f[j * (NI + 1) + k] for j in range(H) for k in range(NI + 1)]; o = NHM * (NI + 1); w += [f[o + i * (NHM + 1) + j] for i in range(3) for j in list(range(H)) + [H]]
k = 32000 / max(map(abs, w)); a = array.array('h', [round(x * k) for x in w])
open('../../public/play/backgammon/net.js', 'w').write("// 自分どうしの対局だけで覚えた重み。analysis/backgammon/train.c → export.py\n(typeof globalThis !== 'undefined' ? globalThis : self).BGNET = { h: %d, k: %r, w: '%s' };\n" % (H, k, base64.b64encode(a.tobytes()).decode())); print(H, len(w), max(map(abs, w)))
