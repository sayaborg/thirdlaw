"""検証 211：レイノス2 の物の r11＋5（物体 ＋0D）の中身と消え方（実）。
  自機は撃ち続け、耐久は毎 f 700 に戻す。物ごとに ＋0D が変わった f を並べ、ビット 7 が立っている間に耐久が減ったかを数える。
  python3 l2hitflag.py 状態 f数 キー（例 B+RIGHT。最初のキーは 1 f おきに離す）"""
import sys, struct, collections; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT = 0x06018824
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1)
def mem():
    b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
o = lambda a: a - 0x06000000
keys = sys.argv[3].split('+'); prev = {}; runs = collections.Counter(); hit7 = collections.Counter(); since = {}; seq = collections.defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 700 >> 8); e.poke8(0x060189A9, 700 & 255)
    e.step(keys if f % 2 else keys[1:]); m = mem()
    for k in range(4, 113):
        b = OT + 120 * k; h = struct.unpack_from('>I', m, o(b + 4))[0]
        if h == 0: prev.pop(k, None); continue
        hp = struct.unpack_from('>h', m, o(b + 0x1C))[0]; c4, c5 = m[o(b + 12)], m[o(b + 13)]
        p = prev.get(k)
        if p and p[3] == h:
            if c5 != p[2]:
                seq[k].append((f, p[2], c5, c4))
                if p[2] != 0 and c5 != p[2]: runs[(p[2], c5, f - since.get(k, f))] += 1
                since[k] = f
            if p[2] & 0x80 and hp < p[0]: hit7['ビット7の間に減った'] += 1
            if p[2] & 0x80 and hp == p[0]: hit7['ビット7の間'] += 1
        prev[k] = (hp, c4, c5, h)
for k, v in sorted(runs.items()): print('前 %02X → %02X  続いた f %d : %d 回' % (k[0], k[1], k[2], v))
print(dict(hit7))
for k in list(seq)[:6]: print(k, ['f%d %02X→%02X(+4=%d)' % s for s in seq[k][:10]])
