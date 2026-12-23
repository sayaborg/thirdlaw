# レイノス：画面の中の敵の耐久に −1 を書いて倒し、倒れてから 8 f に出た雲の数（$7A30 大・$7A24 短い・$7992・$796C）・破片 $4E18・替わった先の処理・頼まれた音を出す（検証 519 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lydieform.py 状態（.bin なし）…
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, sb, D, SLOTS
e = emu(); FOE = [a for a in SLOTS if 0xB3A0 <= a < 0xB558]; K = {0x7A30, 0x7A24, 0x7992, 0x796C, 0x4E18}
def wb(a, v): e.data.memory.assign(0xFF0000 + a, '>u1', v & 255)
for st in sys.argv[1:]:
    e.load(open(D + st + '.bin', 'rb').read()); done = set(); f = 0
    while f < 2400:
        wb(0xB044, 9); e.step(['RIGHT'] if f % 3 else ['RIGHT', 'B']); f += 1; m = mem(e)
        if f % 4: continue
        a = next((a for a in FOE if w16(m, a) and 0 < sb(m[a + 0x14]) < 100 and 20 < s16(w16(m, a + 0xC)) < 300 and 10 < s16(w16(m, a + 8)) < 215 and w16(m, a) not in done), None)
        if a is None: continue
        h, hp = w16(m, a), sb(m[a + 0x14]); done.add(h); b = {q: w16(m, q) for q in SLOTS}; C = collections.Counter(); S = []; seen = set(); wb(a + 0x14, 0xFF); q0 = 0; to = h
        for k in range(8):
            wb(0xB044, 9); e.step([]); f += 1; m = mem(e); q = w16(m, 0x8088)
            if q and q != q0: S.append('%02x' % (q - 1))
            q0 = q
            if to == h: to = w16(m, a)
            for s in SLOTS:
                if w16(m, s) in K and b[s] != w16(m, s) and s not in seen: seen.add(s); C['%X' % w16(m, s)] += 1
        print(st, '処理 %X→%X 耐久 %d' % (h, to, hp), dict(C), '音', S, flush=True)
