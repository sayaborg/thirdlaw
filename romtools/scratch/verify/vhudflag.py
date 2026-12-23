# ヴァルケン：計器の右の短い字 4 つ（$1BC4 POD・$1BC6 OPT・$1BC8 OVH・$1BCA DSH。0 消える・1 点滅・2 以上 つく）と噴射の残り $1962 を、動きながら見る（検証 466 章）。使い方：python3 vhudflag.py 状態 f数 キー[/キー…]（60 f ごとに順に替える）
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; P = sys.argv[3].split('/'); last = None
for f in range(int(sys.argv[2])):
    m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 384); q = tuple(W(m, a) for a in (0x1BC4, 0x1BC6, 0x1BC8, 0x1BCA))
    if q != last: print('f', f, 'POD・OPT・OVH・DSH', q, '噴射の残り', W(m, 0x1962), '自機 %04X' % (W(m, 0x14CA) & 0xFFFF), '数え', W(m, 0x14DC)); last = q
    e.step([k for k in P[f // 60 % len(P)].split('+') if k != '-'])
