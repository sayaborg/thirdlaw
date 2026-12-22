# ヴァルケン：ステージ3 の丸い部屋（種類 4E）で、自機を画面の外へ少しずつ出し、やられる位置（解析 19 の「カメラの外で死ぬ」決まり）を測る（検証 371 章）
import sys; sys.path[:0] = ['romtools']
from emu import Emu
S = sys.argv[1]; e = Emu('v'); st = open('assets/original/romdata/states/%s.bin' % S, 'rb').read()
R = lambda: e.ram()[0x7E0000]; W = lambda a: (lambda r: r[a] | r[a + 1] << 8)(R()); sg = lambda v: v - 65536 if v > 32767 else v
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
e.load(st); e.step([]); print(S, '始め', sg(W(0x14EC)), sg(W(0x14F0)), 'hp', W(0x14D4), '枠', hex(W(0x14CA)))
for ax, other, L in ((0x14EC, 'x', (12, 9, 8, 7, 6, 0, -16, 248, 256, 280)), (0x14F0, 'y', (-16, 8, 240, 242, 243, 244, 256))):
    out = []
    for v in L:
        e.load(st); e.step([]); poke(ax, v & 0xFFFF); t = None
        for f in range(40):
            e.step([])
            if t is None and W(0x14D4) in range(0, 1): t = f + 1; q = (sg(W(ax)), W(0x14D4), hex(W(0x14CA)))
        out.append((v, 'やられ %d f %s' % (t, q) if t else '生 %d' % sg(W(ax))))
    print(other, out)
