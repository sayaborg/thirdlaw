"""検証 212：任務 4 の強い機体（$060A4A84）の弾の出る所（実）。弾（＋04 が $06035374/80）が出た f に、
  撃った機体（引数の物の番号）からの差（px）・腕の向き（物の ＋14、1024 で 1 周）・表 $060A5280 の 2 語を並べる。
  python3 l2hvmuzzle.py 状態 f数 物の番号"""
import sys, struct; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1)
OT = 0x06018824; K = int(sys.argv[3])
def mem():
    b = bytearray(e.ram()[0x100000:0x200000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
L = lambda m, a: struct.unpack_from('>I', m, a - 0x06000000)[0]; H = lambda m, a: struct.unpack_from('>h', m, a - 0x06000000)[0]
seen = set(); prev = None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([]); m = mem(); b0 = OT + 120 * K
    sh = (H(m, b0 + 0x20), H(m, b0 + 0x22), H(m, b0 + 0x14), m[b0 + 0x0E - 0x06000000], H(m, 0x060A5280), H(m, 0x060A5282))
    for k in range(113, 300):
        b = OT + 120 * k
        if L(m, b + 4) in (0x06035374, 0x06035380):
            key = (k, L(m, b))
            if key in seen: continue
            seen.add(key); s = prev or sh
            print('f%4d 物%3d 差(%7.2f,%7.2f) 速さ(%5.2f,%5.2f) 腕%5d 顔%d 表(%d,%d) 前の表(%d,%d)' % (f, k, (H(m, b + 0x20) - s[0]) / 16, (H(m, b + 0x22) - s[1]) / 16,
                  H(m, b + 0x10) / 16, H(m, b + 0x12) / 16, s[2], s[3] & 1, sh[4], sh[5], s[4], s[5]))
    prev = sh
