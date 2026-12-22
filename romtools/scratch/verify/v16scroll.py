# ヴァルケン場面 16：自機を画面の中に浮かせて保ち（毎 f 位置・速さ・耐久を書く）、画面の流れがいつ・どこで止まるかを見る（検証 317 章）
# 使い方：python3 romtools/scratch/verify/v16scroll.py [f 数] [相手に毎 f 与える傷。0＝なし] [絵の名前]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc16_play.bin', 'rb').read())
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
N = int(sys.argv[1]) if len(sys.argv) > 1 else 3000; hit = int(sys.argv[2]) if len(sys.argv) > 2 else 0; last = None
def foe(): return next((b for b in range(0x1578, 0x17BC, 0x3A) if (r(b) & 65535) in (0xFBE4, 0xFBF3)), None)
for f in range(N):
    W(0x14D4, 256); W(0x14EC, 128); W(0x14F0, 100)
    for i in (0, 2, 4, 6): W(0x14E2 + i, 0)
    b = foe()
    if b and hit and f % 8 == 0: W(b + 0xA, max(0, r(b + 0xA) - hit))
    e.step([]); b = foe()
    v = (r(0x19D0), r(0x19A0), '止' if r(0x199C) == 0 else '動', r(0x20A), r(0x202), b is not None)
    if v != last or f % 400 == 0: print(f, '場面 %d 送りの型 %s 流れ %s $020A %d $0202 %d 相手 %s' % v, 'カメラ', r(0x19CC) & 65535, r(0x19CE), '右の限界', r(0x19CA) & 65535, '速さ', r(0x19AC), r(0x19AA) & 65535, r(0x199C), '時計', r(0x19C2), '相手の耐久', b and r(b + 0xA)); last = v
if len(sys.argv) > 3:
    from PIL import Image; Image.fromarray(e.em.get_screen()).save(sys.argv[3])
