# ヴァルケン場面 6：相手が乗りこんで会話 9518 が出る所（$84:C38C：相手の画面の横 ≦ $7A ＋ 0x128）を実機で見る（検証 447 章）。会話の印 $1B7A
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; e.load(open('assets/original/romdata/states/st_s6_start.bin', 'rb').read()); last = None; talk = 0
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1500):
    m = bytes(e.ram()[0x7E0000]); talk = W(m, 0x1B7A); e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if talk and f % 16 < 3 else []); m = bytes(e.ram()[0x7E0000])
    o = [('%04X' % (W(m, s) & 0xFFFF), W(m, s + 0x22), W(m, s + 0x26), W(m, s + 0x28)) for s in range(0x1578, 0x17BC, 0x3A) if W(m, s)]; k = (W(m, 0x1B7A), tuple((q[0], q[3]) for q in o))
    if k != last or f % 100 == 0: print('f', f, '会話', W(m, 0x1B7A), '7A', W(m, 0x7A), '7A+296', W(m, 0x7A) + 296, 'カメラ', W(m, 0x19CC), '自機', W(m, 0x14EC), o); last = k
