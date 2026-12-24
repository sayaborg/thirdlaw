# 検証 590：ねらう向きの計算を ROM の表どおりに写し、横 −160〜160・縦 −120〜120 px の全部の差で、四捨五入した向きと比べる。
#  レイノス $D936（16 方位）、ヴァルケン $82:E8AA（32 方位）。使い方：python3 aimtables.py
import sys, math, collections; sys.path.insert(0, 'romtools'); import emu
R = lambda k: open(emu.ROM[k], 'rb').read()
l = R('l'); T = [l[0xD986 + 2 * i] << 8 | l[0xD987 + 2 * i] for i in range(4)]; Q = list(l[0xD98E:0xD98E + 20]); print('レイノス 区切り', T, '表', Q)
def L16(dx, dy):
    d0 = 0; a, b = dx, dy
    if a < 0: a = -a; d0 += 5
    if b < 0: d0 += 10; b = -b
    b = b or 1; q = a * 256 // b; q = 0xFFFF if q > 0xFFFF else q
    for t in T:
        if q < t: break
        d0 += 1
    return Q[d0]
bad = collections.Counter(); ex = {}; n = 0
for dx in range(-160, 161):
    for dy in range(-120, 121):
        if not (dx or dy): continue
        n += 1; w = L16(dx, dy); e = (math.floor(math.atan2(dx, dy) / (math.pi / 8) + 0.5) + 16) % 16
        if w != e: bad[(w - e) % 16] += 1; ex.setdefault((w - e) % 16, []).append((dx, dy))
print('レイノス 16 方位', n, '違い', dict(bad), {k: v[:6] for k, v in ex.items()})
# 向きから速さを引く表が、式（正弦）からずれていないか。ヴァルケン $8FDD（256 個。どのバンクかは中身で探す）、レイノスの 16 方位の表 6 つ
v = R('v'); v = v[512:] if len(v) % 0x8000 == 512 else v
for b in range(0, len(v) // 0x8000):
    t = [int.from_bytes(v[b * 0x8000 + 0xFDD + 2 * i:b * 0x8000 + 0xFDF + 2 * i], 'little', signed=True) for i in range(256)]
    if abs(abs(t[64]) - max(map(abs, t))) < 2 and abs(t[0]) < 9 and abs(t[64]) > 60: a = t[64]; print('ヴァルケン $%02X:8FDD 大きさ' % (0x80 + b), a, 'ずれ 2 以上', [(i, t[i], round(a * math.sin(i * math.pi / 128), 1)) for i in range(256) if abs(t[i] - a * math.sin(i * math.pi / 128)) >= 2])
import struct
for t in range(0x24B6, 0x2700, 0xA0):
    q = [struct.unpack_from('>i', l, t + 8 * i)[0] / 65536 for i in range(16)]; A = max(q[:16]); print('レイノス $%X 大きさ' % t, round(A, 3), 'ずれ', [(i, round(q[i], 3)) for i in range(16) if abs(q[i] - A * math.sin(i * math.pi / 8)) > 0.001 * A])
