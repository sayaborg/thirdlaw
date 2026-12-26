"""任務 7 の QZ。最初の突進を記録し、tests/l2_qz_motion.js に渡す。

--motion では突進開始から 70 フレーム方向キーを押す。自機に追従する原作の
座標系を、突進開始時の自機の位置を原点とする固定座標に換算する。下が正。
"""
import argparse
import json

from l2coast import position
from l2energy import W, e, gb

QZ = W.OT + 120 * 99
ME = W.OT + 120 * 3
CHARGE, REST = 0x060A0928, 0x060A0A24


def phase():
    return e.peek16(QZ) << 16 | e.peek16(QZ + 2)


def advance(keys):
    # 自機の耐久だけ毎フレーム 1000 に戻す。
    e.poke8(ME + 28, 3)
    e.poke8(ME + 29, 232)
    e.step(keys)


def start():
    W.load('l2_go_m7.st')
    e.run(1)
    prev_y = None
    for frame in range(3600):
        y = (e.peek16(QZ + 34) - e.peek16(ME + 34)) / 16
        if phase() == CHARGE:
            return e.save(), dict(frame=frame, phase=e.peek16(QZ - 14), vy=y - prev_y)
        prev_y = y
        advance([])
    raise RuntimeError('突進を記録できなかった')


def trace(initial, keys):
    e.load(initial)
    x0, y0 = position()
    points, view = [], []
    for f in range(400):
        state = e.save()
        x, y = position()
        mx, my = x - x0, y - y0
        ox = mx - e.peek16(ME + 32) / 16
        oy = my - e.peek16(ME + 34) / 16
        cx, cy = [(gb(state, i) << 8 | gb(state, i + 1)) / 16 for i in (200, 202)]
        view.append([mx, my, cx + ox, cy + oy, e.peek16(0x06018A14)])
        if phase() == REST:
            return dict(positions=points, view=view)
        if phase() != CHARGE:
            raise RuntimeError(f'突進の直後に想定外の処理 ${phase():08X}')
        points.append([e.peek16(QZ + 32) / 16 + ox, e.peek16(QZ + 34) / 16 + oy])
        advance(keys if f < 70 else [])
    raise RuntimeError('突進が終わらなかった')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--motion', action='store_true')
    args = parser.parse_args()
    initial, result = start()
    base = trace(initial, [])
    _, _, cx, cy, zoom = base['view'][0]
    result.update(cx=cx, cy=cy, zoom=zoom, positions=base['positions'])
    if args.motion:
        result['runs'] = {k: trace(initial, k.split('+'))
                          for k in ('RIGHT', 'LEFT', 'UP', 'DOWN', 'RIGHT+UP', 'LEFT+DOWN')}
    print(json.dumps(result))
