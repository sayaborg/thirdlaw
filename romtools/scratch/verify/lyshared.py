"""検証 354：レイノスの共通の処理（操縦・消える・重力・地形・砲の表・当たり・飾り）を呼ぶ物の処理を、処理ごとの表にする。
 物の処理は、主記憶の枠の先頭に書く語（move.w #番地,(aN)／(a0)+）から拾い、次の物の処理の始まりか 0x400 バイトまでを読む。 python3 lyshared.py"""
import re, struct
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
W = lambda a: struct.unpack_from('>H', r, a)[0]
SH = {0xBBBC: '消える', 0xD46E: '操縦', 0x243A: '重力', 0x185E: '地形', 0x19AE: '点の地形', 0x19C8: '点の地形2', 0xBCB2: '大気の線', 0xBD7E: '押し出し', 0xBD58: '押し出し2', 0x5EBE: '砲の表', 0xD36C: '横の加速', 0xD3A2: '歩きの加速', 0x7A30: '爆発', 0xE814: '弾', 0xE8B4: '煙'}
H = sorted({W(a + 2) for a in range(0x2000, 0xE000, 2) if W(a) in (0x30FC, 0x3CBC, 0x30BC) and 0x2000 <= W(a + 2) < 0xE000 and not W(a + 2) & 1})
def calls(a, end):
    s = set()
    while a < end:
        w = W(a)
        if w in (0x4EB9, 0x4EF9): t = struct.unpack_from('>I', r, a + 2)[0]
        elif w in (0x4EB8, 0x4EF8): t = W(a + 2)
        elif w in (0x6100, 0x6000): t = a + 2 + struct.unpack_from('>h', r, a + 2)[0]
        else: t = None
        if t in SH: s.add(SH[t])
        a += 2
    return s
for h, n in zip(H, H[1:] + [H[-1] + 0x200]):
    s = calls(h, min(n, h + 0x400))
    if s: print('%X' % h, ' '.join(sorted(s)))
