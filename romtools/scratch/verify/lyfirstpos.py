"""検証 352：レイノスの枠に物が入った最初の f の位置（横＝＋C・縦＝＋8、画面 px）と速さを、種類を選ばず全部集める。
 くじは速く回す。1 f 見たら枠を空ける（自機側の枠の先頭と飾りは残す）。 python3 lyfirstpos.py 状態 f"""
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, F = sys.argv[1], int(sys.argv[2]); e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
R = collections.defaultdict(list); m = mem(e); prev = {a: w16(m, a) for a in range(0xB030, 0xB710, 0x2C)}
for f in range(F):
    w(0xF0BC, 0x1000); e.step([]); m = mem(e)
    for a in range(0xB05C, 0xB710, 0x2C):
        h = w16(m, a)
        if h and not prev.get(a): R[h].append((s32(m, a + 0xC), s32(m, a + 8), s32(m, a + 0x1E), s32(m, a + 0x22))); w(a, 0); h = 0
        prev[a] = h
r = lambda l: ','.join('%g' % x for x in sorted(set(round(v, 2) for v in l))) if len(set(round(v, 2) for v in l)) < 5 else '%g〜%g' % (min(l), max(l))
for h, l in sorted(R.items()): print(S, '%X' % h, len(l), '横', r([q[0] for q in l]), '縦', r([q[1] for q in l]), '速さ', r([q[2] for q in l]), r([q[3] for q in l]))
