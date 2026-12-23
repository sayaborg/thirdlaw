# レイノス：主噴射の風で立つ砂ぼこり（$CAD2 → $63A2 → $E8B4 → $6E00）を、自機を跳ばして数える（検証 494 章。試作 535 の照らし）。使い方：python3 lyjetdust.py 状態 [押すボタン B] [f 80]
# 毎 f、自機の高さ・砂ぼこりの物の数と新しく出た所を出す。/tmp/lyjet.png に、出ている時の画面を 6 枚並べる
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
from PIL import Image
st, key, N = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'B').split('+'), int(sys.argv[3]) if len(sys.argv) > 3 else 80
# 噴射器の装備の印は $80A6（0 だと噴射しない。状態は装備なしのことが多いので毎 f 1 を書く。燃料 $B722 も）。落ち始めてからボタンを押している間だけ噴射する（$1B82）
TAP = int(sys.argv[4]) if len(sys.argv) > 4 else 0   # TAP：この f ごとに 4 f 離す（0 は押し続け）
sw = lambda m, a: s16(w16(m, a)); e = emu(); e.load(open(D + st + '.bin', 'rb').read()); old = set(); shots = []; n = 0
for f in range(N):
    e.data.memory.assign(0xFFB044, '|u1', 100); e.data.memory.assign(0xFF80A6, '>i2', 1); e.data.memory.assign(0xFFB722, '>i2', 100); e.step(key if f >= 10 and (not TAP or (f - 10) % TAP < TAP - 4) else []); m = mem(e)
    P = {a: w16(m, a) for a in range(0x8000, 0xB558, 2) if w16(m, a) in (0x63A2, 0x6E00) and w16(m, a + 4) in (0, 0x8487, 0x8488, 0x8489, 0x848A, 0x848B)}
    new = [('粒' if h == 0x63A2 else '砂', sw(m, a + 0xC) - sw(m, 0xB03C), sw(m, a + 8) - sw(m, 0xB038)) for a, h in P.items() if (a, h) not in old]; old = set(P.items()); n += sum(q[0] == '砂' for q in new)
    if new: print('f', f, '自機の縦（地図）', sw(m, 0xB038) + sw(m, 0xF098), '出た物（自機から 横, 下 px）', new)
    if any(h == 0x6E00 for h in P.values()) and len(shots) < 6: shots.append(Image.fromarray(e.em.get_screen().copy()))
print(st, '砂ぼこりの数', n)
if shots: w, h = shots[0].size; c = Image.new('RGB', (w * 3, h * 2)); [c.paste(i, (w * (j % 3), h * (j // 3))) for j, i in enumerate(shots)]; c.save('/tmp/lyjet.png')
