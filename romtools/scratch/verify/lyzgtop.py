# レイノス：無重力の部品 $D3F6 で動く物（追う弾 $6846・8b の相手 $51AC・8c の相手 $52A2）の、いちばん速い速さと 1 f の加速を実機で測る（検証 514 章）
# 使い方：python3 romtools/scratch/verify/lyzgtop.py 状態 処理(16 進) [f 数]。始めの状態の空いた敵の枠に物を置き、自機を遠くへ保つ（毎 f 自機の座標を画面の端に書く）
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s32, SLOTS, D
st, h = sys.argv[1], int(sys.argv[2], 16); N = int((sys.argv + ['300'])[3])
e = emu(); e.load(open(D + st + '.bin', 'rb').read()); e.step([])
def W(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 65535)
m = mem(e); s = next((a for a in range(0xB3A0, 0xB558, 0x2C) if w16(m, a) == 0), 0xB3A0)
for k in range(0, 0x2C, 2): W(s + k, 0)
W(s, h); W(s + 2, 0x25); W(s + 4, 0x8425); W(s + 8, 100); W(s + 12, 40); W(s + 0x12, 3); W(s + 0x14, 0x0F03 if h != 0x6846 else 3); W(s + 0x16, 0x0100)
top = 0; pre = None; acc = {}
for f in range(N):
    W(0xB038, 100); W(0xB03C, 300)          # 自機は画面の右の外
    W(s + 8, 100); W(s + 12, 40)            # 物は同じ所に置き直す（速さだけ見る）
    e.step([]); m = mem(e)
    if w16(m, s) != h: print('処理が替わった', f, hex(w16(m, s))); break
    v = s32(m, s + 0x1E); top = max(top, abs(v))
    if pre is not None: d = round(v - pre, 5); acc[d] = acc.get(d, 0) + 1
    pre = v
print(st, hex(h), '最高', top, '加速', sorted(acc.items(), key=lambda q: -q[1])[:4])
