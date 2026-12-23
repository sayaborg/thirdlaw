# ヴァルケン：壊れた時に地図を書きかえる、区画（種類 00）以外の物の書きかえ表を解き、当たりが変わるますを数える（検証 407 章）
#  固定砲台（種類 0A。副番号の行 $83:9332 → ＋6 が表。バンク $85）と、場面 7 の砲（種類 2E。表 $85:EE70）、台本が出す塗りの係（$84:F38F。値 $85 の 4 語 ＋ 番号の列）
# 使い方：python3 -W ignore romtools/scratch/verify/vgunmap.py
import json, struct, sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np, emu
r = open(emu.ROM['v'], 'rb').read(); W = lambda b, a: struct.unpack_from('<H', r, (b & 127) * 0x8000 + (a & 0x7FFF))[0]; s = lambda v: v - 65536 if v > 32767 else v
S = 'assets/original/romdata/'; O = json.load(open(S + 'scenes/objects.json')); e = emu.Emu('v')
def rows(a):
    L = []
    while W(0x85, a) < 0x8000 and len(L) < 80: L.append((W(0x85, a), s(W(0x85, a + 2)), s(W(0x85, a + 4)))); a += 6
    return L
for sc, st in ((0, 'st_bot_4800'), (2, 'st_s3_landed'), (3, 'st_s3_boss2'), (4, 'st_s4_late'), (7, 'st_sc07_play'), (9, 'st_sc09_late'), (10, 'st_sc10_mid'), (16, 'st_sc16_play')):
    e.load(open(S + 'states/%s.bin' % st, 'rb').read()); e.step([]); m = e.ram(); b = bytes(m[0x7E0000]); b = b if len(b) > 0x10000 else b + bytes(m[0x7F0000]); V = b[0x11112:0x11312]
    try: M, A = np.load(S + 'scenes/scene_%02x_raw.npy' % sc), np.load(S + 'scenes/scene_%02x_attr.npy' % sc)
    except OSError: print('場面', sc, '地図なし'); continue
    print('場面', sc, '状態の場面', struct.unpack_from('<H', b, 0x19D0)[0], '番号と当たりの表の食い違い', sum(V[int(q)] != int(a) for q, a in zip(M.ravel(), A.ravel())), '0A', sum(q[0] == 0x0A for q in O.get(str(sc), [])), '2E', sum(q[0] == 0x2E for q in O.get(str(sc), [])))
    for k, x, y, sub in O.get(str(sc), []):
        if k == 0x0A: a = W(0x84, 0) and W(0x83, W(0x83, 0x9332 + sub) + 6); 
        elif k == 0x2E: a = 0xEE70
        else: continue
        if not a: continue
        out = []
        for n, dx, dy in rows(a):
            R, C = (y + dy) // 16, (x + dx) // 16
            if 0 <= R < A.shape[0] and 0 <= C < A.shape[1] and A[R, C] != V[n]: out.append('(%d,%d) %02X→%02X' % (C * 16, R * 16, A[R, C], V[n]))
        print('  種類 %02X 副 %d (%d,%d) 表 %04X %d 区画' % (k, sub, x, y, a, len(rows(a))), '当たりが変わる', len(out), out[:12])
print('塗りの係', {hex(a): [hex(W(0x85, a + 2 * i)) for i in range(12)] for a in (0x81CE,)})
