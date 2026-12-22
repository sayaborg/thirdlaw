# ヴァルケン場面 16：大型の敵（種類 7E、$FBE4）が出る時のカメラと自機の位置を、自機をふつうに走らせて見る（検証 383 章）
# 使い方：python3 romtools/scratch/verify/v16big.py [f 数] [hold＝画面の縦 100 に浮かせる｜hold=Y で縦 Y] [jump＝時々跳ぶ]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc16_play.bin', 'rb').read())
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
N = int(sys.argv[1]); hold = next((int((a + '=100').split('=')[1]) for a in sys.argv[2:] if a.startswith('hold')), 0); jump = 'jump' in sys.argv; was = False
for f in range(N):
    W(0x14D4, 256)
    if hold:
        W(0x14EC, 128); W(0x14F0, hold)
        for i in (0, 2, 4, 6): W(0x14E2 + i, 0)
    e.step(['B'] if jump and f % 90 < 45 else [])
    b = next((b for b in range(0x610, 0x1A00, 0x3A) if (r(b) & 65535) in (0xFBE4, 0xFBF3)), None)
    if (b is not None) != was or f % (60 if f < 720 else 300) == 0:
        print(f, 'カメラ', r(0x1C0) & 65535, r(0x1C2), '/', r(0x19CC) & 65535, r(0x19CE), '縦の限り', r(0x19C4), r(0x19C6), '自機の画面の位置', r(0x14EC), r(0x14F0), '大型', b and (hex(b), r(b + 0x22), r(b + 0x26), r(b + 0xA)))
    was = b is not None
