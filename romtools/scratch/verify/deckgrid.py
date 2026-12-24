# ヴァルケン場面 5 の実機：甲板が来る前から画面の (横, 縦) に居て、時計 2800 まで何もせず、そのあと下を押す。甲板に立てるか（場面 6 へ移るか。検証 619 章）。使い方：python3 deckgrid.py 横,… 縦,…
import sys, struct, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); K = [0]
def W(a): return struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def put(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
def step(k): K[0] += 1; put(0x14D4, 300); put(0x14FE, 300); e.step((['A'] if K[0] % 16 < 3 else []) if W(0x1B7A) else k)
e.load(open('assets/original/romdata/states/st_s5_play.bin', 'rb').read()); e.step([])
while W(0x19C2) < 2400: step([])
S = e.save(); UP = len(sys.argv) > 3   # 3 つ目に何か書くと、下の前に上を 30 f 押す
for X in map(int, sys.argv[1].split(',')):
    o = []
    for Y in map(int, sys.argv[2].split(',')):
        e.load(S); e.step([]); n = 0; c0 = None
        for f in range(1100):
            if f < 2: put(0x14EC, X); put(0x14F0, Y)
            if W(0x19D0) != 5 or W(0x14CA) == 0: break
            c0 = W(0x19C2); q = (W(0x14EC), W(0x14F0)); step(['UP'] if UP and 2800 <= c0 < 2830 else ['DOWN'] if c0 >= 2800 else [])
        o.append('%d:%s 時計%d %s' % (Y, '場面 %d' % W(0x19D0) if W(0x19D0) != 5 else 'やられた' if W(0x14CA) == 0 else 'そのまま', c0, q))
    print('横', X, ' | '.join(o), flush=True)
