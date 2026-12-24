"""検証 572：ヴァルケンの物 1 つずつを追い、当たりの箱の行（＋8）が生きている間に替わる物を拾う。状態を進める間、自機の耐久を保つ。出す物：処理の番地の並びと、使った箱の行の番地と、その f 数。
 python3 vboxvary.py f 数 分け 何番目"""
import sys, glob, os, collections; sys.path[:0] = ['romtools']
from emu import Emu, ROM
N, M, K = map(int, sys.argv[1:4]); e = Emu('v'); r0 = open(ROM['v'], 'rb').read(); T = collections.defaultdict(collections.Counter); HS = collections.defaultdict(set); ST = collections.defaultdict(set); ONE = collections.defaultdict(set)
for p in sorted(glob.glob('assets/original/romdata/states/st_*.bin'))[K::M]:
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    st = os.path.basename(p)[3:-4]; cur = {}
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
        e.step((['RIGHT'] if f % 240 < 120 else ['LEFT']) + (['B'] if f % 90 < 20 else []))
        B = e.data.memory.blocks; k = max(q for q in B if q <= 0x7E1578); r = B[k]; o = 0x7E0000 - k; W = lambda a: r[o + a] | r[o + a + 1] << 8
        for s in range(0x1578, 0x17BD, 0x3A):
            h = W(s)
            if h < 0x8000: cur.pop(s, None); continue
            c = cur.get(s)
            if c is None: c = cur[s] = [h, set(), collections.Counter(), 0, h]
            b = W(s + 8)
            if c[2] and b not in c[2] and b >= 0x8000 and 0x8026 not in (b, c[3]) and c[3] >= 0x8000: ONE['%04X 処理 %04X>%04X 箱 %04X>%04X' % (c[0], c[4], h, c[3], b)].add(st)
            c[3:] = [b, h]; c[1].add(h); c[2][W(s + 8)] += 1; key = c[0]; T[key][W(s + 8)] += 1; HS[key].add(h); ST[key].add(st)
for h in sorted(T): print('%04X' % h, '|', ' '.join('%04X:%d' % q for q in T[h].most_common(12)), '|', ' '.join('%04X' % x for x in sorted(HS[h])[:12]), '|', ' '.join(sorted(ST[h])[:3]))
for q in sorted(ONE): print('ONE', q, *sorted(ONE[q])[:3])
