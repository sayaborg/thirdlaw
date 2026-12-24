# レイノス2 の実機：右と跳びだけで進み（sameplay.py の path と同じ入力）、敵の弾（物体 128〜159）を出した敵（出た f に一番近い敵。64 px まで。味方 9〜18 は別に「味」）の種類ごとに、弾の数・自機から横 160・縦 112 px の中に居た f・同じ敵が続けて撃った間（f。会話の間は数えない）・記録を並べる（検証 602 章。firegap_proto.js と並べる）。使い方：python3 l2firegap.py 任務の番号 状態 [f 数 1800]
import sys, struct, collections, warnings; sys.path[:0] = ['romtools', 'tools']; warnings.filterwarnings('ignore')
from saturn_emu import Sat
from l2kinds import NAME
OT = 0x18824; e = Sat(); e.run(2); M = int(sys.argv[1]); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[2] + '.st', 'rb').read()); e.run(1); N = int(sys.argv[3]) if len(sys.argv) > 3 else 1800
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
W = lambda m, a: struct.unpack_from('>H', m, a)[0]; L = lambda m, a: struct.unpack_from('>I', m, a)[0]; d = lambda a, b: abs((a / 16 - b / 16 + 2048) % 4096 - 2048)
f = T = talk = 0; sh = set(); foe = {}; last = {}; C = collections.Counter(); S = collections.Counter(); G = collections.defaultdict(collections.Counter); R = collections.defaultdict(collections.Counter)
while f < N and T < 3 * N:
    T += 1; e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step((['A'] if T % 16 < 4 else []) if talk else ['RIGHT'] + (['A'] if f % 90 < 20 else [])); m = mem(); k = W(m, 0x18A58); talk = k >> 8 and k & 1
    if talk: continue
    f += 1; P = lambda n: (W(m, OT + 120 * n + 0x20), W(m, OT + 120 * n + 0x22)); O = [n for n in range(9, 113) if 0x060A0000 <= L(m, OT + 120 * n + 4) < 0x060B0000]
    for n in O:
        if n not in foe: h = L(m, OT + 120 * n + 4); foe[n] = ('味' if n < 19 else '') + NAME.get((M, '%X' % (h & 0xFFFFFFF)), '%X' % (h & 0xFFFFFF))
        S[foe[n]] += d(P(n)[0], 16384) < 160 and d(P(n)[1], 16384) < 112
    for n in list(foe):
        if n not in O: del foe[n]; last.pop(n, None)
    for n in range(128, 160):
        if not L(m, OT + 120 * n + 4): sh.discard(n); continue
        if n in sh: continue
        sh.add(n); q = min([(max(d(P(t)[0], P(n)[0]), d(P(t)[1], P(n)[1])), t) for t in O] or [(999, 0)]); k = foe[q[1]] if q[0] <= 64 else '----'; C[k] += 1; R[k]['%X' % (L(m, OT + 120 * n) & 0xFFFFFF)] += 1
        if k != '----':
            if q[1] in last: G[k][f - last[q[1]]] += 1
            last[q[1]] = f
print('==', sys.argv[2], 'f', f)
for k, n in C.most_common(): print('  敵', k, '弾', n, '近くに居た f', S[k], '間', ' '.join('%d×%d' % q for q in sorted(G[k].items(), key=lambda q: -q[1])[:7]), '記録', dict(R[k].most_common(4)))
