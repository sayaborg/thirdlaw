# レイノス2 の任務 3（試合 1 人目）の実機：60 f ごとの相手の位置（自機から px）と、誘導弾が消えた所（自機から px）を並べる（検証 601 章）。使い方：python3 l2duelpos.py 始めに待つ f [f 数 1800]
import sys, struct, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from saturn_emu import Sat
WT = int(sys.argv[1]); N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m3.st', 'rb').read()); e.run(1); OT = 0x18824; f = T = 0; pos = []; end = []; M = {}; age = {}
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
W = lambda m, a: struct.unpack_from('>H', m, a)[0]; L = lambda m, a: struct.unpack_from('>I', m, a)[0]; rel = lambda m, i: tuple(round(((v - 65536 if v > 32767 else v) / 16 + 1024) % 4096 - 2048) for v in (W(m, OT + 120 * i + 0x20), W(m, OT + 120 * i + 0x22)))
while f < N + WT and T < 3 * N:
    m = mem(); k = W(m, 0x18A58); tk = k >> 8 and k & 1; now = {i: rel(m, i) for i in range(100, 300) if L(m, OT + 120 * i + 4) == 0x06036528}
    if not tk:
        if f % 60 == 0 and f >= WT: pos.append(rel(m, 112))
        for i in M:
            if i not in now: end.append((*M[i], age.pop(i)))
        for i in now: age[i] = age.get(i, 0) + 1
        M = now
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255); e.step((['A'] if T % 16 < 4 else []) if tk else [] if f < WT else ['RIGHT'] + (['A'] if (f - WT) % 90 < 20 else [])); T += 1; f += not tk
import statistics as S
print('実機 待ち', WT, '相手（自機から）', pos); print('  誘導弾', len(end), '自機から 40 px 以内で終わり', sum(abs(x) < 40 and abs(y) < 40 for x, y, a in end), '居た f の中央', S.median(a for *_, a in end), '終わった所', [(x, y) for x, y, a in end][:40])
