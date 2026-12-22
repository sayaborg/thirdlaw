# ヴァルケン：値 88 のますを、下から噴射（B を押し続ける）と書きこんだ上向きの速さで通れるか、通ったあと上に立つかを見る（検証 325 章）
# 使い方：python3 romtools/scratch/verify/v88.py 状態 横,縦[,v速さ] …   横・縦は自機の中心（地図の px）。v を付けると 60 f のあいだ毎 f その縦の速さを書く。付けなければ B を 60 f 押す
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st = open(sys.argv[1], 'rb').read()
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
for q in sys.argv[2:]:
    q = q.split(','); x, y = int(q[0]), int(q[1]); v = int(q[2][1:]) if len(q) > 2 else None; e.load(st); e.step([]); tr = []
    for f in range(200):
        W(0x14D4, 256)
        if f == 0: W(0x14EC, x - r(0x1C0)); W(0x14F0, y - r(0x1C2)); [W(0x14E2 + i, 0) for i in (0, 2, 4, 6)]
        if v is not None and f < 60: W(0x14E8, v & 0xFFFF)
        e.step(['B'] if v is None and f < 60 else []); tr.append(r(0x14F0) + r(0x1C2))
    print(q, '縦', tr[:70:3], '…', tr[-1], '横', r(0x14EC) + r(0x1C0))
