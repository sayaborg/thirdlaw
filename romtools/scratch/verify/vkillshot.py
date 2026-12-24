"""検証 554：398 章（敵の耐久に 0 を書いて倒した時の爆発）を、自機の弾で倒した時と比べる（実）。弾の側は、敵の耐久を 1 にし、飛んでいる自機の弾をその敵の所へ置く。倒れてから 60 f に出た物を、処理ごとに数える。python3 vkillshot.py 状態…"""
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); w = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF); seen = {}
def mem():
    m = bytes(e.ram()[0x7E0000]); return (lambda a: struct.unpack_from('<H', m, a)[0]), (lambda a: struct.unpack_from('<h', m, a)[0])
def objs(W): return {a: W(a) for a in range(0x600, 0x1A00, 0x3A) if W(a + 2) == 0x8283 and W(a) >= 0x8000}
def slots(W): return {a: W(a) for a in range(0x600, 0x1A00, 2) if W(a + 2) == 0x8283 and W(a) >= 0x8000}
def after(q, h, how):
    W, S = mem(); hp0 = S(0x14D4); b = slots(W); w(q + 0xA, 0 if how == '書' else 1); C = collections.Counter(); dead = None; pts = W(0x1F4)
    for f in range(140):
        W, S = mem(); w(0x14D4, 250)
        if how == '弾' and dead is None:
            for a in range(0x10F0, 0x1286, 0x3A):
                if W(a + 2) == 0x8283 and W(a) >= 0x8000: w(a + 0x22, W(q + 0x22)); w(a + 0x26, W(q + 0x26))
        e.step(['Y'] if how == '弾' and dead is None else [])
        W, S = mem(); n = slots(W)
        if dead is None and (n.get(q) != h or (how == '書' and f == 0) or S(q + 0xA) <= 0): dead = f; hp = S(q + 0xA)
        for a, v in n.items():
            if b.get(a) != v and not 0x10F0 <= a < 0x1286 and a != 0x14CA: C['%04X' % v] += 1
        b = n
        if dead is not None and f > dead + 60: break
        if dead is None: C.clear()
    return dead, hp if dead is not None else None, dict(sorted(C.items())), '得点 %X→%X' % (pts, W(0x1F4))
for st in sys.argv[1:]:
    B = open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read(); e.load(B); done = set()
    for f in range(600):
        W, S = mem(); w(0x14D4, 250)
        if f > 20 and f % 15 == 0:
            q = next((a for a, v in slots(W).items() if a >= 0x1500 and v >= 0xA000 and W(a + 0x2A) >= 0x8000 and v not in done and 30 < S(a + 0x22) < 226 and 30 < S(a + 0x26) < 200 and 0 < S(a + 0xA) and S(a + 0x12) < 0x4000), None)
            if q:
                h = W(q); done.add(h); keep = e.save()
                for how in '書弾': e.load(keep); e.step([]); print(st, 'f%d' % f, '%04X' % h, how, after(q, h, how), flush=True)
                e.load(keep)
        e.step((['RIGHT'] if f % 90 < 40 else []) + (['B'] if f % 40 < 3 else []))
