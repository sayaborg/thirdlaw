# ヴァルケン場面 7 の始め：打ち出されてから地面へ落ちるまで（検証 468 章）。使い方：python3 v7sky.py [f数]
#  700 f から順に左・上・下・右を押して、自機が動くかを見る。会話の出入りと、処理が替わる f も出す
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc07_7.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; V = lambda m, a: struct.unpack_from('<i', m, a)[0] / 65536; last = None
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1700):
    m = bytes(e.ram()[0x7E0000]); keys = next((k for a, b, k in ((700, 800, 'LEFT'), (800, 880, 'UP'), (880, 960, 'DOWN'), (960, 1040, 'RIGHT')) if a <= f < b), None)
    q = ('%04X' % (W(m, 0x14CA) & 0xFFFF), W(m, 0x1B7A) != 0)
    if q != last or f % 40 == 0: print('f %d 時計 %d 処理 %s 会話 %d 押す %s 自機 (%d, %d) 速さ (%.2f, %.2f) 耐久 %d カメラ (%d, %d) 奥の送り %d' % (f, W(m, 0x19C2), q[0], q[1], keys, W(m, 0x14EC), W(m, 0x14F0), V(m, 0x14E2), V(m, 0x14E6), W(m, 0x14D4), W(m, 0x19CC), W(m, 0x19CE), W(m, 0x199C)))
    last = q; e.step((['A'] if f % 16 < 3 else []) if q[1] else [keys] if keys else [])
