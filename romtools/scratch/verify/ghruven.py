"""ガンハザード：監房を出た後のルヴェンの道案内（面 4-3D）：ghruven.py 監房を出た直後の状態.st
ルヴェン（定義 E0AA、脚本 8F2C）の横・縦を追い、面のデータの道 guide［横, 縦, 前の点からの f］の形で書く。まっすぐに進む間（ずれが 2 px まで）は 1 本にまとめる。自機は動かさない"""
import os, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from ghplay import *

if __name__ == '__main__':
    p = Play(sys.argv[1], 'ghruven'); p.save = lambda *a: None; P = []
    for f in range(3200):
        p.guard(); w = p.w(); k = p.talk(); p.step(k if k is not None else [])
        a = next((a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xE0AA), None)
        if a is None or u(w, a + 0x3A) == 0x8FF0: break
        P.append((two(w, a + 0x16) + cam(w)[0], two(w, a + 0x1A) + cam(w)[1]))
    out, i = [[*P[0], 0]], 0
    while i < len(P) - 1:
        j = i + 1
        while j + 1 < len(P) and all(abs(P[i][c] + (P[j + 1][c] - P[i][c]) * (m - i) / (j + 1 - i) - P[m][c]) <= 2 for m in range(i, j + 2) for c in (0, 1)): j += 1
        out.append([*P[j], j - i]); i = j
    print(len(P), 'f', len(out), '点'); print(str(out).replace(' ', ''))
