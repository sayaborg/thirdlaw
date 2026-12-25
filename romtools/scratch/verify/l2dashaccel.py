"""レイノス2 任務 1 の歩き・ダッシュを測る。比較先は l2dashaccel_proto.js。
python3 l2dashaccel.py [保存状態 …]　省略時は 8 機の l2_body*_b.st。
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from rom_paths import SATURN_SAVE
from saturn_emu import Sat


def speed(e):
    v = e.peek16(0x0601899C)
    return (v if v < 32768 else v - 65536) / 256


def position(e):
    return ((e.peek16(0x060189FC) << 16) | e.peek16(0x060189FE)) / 16


def braking(e, state):
    # 両版とも横速度の絶対値が 0.05 px/f 未満になる最初のフレームまで。
    e.load(state)
    x, v = position(e), speed(e)
    rate = ''
    for f in range(1, 421):
        e.step()
        if f == 5:
            before = speed(e)
        if f == 6:
            rate = f' 減速 {before - speed(e):.3f} px/f²'
        if abs(speed(e)) < .05:
            return f'{v:.2f} px/f → 停止 {f} f 滑り {position(e) - x:.1f} px{rate}'
    return f'{v:.2f} px/f → 420 f 以内に停止せず'


def measure(e, path):
    e.load(path.read_bytes())
    # 出撃直後の着地待ちを加速時間に含めない。
    e.run(90)
    if e.peek8(0x06018976) or speed(e) != 0:
        raise ValueError(f'{path.name} は 90 f 後も静止待機していません')
    start = e.save()
    for label, keys, address in [('歩き', ['RIGHT'], 0x0602536A),
                                 ('ダッシュ', ['RIGHT', 'R2'], 0x0602537A)]:
        e.load(start)
        dash = 'R2' in keys
        goal = e.peek16(address) / 256
        x = position(e)
        speeds, distances = [], []
        fast = None
        for f in range(1, 91):
            e.step(keys)
            speeds.append(speed(e))
            distances.append(position(e) - x)
            # 90 f 押し続けると途中で進行が止まる機体がある。制動は手前で分けて測る。
            if f == 30:
                short = e.save()
            if dash and fast is None and speed(e) >= .95 * goal:
                fast = (f, e.save())

        def reach(ratio):
            return next((i for i, v in enumerate(speeds, 1) if v >= ratio * goal), '未到達')

        print(path.name, label, f'目標 {goal:.3f} px/f 最高 {max(speeds):.2f} px/f',
              f'半分 {reach(.5)} 9 割 {reach(.9)}（f）',
              f'30 f で {distances[29]:.1f} px 60 f で {distances[59]:.1f} px',
              '30 f で離す', braking(e, short), flush=True)
        if dash:
            result = f'助走 {fast[0]} f {braking(e, fast[1])}' if fast else '90 f 以内に未到達'
            print(path.name, '目標の 95 % で離す', result, flush=True)


if __name__ == '__main__':
    emu = Sat()
    emu.run(2)
    for p in sys.argv[1:] or [SATURN_SAVE / f'l2_body{n}_b.st' for n in range(8)]:
        measure(emu, Path(p))
