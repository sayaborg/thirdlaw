# ヴァルケン：武器の力（$7E005C〜）を減らしてから、その武器を持ったまま／ほかの武器に替えて待ち、戻り方を見る（検証 422 章）
#  使い方：python3 romtools/scratch/verify/vpowerback.py 状態
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
N = ['VULCAN', 'LASER', 'MISSILE', 'PUNCH', 'NAPALM']
def to(w):
    n = 0
    while W(0x1F0) != w and n < 6: e.step(['X']); [e.step([]) for _ in range(30)]; n += 1
    return W(0x1F0) == w
for wp in range(5):
    for other in (0, 1):
        ot = (4 if wp == 0 else 0); e.load(b); e.step([]); [poke(0x66 + 2 * i, 1 if i in (wp, ot) else 0) for i in range(5)]; ok = to(wp); ok2 = to(ot) if other else ok
        poke(0x5C + 2 * wp, 4); log = []; p = 4
        for f in range(400):
            poke(0x14D4, 200) if W(0x14D4) < 100 else None
            e.step([]); v = W(0x5C + 2 * wp)
            if v != p: log.append((f, v)); p = v
        r = to(wp) if other else None
        print(sys.argv[1], N[wp], '替えて待つ' if other else '持ったまま待つ', ok and ok2, '4 から', log[:5], '…', log[-1:], '終わり', p, '持ち直した直後' if other else '', W(0x5C + 2 * wp) if other else '', flush=True)
