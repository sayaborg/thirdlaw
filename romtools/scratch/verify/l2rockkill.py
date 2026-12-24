# レイノス2 任務 2 の実機：落石 $060A9584 が割れる f ごとに、大きさ・生きた f・近い味方までの px・近い弾（物体の番号と処理）・自機が当たったかを並べる（検証 608 章）。使い方：python3 l2rockkill.py [f 数 900]
import sys, struct, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, 'romtools')
from saturn_emu import Sat
N = int(sys.argv[1]) if len(sys.argv) > 1 else 900
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m2.st', 'rb').read()); e.run(1); OT = 0x06018824
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
f = T = 0; tk = 0; last = 700; old = {}; prev = {}
while f < N and T < 3 * N:
    T += 1; e.step((['A'] if T % 16 < 4 else []) if tk else ['RIGHT'] + (['A'] if f % 90 < 20 else [])); m = mem()
    W = lambda a: struct.unpack_from('>H', m, a - 0x6000000)[0]; L = lambda a: struct.unpack_from('>I', m, a - 0x6000000)[0]; k = W(0x6018A58); tk = k >> 8 and k & 1; hp = W(0x60189A8)
    if tk: last = hp; continue
    f += 1; O = {n: (L(OT + 120 * n + 4), W(OT + 120 * n + 0x20) / 16 - 1024, W(OT + 120 * n + 0x22) / 16 - 1024, W(OT + 120 * n + 0x10), W(OT + 120 * n + 0x1C)) for n in range(4, 160) if L(OT + 120 * n + 4)}
    R = {n: o for n, o in O.items() if 0x60A9500 <= o[0] < 0x60A9900}; S = {}
    for n, o in R.items():
        dying = o[0] == 0x60A96E0
        if n in old and not dying: S[n] = old[n]
        elif not dying: S[n] = f
        if dying or (n in old and n not in R):
            bl = sorted((round(max(abs(q[1] - o[1]), abs(q[2] - o[2]))), i, '%X' % q[0]) for i, q in {**prev, **O}.items() if i >= 113 or i < 9)[:2]; al = min((round(max(abs(q[1] - o[1]), abs(q[2] - o[2]))), i) for i, q in O.items() if 9 <= i <= 18)
            print(f, '岩', n, '大きさ', o[3] & 7, '生きた', f - old.get(n, f), '自機から', round(o[1]), round(o[2]), '味方', al, '弾', bl, '傷', max(0, last - hp))
    old = S; prev = O; last = hp
    if hp < 400: e.poke8(0x60189A8, 2); e.poke8(0x60189A9, 0xBC); last = 700
