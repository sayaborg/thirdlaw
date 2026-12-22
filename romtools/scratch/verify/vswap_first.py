# ヴァルケン：Y を押したまま X で武器を替えた時、選んだ武器が最初に撃つまでの f を、武器の組 20 通りで測る（試作 395。検証 373.3 の続き）
# 使い方：python3 romtools/scratch/verify/vswap_first.py 状態 [腕の姿を先に合わせて待つ f]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); R = lambda: e.ram()[0x7E0000]; W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(R())
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
S = lambda: {(a, W(a)) for a in range(0x112A, 0x1286, 0x3A) if W(a)}
N = ['VULCAN', 'LASER', 'MISSILE', 'PUNCH', 'NAPALM']
for wp in range(5):
    for to in range(5):
        if to == wp: continue
        e.load(b); e.step([])
        own = lambda: [poke(0x66 + 2 * i, 1 if i in (wp, to) else 0) for i in range(5)]
        own(); n = 0
        while W(0x1F0) != wp and n < 6: e.step(['X']); [e.step([]) for _ in range(40)]; n += 1
        for i in range(5): poke(0x5C + 2 * i, 40)
        for _ in range(60): e.step([])
        shot = None
        for f in range(80):
            p = S(); e.step(['Y'])
            if S() - p or (wp == 1 and W(0x5E) < 39): break
        p = S(); la = W(0x5E); e.step(['X', 'Y']); same = first = None; pose = []
        for f in range(1, 90):
            q = S(); g = W(0x1986)
            if not pose or pose[-1][1] != '%04X' % g: pose.append((f, '%04X' % g))
            if same is None and W(0x1974) == to: same = f
            new = [x for x in q if x[0] not in [y[0] for y in p]] 
            if same and first is None and ((to == 1 and W(0x5E) < la) or (to != 1 and new)): first = f
            if first: break
            p = q; la = W(0x5E); e.step(['Y'])
        print(sys.argv[1], N[wp], '→', N[to], W(0x1F0) == to, '働く', same, '最初の弾', first, '腕の姿', pose[:6])
