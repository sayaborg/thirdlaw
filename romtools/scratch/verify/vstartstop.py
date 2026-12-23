# ヴァルケン：場面 N の始めに自機が着く所と止まる所、そのあと勝手に動くか（検証 473 章）。場面の移し方は vscenestart.py と同じ。使い方：python3 vstartstop.py N [f の数] [左右のキー]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
N = int(sys.argv[1]); F = int(sys.argv[2]) if len(sys.argv) > 2 else 700; K = sys.argv[3:4]
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin', 'rb').read())
def R(a): return struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v)
W(0x19D0, N - 1); W(0x202, 0); W(0x1FE, 2); W(0x14D2, 0x8026); st = None; seq = []; px = None; run = 0; out = []
for f in range(F + 1500):
    W(0x14D4, 256); talk = R(0x1B7A); e.step(['B'] if talk and f % 16 < 3 else (K if st is not None and not talk else []))
    if st is None:
        if R(0x19D0) == N and f > 60 and R(0x14CA): st = f
        else: continue
    if talk: continue
    x, y, h = R(0x14EC) + R(0x19CC), R(0x14F0) + R(0x19CE), R(0x14CA) & 0xFFFF; seq.append((x, y, h, R(0x14EC), R(0x14F0)))
    if len(seq) > F: break
y0 = [q[1] for q in seq]; lay = next((i for i in range(20, len(seq) - 12) if len(set(y0[i:i + 12])) == 1 and y0[i - 1] != y0[i]), None)
print('場面', N, K, '会話を除いた f。始め', seq[0][:2], '| 高さが決まる', lay, lay and seq[lay][:2], '| 横が止まる', end=' ')
if lay: s = next((i for i in range(lay, len(seq) - 40) if len({q[0] for q in seq[i:i + 40]}) == 1), None); print(s, s and seq[s][:2], end=' ')
print('| 100 f ごと', [(i, q[0], q[1], '%04X' % q[2]) for i, q in enumerate(seq) if i % 100 == 0][:9])
