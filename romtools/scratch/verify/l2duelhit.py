# レイノス2 の任務 3（試合 1 人目）の実機：撃たずに同じ動きをする自機が受けた傷を、始めに待つ f を替えて（相手の乱数の道が変わる）数える（検証 601 章）。傷は前の f からの減り。5 以下・6〜12・13 以上に分ける。使い方：python3 l2duelhit.py 待ち [f 数 1800]
import sys, struct, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m3.st', 'rb').read()); e.run(1); f = T = 0; prev = 700; C = [0, 0, 0]; S = [0, 0, 0]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800; wait = int(sys.argv[1]); OT = 0x18824; mis = 0; old = set()
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
W = lambda m, a: struct.unpack_from('>H', m, a)[0]; L = lambda m, a: struct.unpack_from('>I', m, a)[0]
while f < N + wait and T < 3 * N + wait:
    m = mem(); k = W(m, 0x18A58); tk = k >> 8 and k & 1; hp = W(m, 0x189A8); d = prev - hp; prev = hp
    if d > 0: i = 0 if d < 6 else 1 if d < 13 else 2; C[i] += 1; S[i] += d
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
    e.step((['A'] if T % 16 < 4 else []) if tk else ['RIGHT'] + (['A'] if (f - wait) % 90 < 20 else []) if f >= wait else []); T += 1
    if not tk: f += 1
print('待ち', wait, '傷の回数（5 以下・6〜12・13 以上）', C, '傷の合計', S, sum(S))
