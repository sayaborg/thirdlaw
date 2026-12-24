# ヴァルケン・レイノス2 の実機：坂を走りながら跳んだ時の高さ px（検証 643 章。レイノスは slopehop.py、試作は slopehop_stage.js）
#  使い方：python3 slopehop_vl2.py v|l2 状態 始めの横 right|left 押す横[,…] 押す f 数   始めの横まで歩き（つかえたら跳ぶ）、60 f 立ってから走る。高さは、上がり始めた f の前の縦から頂点まで
import sys, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
g, st, X, d, Q, HO = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4].upper(), [int(q) for q in sys.argv[5].split(',')], int(sys.argv[6])
if g == 'l2':
    from saturn_emu import Sat; e = Sat(); e.run(2); B = open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read(); J = 'A'
    P = lambda a: e.peek8(a) << 8 | e.peek8(a + 1); pos = lambda: ((P(0x060189FC) << 16 | P(0x060189FE)) / 16, P(0x06018A02) / 16); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 0xBC))
else:
    from emu import Emu; e = Emu('v'); B = open('assets/original/romdata/states/' + st + '.bin', 'rb').read(); J = 'B'
    def pos(): r = e.ram()[0x7E0000]; W = lambda a: int(r[a]) | int(r[a + 1]) << 8; q = lambda v: v - 65536 if v > 32767 else v; return W(0x19CC) + q(W(0x14EC)), W(0x19CE) + q(W(0x14F0))
    hold = lambda: [e.data.memory.assign(0x7E0000 + a, '<u2', 256) for a in (0x14D4, 0x14FE)]
def step(k): hold(); e.step(k)
e.load(B); e.step([]); n = stuck = 0; last = None; w = 1 if pos()[0] < X else -1
while (X - pos()[0]) * w > 0 and n < 6000:
    p = pos()[0]; stuck = stuck + 1 if last is not None and abs(p - last) < 0.2 else 0; last = p; step(['RIGHT' if w > 0 else 'LEFT'] + ([J] if stuck > 6 and n % 60 < 40 else [])); n += 1
for f in range(60): step([])
print('着いた', pos(), n, 'f', flush=True); S = e.save(); s = 1 if d == 'RIGHT' else -1
for q in Q:
    e.load(S); step([]); T = [pos()]
    while (T[-1][0] - q) * s < 0 and len(T) < 400: step([d]); T.append(pos())
    k = max(1, min(8, len(T) - 1)); a = (T[-1 - k][1] - T[-1][1]) / max(0.01, abs(T[-1][0] - T[-1 - k][0])); H = [pos()]
    for f in range(170): step([d] + ([J] if f < HO else [])); H.append(pos())
    i = next((i for i in range(1, 60) if H[i - 1][1] - H[i][1] > 2.2), None); h = '跳ばない'
    if i is not None:
        j = i
        while j < 170 and H[j][1] <= H[j - 1][1]: j += 1
        h = '高さ %.0f  押してから %d f' % (H[i - 1][1] - H[j - 1][1], i)
    print(g, st, '横 %d 縦 %d' % T[-1], d, '傾き %.2f' % a, HO, 'f 押す', h, flush=True)
