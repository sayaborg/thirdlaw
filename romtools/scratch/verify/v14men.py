# ヴァルケン 場面 14：議事堂の 7 人（処理 $82:D946・$82:D961、数え $007E）の動きを見る（検証 327 章）
#   python3 v14men.py 状態 f数 キー  … 人の段・画面の横縦・自機・$007E・エースの耐久を、変わった時と 60 f ごとに書く
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1], 'rb').read()); key = [k for k in sys.argv[3].split('+') if k != '-']
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
old = None; seen = set()
for f in range(int(sys.argv[2])):
    for i, v in ((0, 0), (1, 1)): e.data.memory.assign(0x7E14D4 + i, '|u1', v)
    if 'kill' in sys.argv[4:] and f == 60:                       # 耐久 3000 以上の物を −1 に（エースを倒す）
        for a in range(0x600, 0x1A00, 2):
            if r(a) == 5500: [e.data.memory.assign(0x7E0000 + a + i, '|u1', 255) for i in (0, 1)]; print('エースを倒す', hex(a))
    e.step(key + (['B'] if f % 24 < 2 and 'talk' in sys.argv[4:] else []))
    M = [(a, r(a) & 0xFFFF, r(a + 0x22), r(a + 0x26)) for a in range(0x600, 0x1A00, 2) if r(a + 2) & 0xFFFF == 0x8283 and 0xD8E3 <= (r(a) & 0xFFFF) <= 0xD9CF]
    k = (r(0x19D0), r(0x7E), tuple(m[1] for m in M))
    if k != old or f % 120 == 0: print(f, '場面', k[0], '7E', k[1], '自機', r(0x14EC), r(0x14F0), 'カメラ', r(0x19CC), r(0x19CE), ' '.join('%04X(%d,%d)' % m[1:] for m in M)); old = k
