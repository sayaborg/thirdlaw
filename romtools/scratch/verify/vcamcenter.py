# 検証 148：ヴァルケン場面 0（1 面）で、自機の画面の位置（$14EC・$14F0）と画面の左上（$19CC・$19CE）を数える（実）。
#  試作 stage1boss.js の「画面の左上＝自機の地図の位置 −(128, 112)【推定】」を確かめる。
#  python3 vcamcenter.py 状態 f数 [押すボタン]
import sys, struct; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from emu import Emu
from collections import Counter
rd = lambda r, a: struct.unpack_from('<H', r, a)[0]
sg = lambda v: v - 0x10000 if v & 0x8000 else v
e = Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/' + sys.argv[1], 'rb').read())
B = sys.argv[3].split(',') if len(sys.argv) > 3 else []
cx, cy = Counter(), Counter()
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
    e.step(B)
    r = e.ram()[0x7e0000]; cx[sg(rd(r, 0x14EC))] += 1; cy[sg(rd(r, 0x14F0))] += 1
    if f % 150 == 0: print(f, '自機の画面', sg(rd(r, 0x14EC)), sg(rd(r, 0x14F0)), '画面の左上', rd(r, 0x19CC), rd(r, 0x19CE))
print('横', cx.most_common(6)); print('縦', cy.most_common(6))
