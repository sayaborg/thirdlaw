# ヴァルケン場面 14 の飛ぶ小さい物（処理 $82:DB76 → DBBC）：出てからの f、速さ（枠の ＋18・＋1C）と位置の動き（検証 468 章）。使い方：python3 v14drone.py f数
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc14_play.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; V = lambda m, a: struct.unpack_from('<i', m, a)[0] / 65536
born = {}; was = {}
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E1582, '<u2', 1700); e.data.memory.assign(0x7E14D4, '<u2', 384); m = bytes(e.ram()[0x7E0000])
    for b in range(0x600, 0x1A00, 2):
        h = W(m, b) & 0xFFFF
        if W(m, b + 2) & 0xFFFF != 0x8283 or h not in (0xDB76, 0xDB8A, 0xDBBC): 
            if b in was: print('%04X 消えた f %d 位置 (%d, %d)' % (b, f, *was.pop(b)[1:])); 
            continue
        if b not in was: born[b] = f
        if b not in was or was[b][0] != h or (f - born[b]) % 24 == 0: print('%04X f %d 出てから %d 処理 %04X 位置 (%d, %d) 速さ (%.3f, %.3f) 向き %d 自機 (%d, %d)' % (b, f, f - born[b], h, W(m, b + 0x22), W(m, b + 0x26), V(m, b + 0x18), V(m, b + 0x1C), W(m, b + 0x2A), W(m, 0x14EC), W(m, 0x14F0)), '相手 %d 向き %04X' % (W(m, 0x159A), W(m, 0x1586) & 0xFFFF))
        was[b] = (h, W(m, b + 0x22), W(m, b + 0x26))
    e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else [])
