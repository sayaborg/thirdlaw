# レイノス：全部の状態で、出た敵の処理ごとに耐久へ 1・0・−1 を書き、40 f の枠の処理の並びを比べて、「0 で倒れる」「負で倒れる」に分ける（検証 416 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lyzerohp.py 何番目 いくつに分けて [f]     当たった時にだけ耐久を見る種類は「−1 でも変わらない」に出る（lyexact0.py で見る）
import sys, glob, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s16, sb, D, SLOTS
I, N = int(sys.argv[1]), int(sys.argv[2]); F = int(sys.argv[3]) if len(sys.argv) > 3 else 600
e = emu(); done = {}; FOE = [a for a in SLOTS if 0xB3A0 <= a < 0xB558]
def wb(a, v): e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
def tail(sv, a, v):
    e.load(sv); wb(a + 0x14, v); L = []
    for g in range(40):
        wb(0xB044, 16); e.step([]); L.append(w16(mem(e), a))
    return L
for p in sorted(glob.glob(D + 'st_*.bin'))[I::N]:
    try: e.load(open(p, 'rb').read()); e.step([]); mem(e)
    except Exception: continue
    for f in range(F):
        wb(0xB044, 16); e.step(['RIGHT'] if f % 3 else ['RIGHT', 'B', 'A'][:2 + (f % 60 == 0)])
        if f % 10: continue
        m = mem(e)
        for a in FOE:
            h, hp = w16(m, a), sb(m[a + 0x14])
            if not h or not 1 < hp < 127 or not -20 < s16(w16(m, a + 0xC)) < 340 or not -20 < s16(w16(m, a + 8)) < 244 or done.get(h, 0) > 1: continue
            sv = e.save(); x, y, z = (tail(sv, a, v) for v in (1, 0, -1)); e.load(sv)
            r = '−1 でも変わらない' if z == x else '負で倒れる（0 は生きる）' if y == x else '0 で倒れる' if y == z else 'どちらとも違う'
            if r[0] == '−' and done.get(h): continue
            done[h] = 2 if r[0] != '−' else 1; print('%X' % h, r, '耐久', hp, os.path.basename(p), 'f', f, flush=True)
