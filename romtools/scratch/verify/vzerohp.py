# ヴァルケン：全部の状態で、出た敵の種類ごとに耐久へ 1・0・−1 を書き、その f から枠の処理が替わるか・得点が動くかを比べて、「0 で倒れる」「負で倒れる」に分ける（検証 416 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vzerohp.py 何番目 いくつに分けて [f]
import sys, struct, glob, os; sys.path[:0] = ['romtools']
from emu import Emu
I, N = int(sys.argv[1]), int(sys.argv[2]); F = int(sys.argv[3]) if len(sys.argv) > 3 else 600
e = Emu('v'); D = 'assets/original/romdata/states/'; done = {}
mem = lambda: bytes(e.ram()[0x7E0000]); W = lambda m, a: struct.unpack_from('<H', m, a)[0]; S = lambda m, a: struct.unpack_from('<h', m, a)[0]
def P(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
def tail(sv, s, v):
    e.load(sv); P(s + 10, v); L = []
    for g in range(24):
        P(0x14D4, 256); e.step([]); m = mem(); L.append((W(m, s), S(m, s + 10) == v, W(m, 0x1F2), W(m, 0x1F4)))
    return L
for p in sorted(glob.glob(D + 'st_*.bin'))[I::N]:
    try: e.load(open(p, 'rb').read()); e.step([]); mem()
    except Exception: continue
    for f in range(F):
        P(0x14D4, 256); e.step((['RIGHT'] if f % 90 < 50 else []) + (['A'] if f % 40 < 3 else []))
        if f % 12: continue
        m = mem()
        for s in range(0x1578, 0x17BD, 0x3A):
            h = W(m, s)
            if W(m, s + 2) & 0xFF != 0x82 and h < 0x8000 or not 1 < S(m, s + 10) < 20000 or not -20 < S(m, s + 0x22) < 276 or not -20 < S(m, s + 0x26) < 244 or done.get(h, 0) > 1: continue
            sv = e.save(); a, b, c = (tail(sv, s, v) for v in (1, 0, -1)); e.load(sv)
            if c == a or [x[0] for x in c] == [x[0] for x in a] and c[-1][2:] == a[-1][2:]: r = '−1 でも変わらない'
            elif [(x[0], x[2:]) for x in b] == [(x[0], x[2:]) for x in a]: r = '負で倒れる（0 は生きる）'
            elif [(x[0], x[2:]) for x in b] == [(x[0], x[2:]) for x in c]: r = '0 で倒れる'
            else: r = 'どちらとも違う'
            if r[0] == '−' and done.get(h): continue
            done[h] = 2 if r[0] != '−' else 1
            print('%04X' % h, r, '耐久', S(m, s + 10), os.path.basename(p), 'f', f, flush=True)
