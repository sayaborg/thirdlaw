# レイノス：画面の縦の止まる所（カメラ $F098）を、右へ歩かせて状態ごとに見る（検証 452.2。プは $39E68〜$39EAA）。使い方：python3 -W ignore lycamy.py 状態…
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
for st in sys.argv[1:]:
    e = emu(); e.load(open(D + st + '.bin', 'rb').read()); v = set()
    for f in range(240): e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step(['RIGHT'] if f > 30 else []); m = mem(e); v.add((w16(m, 0xF098), w16(m, 0xB038)))
    H = w16(m, 0xF116) * 16; print(st, '地図の高さ', H, '止まる所の式 H−208 =', H - 208, '(カメラの縦, 自機の画面の縦) 小', min(v), '大', max(v))
