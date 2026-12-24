"""検証 572：レイノスの敵 1 つずつを追い、生きている間に当たりの箱の番号（＋10 の上のバイト）・絵の組が替わる物を拾う。自機の耐久は保つ。
 python3 lyboxvary.py f 数 分け 何番目"""
import sys, glob, os, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import Emu, mem, w16
N, M, K = map(int, sys.argv[1:4]); e = Emu('l'); ONE = collections.defaultdict(collections.Counter); SEEN = collections.Counter()
for p in sorted(glob.glob('assets/original/romdata/states/leynos/st_*.bin'))[K::M]:
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    st = os.path.basename(p)[3:-4]; cur = {}; hp = None
    for f in range(N):
        m = mem(e)
        if hp is None: hp = w16(m, 0xB044)
        e.data.memory.assign(0xFFB044, '>u2', hp)
        e.step((['RIGHT'] if f % 240 < 120 else ['LEFT']) + (['B'] if f % 90 < 20 else [])); m = mem(e)
        for s in range(0xB3A0, 0xB559, 0x2C):
            h = w16(m, s) << 16 | w16(m, s + 2)
            if not h >> 16: cur.pop(s, None); continue
            b = w16(m, s + 0x10) >> 8; c = cur.get(s)
            if c is None: cur[s] = [h, h, b]; SEEN['%X' % h] += 1; continue
            if c[2] != b: ONE['%X' % c[0]]['処理 %X>%X 箱 %02X>%02X %s 耐久 %d' % (c[1], h, c[2], b, st, w16(m, s + 0x14))] += 1
            c[1:] = [h, b]
print('SEEN', dict(SEEN))
for q in sorted(ONE): print('ONE', q, ONE[q].most_common(4))
