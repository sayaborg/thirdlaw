# ヴァルケン：壊せる区画（種類 00、処理 $82:F5F5・$F5B3）を実機で壊し、地図（区画の番号。下 8 ビット $7F:2B92・9 ビット目 $7F:1312）を当たりの値（表 $7F:1112）に直して、消えたます・足されたますを、試作のデータ（STAGE3.out.secs の cells）と比べる（検証 371 章）
# 使い方：python3 romtools/scratch/verify/vbreakmap.py 状態 [f] [物の番号]
import sys, json, subprocess; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
S = sys.argv[1]; F = int(sys.argv[2]) if len(sys.argv) > 2 else 700; K = int(sys.argv[3]) if len(sys.argv) > 3 else 0
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read()); e.step([])
R = lambda: e.ram()[0x7E0000]; W = lambda r, a: r[a] | r[a + 1] << 8; poke = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
r = R(); w = W(r, 0x1A40) * 16; O = [a for a in range(0x610, 0x1A00, 0x3A) if W(r, a) in (0xF5F5, 0xF5B3)]; a = O[K]; x, y = W(r, a + 0x22) + W(r, 0x1BC) & 0xFFFF, W(r, a + 0x26) + W(r, 0x1BE) & 0xFFFF
bits = lambda r: np.array([[r[0x11312 + (q * w + c >> 3)] >> (7 - (q * w + c & 7)) & 1 for c in range(w)] for q in range(62)])
H = 62 if w == 112 else W(r, 0x1A42) * 14 or 32; raw = lambda r: np.array([[r[0x12B92 + q * w + c] for c in range(w)] for q in range(62)]) + 256 * bits(r); att = lambda m, r: np.array(list(r[0x11112:0x11312]))[m]
m0 = raw(r); a0 = att(m0, r); poke(a + 0xA, 0xFFFF); step = []
for f in range(F):
    poke(0x14D4, 200); e.step([])
    if f % 20 == 19: step.append(int((raw(R()) != m0).sum()))
r = R(); m1 = raw(r); a1 = att(m1, r); n = lambda k: [(int(q), int(c)) for q, c in np.argwhere(k)]
gone, new, turn = n((a0 != 0) & (a1 == 0)), n((a0 == 0) & (a1 != 0)), n((a0 != 0) & (a1 != 0) & (a0 != a1)); real = set(gone)
rng = lambda L: '横 %d〜%d 縦 %d〜%d' % (min(c for q, c in L) * 16 - x, max(c for q, c in L) * 16 + 16 - x, min(q for q, c in L) * 16 - y, max(q for q, c in L) * 16 + 16 - y) if L else '—'
print(S, '物 (%d,%d) 書きかえ表 %X' % (x, y, W(r, a + 0x10)), '書きかわったます', int((m0 != m1).sum()), '20 f ごと', step[:8], '｜当たりが消えた %d（物から %s）' % (len(gone), rng(gone)), '足された %d（%s）' % (len(new), rng(new)), '形が変わった', len(turn), [('%X→%X' % (a0[q], a1[q])) for q, c in map(lambda t: t, turn)][:8])
J = json.loads(subprocess.run(['node', '-e', "const D=require('./src/data.js').DATA||require('./src/data.js');console.log(JSON.stringify(D.STAGE3.out.secs))"], capture_output=True, text=True).stdout)
q = next((q for q in J if abs(q['x'] - x) < 4 and abs(q['y'] - y) < 4), None)
if q: P = {(c[1] // 16, c[0] // 16) for c in q['cells']}; f = lambda L: rng(sorted(L)); print('  副番号 %X 試作の消えるます %d' % (q['sub'], len(P)), '一致', len(P & real), '試作だけ消える', len(P - real), f(P - real), '原作だけ消える', len(real - P), f(real - P))
