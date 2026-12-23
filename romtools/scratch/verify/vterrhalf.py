# ヴァルケン：地形を見る処理（$82:A2E6・85DF・865D＝上下に体の半分、8662・A80D など＝位置の点）を使う物の、ひな形の ＋10（体の半分の高さ）を ROM から拾う（検証 454 章）
# 使い方：python3 romtools/scratch/verify/vterrhalf.py
import struct
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); at = lambda b, a: (b & 0x7F) * 0x8000 + a - 0x8000; W = lambda b, a: struct.unpack_from('<H', r, at(b, a))[0]
B = r[at(0x82, 0x8000):at(0x82, 0x8000) + 0x8000]
FT = {0x85DF: '足もと', 0xA2E6: '上・中・下', 0x865D: '上・中', 0x8662: '点', 0xA80D: '点', 0xA7F1: '点', 0xA7FF: '点', 0xA819: '点', 0xA825: '点'}
use = sorted((0x8000 + i, FT[W(0x82, 0x8001 + i)]) for i in range(0x7FFD) if B[i] in (0x20, 0x4C) and W(0x82, 0x8001 + i) in FT)
tm = {}
for b in (0x82, 0x84):
    for a in range(0x8000, 0xFFF0):
        i = at(b, a)
        if r[i] == 0xA0 and r[i + 3] in (0x20, 0x22) and struct.unpack_from('<H', r, i + 4)[0] in (0x82A4, 0x827B, 0x8252, 0x81DF, 0x8169):
            t = struct.unpack_from('<H', r, i + 1)[0]
            if t >= 0x9000: tm.setdefault(t, []).append('%X:%04X' % (b, a))
print('呼ぶ所', len(use)); print(' '.join('%04X%s' % u for u in use))
for t in sorted(tm):
    h = W(0x83, t); near = [('%04X' % a, k) for a, k in use if h <= a < h + 0x90]
    print('ひな形 %04X' % t, '処理 %04X' % h, '耐久', W(0x83, t + 10), '＋10', W(0x83, t + 0x10), '近くで引く', near[:3], '作る所', tm[t][:3])
