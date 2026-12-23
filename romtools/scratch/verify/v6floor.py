# ヴァルケン場面 6：相手・味方・自機が、どの高さに立つか（母艦の甲板か、手前の地面か。検証 473 章）。地面に立つ処理の間の足場の高さ（画面の縦）を数える。使い方：python3 v6floor.py f の数 [自機を動かすキー]
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s6_start.bin', 'rb').read()); C = collections.Counter(); X = {}; last = -1; key = sys.argv[2:3]
def W(a): return struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4, '<u2', 300); e.data.memory.assign(0x7E15BC, '<u2', 1600); talk = W(0x1B7A); e.step((['A'] if f % 16 < 3 else []) if talk else (key if f > 3000 else []))
    c = W(0x19C2)
    if f < 800 or c == last or talk: continue
    last = c; cam = W(0x19CC)
    for n, b in (('自機', 0x14CA), ('味方', 0x1578), ('相手', 0x15B2)):
        o = 0; h = W(b) & 0xFFFF; vy = W(b + 0x1E) if b != 0x14CA else W(0x14E8); fr = W(b + (0x1C if b != 0x14CA else 0x1C))
        if h and vy == 0 and fr == 0: k = (n, '%04X' % h, W(b + 0x26)); C[k] += 1; q = X.setdefault(k, [9999, -9999]); x = W(b + 0x22) + cam; q[0] = min(q[0], x); q[1] = max(q[1], x)
for k, v in C.most_common(24): print(k, v, 'f、地図の横', X[k])
