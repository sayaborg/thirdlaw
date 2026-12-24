# レイノス2 の実機：sameplay.py の path と同じ入力で、敵の弾（物体 128〜159）が出た時に、いちばん近い物の番号・処理と、当たった傷を並べる（検証 599 章）。使い方：python3 l2pathshots.py 状態 [f 数 1800]
import sys, struct, collections, warnings; sys.path.insert(0, 'romtools')
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1); N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
W = lambda m, a: struct.unpack_from('>H', m, a - 0x06000000)[0]; L = lambda m, a: struct.unpack_from('>I', m, a - 0x06000000)[0]; d = lambda a, b: abs((a / 16 - b / 16 + 2048) % 4096 - 2048)
f = T = 0; talk = 0; sh = {}; C = collections.defaultdict(lambda: [0, 0]); foe = {}
while f < N and T < 3 * N:
    T += 1; e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step((['A'] if T % 16 < 4 else []) if talk else ['RIGHT'] + (['A'] if f % 90 < 20 else [])); m = mem(); k = W(m, 0x06018A58); talk = k >> 8 and k & 1
    if talk: continue
    f += 1; P = lambda n: (W(m, OT + 120 * n + 0x20), W(m, OT + 120 * n + 0x22)); me = (L(m, 0x060189FC) & 65535, W(m, 0x06018A02))
    O = {n: L(m, OT + 120 * n + 4) for n in range(9, 113) if 0x060A0000 <= L(m, OT + 120 * n + 4) < 0x060B0000}
    for n in O:
        if n not in foe: foe[n] = f; print(f, '物 %d 処理 %08X 自機から %d,%d 耐久 %d' % (n, O[n], (P(n)[0] - me[0] + 98304) % 65536 // 16 - 2048, (P(n)[1] - me[1] + 98304) % 65536 // 16 - 2048, W(m, OT + 120 * n + 0x1C)))
    for n in list(foe):
        if n not in O: del foe[n]
    for n in range(128, 160):
        if L(m, OT + 120 * n + 4):
            if n not in sh: q = min(O, key=lambda t: d(P(t)[0], P(n)[0]) + d(P(t)[1], P(n)[1]), default=None); sh[n] = q; C[q][0] += 1
        else: sh.pop(n, None)
    hp = W(m, 0x060189A8)
    if hp < 700: C['傷'][0] += 1; C['傷'][1] += 700 - hp; print(f, '傷', 700 - hp, ' '.join('%d:%d,%d' % (n, (P(n)[0] - me[0] + 98304) % 65536 // 16 - 2048, (P(n)[1] - me[1] + 98304) % 65536 // 16 - 2048) for n in list(O) + [n for n in range(113, 300) if L(m, OT + 120 * n + 4)] if d(P(n)[0], me[0]) < 60 and d(P(n)[1], me[1]) < 80), '処理', ' '.join('%d=%08X' % (n, L(m, OT + 120 * n + 4)) for n in range(113, 300) if L(m, OT + 120 * n + 4) and d(P(n)[0], me[0]) < 60 and d(P(n)[1], me[1]) < 80))
print(sys.argv[1], '物の番号ごとの弾の数', {k: v[0] for k, v in C.items() if k != '傷'}, '傷 [回, 合計]', C['傷'])
