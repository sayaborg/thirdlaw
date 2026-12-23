# ヴァルケン 場面 7 の始めの空：下から昇って破裂する弾 $82:B790（検証 471.2）。動きと、自機に当たるかを見る。使い方：python3 v7flak.py [1＝弾を自機の上に置く]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = lambda m, a: struct.unpack_from('<h', m, a)[0]; W = lambda m, a: struct.unpack_from('<H', m, a)[0]
e.load(open('assets/original/romdata/states/st_sc07_11.bin', 'rb').read()); put = len(sys.argv) > 1
A = {}; D = []; hp0 = None; over = 0; hit = 0
for f in range(1700):
    m = bytes(e.ram()[0x7E0000])
    if put and W(m, 0x19C2) > 130:
        for b in A:   # 1 つずつ自機の中心に置く
            e.data.memory.assign(0x7E0000 + b + 0x22, '<u2', W(m, 0x14EC)); e.data.memory.assign(0x7E0000 + b + 0x26, '<u2', W(m, 0x14F0)); over += 1
    live = {b for b in range(0x600, 0x1A00, 2) if m[b:b + 4] == b'\x90\xb7\x83\x82'}
    for b in live: A.setdefault(b, []).append((f, W(m, 0x19C2), S(m, b + 0x22), S(m, b + 0x26), struct.unpack_from('<i', m, b + 0x18)[0] / 65536 if 0 else S(m, b + 0x19) / 256, S(m, b + 0x1D) / 256, W(m, b + 0x12), W(m, b + 6)))
    for b in list(A):
        if b not in live: D.append(A.pop(b))
    h = W(m, 0x14FE)
    if hp0 is not None and h < hp0: hit += 1; print('耐久', f, '時計', W(m, 0x19C2), hp0, '→', h, '弾の数', len(live)) if hit < 12 else None
    hp0 = h
    e.step(['A'] if W(m, 0x1B7A) and f % 16 < 3 else [])
if put: print('重ねた回数', over, '耐久が減った回数', hit)
else:
    print('数', len(D), '出た時計', D[0][0][1], '〜', max(d[0][1] for d in D)); T = {}
    for d in D: T.setdefault((d[0][7], d[0][4], d[0][5]), []).append((d[0][6], len(d), d[0][2], d[0][3], d[-1][3]))
    for k, v in sorted(T.items()): print('絵 %04X 速さ %.2f %.2f' % k, '数', len(v), '数えの始め', min(x[0] for x in v), max(x[0] for x in v), '横の始め', min(x[2] for x in v), max(x[2] for x in v), '縦の始め', {x[3] for x in v}, '例', v[:3])
