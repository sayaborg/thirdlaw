"""検証 546：レイノス2 で、敵の側の攻撃の物（弾・誘導弾・爆発・火）が持つ当たりの点の表（物 −16）を、全部の状態で集める（実）。python3 l2foepts.py 何番目 いくつ置き [f]"""
import sys, glob, os, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e; k, n = int(sys.argv[1]), int(sys.argv[2]); N = int(sys.argv[3]) if len(sys.argv) > 3 else 500
u32 = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def pts(t):
    o = []
    for i in range(24):
        a = e.peek16(t + 4 * i); 
        if a == 0xFFFF: break
        b = e.peek16(t + 4 * i + 2); o.append(tuple(((v + 0x8000) & 0xFFFF) / 16 - 2048 for v in (a, b)))
    return o
S = sorted(os.path.basename(p) for p in glob.glob('/home/claude/rom/saturn_save/*.st'))[k::n]
for s in S:
    try: W.load(s)
    except Exception as x: print(s, 'x', str(x)[:60]); continue
    C = collections.defaultdict(collections.Counter)
    for f in range(0, N, 5):
        for _ in range(5): e.step([])
        for i in range(20, 250):
            o = W.OT + 120 * i; h = u32(o + 4)
            if not 0x06020000 <= h < 0x060C0000: continue
            t = u32(o - 16)
            if 0x06000000 <= t < 0x06100000 and t % 2 == 0: C[(h, t)][(e.peek16(o + 0xA) & 0xFF ^ 0x80) - 0x80] += 1
    for (h, t), c in sorted(C.items()):
        p = pts(t)
        if 1 < len(p) < 24: print(s, '%08X' % h, '%08X' % t, len(p), 'x%g y%g' % (max(abs(q[0]) for q in p), max(abs(q[1]) for q in p)), dict(c), flush=True)
