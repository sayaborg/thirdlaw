"""検証 355：レイノスの全部の状態で、物の耐久（＋$14）を出た f・1 f 後・4 f 後・30 f 後・最後に読み、処理ごとにまとめる。物の弾は消さない。 python3 lyhptrace.py 状態 f"""
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, D
S, F = sys.argv[1], int(sys.argv[2]); e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
m = mem(e); HP = w16(m, 0xB044); T = {}; R = collections.Counter()
for f in range(F):
    w(0xF0BC, 0x200); w(0xB044, HP); e.step([]); m = mem(e)
    for a in range(0xB05C, 0xB710, 0x2C):
        h = w16(m, a); t = T.get(a)
        if h == 0:
            if t: R[('%X' % t[0], ' '.join(t[2]))] += 1
            T.pop(a, None); continue
        if not t: t = T[a] = [h, f, [], None]
        v = int(m[a + 0x14])
        if v != t[3] and len(t[2]) < 7: t[2].append('%d:%d' % (f - t[1], v)); t[3] = v
for t in T.values(): R[('%X' % t[0], ' '.join(t[2]))] += 1
for (h, s), n in sorted(R.items()):
    if len(s.split()) > 1: print(S, h, s, '×%d' % n)
