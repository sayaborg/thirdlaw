# レイノス2 の実機：自機が傷を受けた f の前後で、自機（1024, 1024）のそばにいる敵の弾（物体 128〜159）の記録・残りの数・位置と、傷を並べる（検証 599 章）。
# 使い方：python3 l2shotstay.py 状態 [f 数 1400] [右を押すか 1]
import sys, struct; sys.path.insert(0, 'romtools')
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1); N = int(sys.argv[2]) if len(sys.argv) > 2 else 1400; R = ['RIGHT'] if len(sys.argv) < 4 or sys.argv[3] == '1' else []
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
W = lambda m, a: struct.unpack_from('>H', m, a - 0x06000000)[0]; L = lambda m, a: struct.unpack_from('>I', m, a - 0x06000000)[0]; s = lambda v: v - 65536 if v > 32767 else v
f = T = talk = 0; prev = []; run = 0; best = {}
while f < N and T < 3 * N:
    T += 1; e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step((['A'] if T % 16 < 4 else []) if talk else R + (['A'] if f % 90 < 20 else [])); m = mem(); k = W(m, 0x06018A58); talk = k >> 8 and k & 1
    if talk: continue
    f += 1; hp = 700 - W(m, 0x060189A8); now = []
    for n in list(range(20, 81)) + list(range(113, 249)):
        a = OT + 120 * n
        if L(m, a + 4) in (0x06035374, 0x06035380) and abs(s(W(m, a + 0x20)) / 16 - 1024) < 60 and abs(s(W(m, a + 0x22)) / 16 - 1010) < 50: now.append('%d 記録 %08X (%.0f,%.0f) +1C %d' % (n, L(m, a), s(W(m, a + 0x20)) / 16 - 1024, s(W(m, a + 0x22)) / 16 - 1024, s(W(m, a + 0x1C))))
    if hp > 0: print(f, '傷', hp, '｜前', ' / '.join(prev), '｜今', ' / '.join(now))
    prev = now
