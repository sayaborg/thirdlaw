"""検証 548：レイノス2 の任務の始まりに、遠景（NBG0）が「地形の送り × 割合」の位置からずれて戻る量を、毎 5 f 並べる（実）。410.4 の【未】。python3 l2fardrift.py 状態（saturn_save の名前） [組の数] [この f から右へ歩く]"""
import sys, struct; sys.path[:0] = ['romtools']
from saturn_emu import Sat
from leynos2_vdp2 import regs
from leynos2_vdp1 import parse
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); N = int(sys.argv[2]) if len(sys.argv) > 2 else 60
GO = int(sys.argv[3]) if len(sys.argv) > 3 else 1 << 30; P = 0x06018960; s16 = lambda a: (e.peek16(a) + 0x8000 & 0xFFFF) - 0x8000; first = None
for f in range(N):
    b = bytes(e.save()); r = regs(b); by = parse(b)[1].byteswap().tobytes(); a = ((int(r[0xBC // 2]) & 7) << 16 | int(r[0xBE // 2]) & 0xFFFE) * 2
    mx, my, k = [struct.unpack_from('>i', by, (a + o) & 0x7FFFF)[0] / 65536 for o in (0x44, 0x48, 0x4C)]
    g = lambda o: (int(r[o // 2]) & 0x7FF) + (int(r[o // 2 + 1]) >> 8) / 256
    fx, fy = g(0x70), g(0x74)
    if first is None: first = (fx, mx, fy, my)
    print('%3d 遠景 %.1f %.1f 地形 %.1f %.1f 倍率 %.3f | 遠景の動き %.1f 地形の動き/2 %.1f | 自機 %d %d 遠景の倍率 %04X 表 %s' % (f * 5, fx, fy, mx, my, k, (fx - first[0] + 1024) % 2048 - 1024, (mx - first[1]) / 2, (e.peek16(P + 0x9C) << 16 | e.peek16(P + 0x9E)) // 16, (e.peek16(P + 0xA0) << 16 | e.peek16(P + 0xA2)) // 16, int(r[0x7A // 2]), [e.peek8(0x0602F980 + i) for i in range(4)]))
    for _ in range(5): e.step(['RIGHT'] if f * 5 >= GO else [])
