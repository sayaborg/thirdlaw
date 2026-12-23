# レイノス2：出た敵の処理ごとに耐久へ 1・0・−1 を書き、30 f の枠の処理の並びを比べて、「0 で倒れる」「負で倒れる」に分ける（検証 416 章）
#  使い方：python3 -W ignore romtools/scratch/verify/l2zerohp.py 状態…
import sys, gzip; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); D = 'assets/original/romdata/states/leynos2/'; done = {}
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
A = [0x06018824 + 120 * n for n in range(81, 128)]
def tail(sv, a, v):
    e.load(sv); W16(a + 0x1C, v); R = []
    for g in range(30): W16(0x060189A8, 160); e.step([]); R.append(L(a + 4))
    return R
for st in sys.argv[1:]:
    try: e.load(gzip.open(D + st + '.st.gz').read()); e.run(1)
    except Exception: continue
    for f in range(360):
        W16(0x060189A8, 160); e.step(['RIGHT'])
        if f % 30: continue
        for a in A:
            h, hp = L(a + 4), e.peek16(a + 0x1C)
            if not 0x06030000 <= h < 0x060C0000 or not 1 < hp < 0x4000 or done.get(h, 0) > 1: continue
            sv = e.save(); x, y, z = (tail(sv, a, v) for v in (1, 0, -1)); e.load(sv)
            r = '−1 でも変わらない' if z == x else '負で倒れる（0 は生きる）' if y == x else '0 で倒れる' if y == z else 'どちらとも違う'
            if r[0] == '−' and done.get(h): continue
            done[h] = 2 if r[0] != '−' else 1; print('%08X' % h, r, '耐久', hp, st, 'f', f, flush=True)
