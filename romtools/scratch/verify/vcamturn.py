# ヴァルケンの画面の送り：向きを変えた時に、寄せる先（自機の画面の横 80 ⇔ 176）へ移る速さ（実）。1 f ごとに 自機の画面の横 $14EC・画面の左上 $19CC・自機の地図の横（和）を出す
#  python3 vcamturn.py 状態 "ボタン:f数,ボタン:f数,…"（ボタンが空なら押さない）
import sys, struct; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from emu import Emu
rd = lambda r, a: struct.unpack_from('<h', r, a)[0]
e = Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/' + sys.argv[1], 'rb').read())
f = 0; pre = None
for seg in sys.argv[2].split(','):
    b, n = seg.split(':'); out = []
    for _ in range(int(n)):
        e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1); e.step([b] if b else []); r = e.ram()[0x7e0000]
        sx, sy, L, T = rd(r, 0x14EC), rd(r, 0x14F0), rd(r, 0x19CC), rd(r, 0x19CE); c = (sx, L, sx + L, sy, T)
        out.append('%d(%+d)' % (sx, 0 if pre is None else L - pre[1])); pre = c; f += 1
    print(b or '―', '終わり', pre, '\n  自機の画面の横（画面の動き）:', ' '.join(out))
