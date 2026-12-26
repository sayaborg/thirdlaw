"""レイノス2 の敵弾の移動量をエミュレーターで測る。
python3 romtools/scratch/verify/l2shotstep.py 状態 [フレーム数] [start]
start は一時停止を解除する。位置は 1/16 px 単位。自機の移動を戻してから差を取る。
"""
import math
import sys
from collections import defaultdict
from pathlib import Path
from statistics import median

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
h = e.peek16
state = sys.argv[1]
count = int(sys.argv[2]) if len(sys.argv) > 2 else 900
W.load(state + '.st')
e.run(1)
if 'start' in sys.argv:
    e.run(2, ['START'])
    e.run(6)


def delta(x, x0):
    return W.s16((x - x0) & 65535)


last = {}
speeds = defaultdict(list)
pauses = defaultdict(int)
shots = defaultdict(int)
life = defaultdict(int)
visible = defaultdict(int)
for _ in range(count):
    e.poke8(0x060189A8, 2)
    e.poke8(0x060189A9, 188)
    e.run(1)
    ox, oy = h(0x060189FE), h(0x06018A02)
    for n in range(100, 230):
        b = W.OT - 36 + 120 * n
        proc = h(b + 40) << 16 | h(b + 42)
        if proc not in (0x06035374, 0x06035380):
            last.pop(n, None)
            continue
        key = e.peek8(b + 2), e.peek8(b + 4) + 1
        age = h(b + 14)
        x, y = h(b + 68) + ox, h(b + 70) + oy
        prev = last.get(n)
        new = not prev or prev[0] != key or age < prev[1]
        length = 1 if new else prev[4] + 1
        last[n] = key, age, x, y, length
        visible[key] = max(visible[key], length)
        life[key] = max(life[key], h(b + 16))
        if new:
            shots[key] += 1
            continue
        # 弾の経過時間が止まる映像フレームと、実際に弾を動かした更新を区別する。
        ticks = age - prev[1]
        if not ticks:
            pauses[key] += 1
            continue
        d = math.hypot(delta(x, prev[2]), delta(y, prev[3]))
        speeds[key].append(d / (16 * ticks))

for key, values in sorted(speeds.items()):
    print(state, '記録', key[0], '発', shots[key], '更新', len(values), '停止', pauses[key],
          '分割', key[1], '移動量の中央値 %.3f px/更新' % median(values),
          '観測最長', visible[key], '残り寿命の最大', life[key])
