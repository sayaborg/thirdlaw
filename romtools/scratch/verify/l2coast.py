"""レイノス2 任務7。通常時と過熱時の慣性を比べる。--wind は気流が強くなる間の落下。"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import l2energy as heat
from rom_paths import SATURN_SAVE

e = heat.e
VX, VY = 0x0601899C, 0x0601899E  # 1/256 px/f


def velocity(addr):
    return (e.peek16(addr) ^ 0x8000) - 0x8000


def position():
    x = (e.peek16(0x060189FC) << 16) | e.peek16(0x060189FE)
    return x / 16, velocity(0x06018A02) / 16


def overheat():
    e.load((SATURN_SAVE / 'l2_begin_m7.st').read_bytes())
    e.run(2)
    for f in range(400):
        e.step([('RIGHT', 'LEFT')[f // 15 % 2], 'A'])
        if heat.gb(e.save(), 176) == 3:
            e.step([])
            print('過熱', f + 1, 'f')
            return e.save()
    raise RuntimeError('過熱状態に達しませんでした')


def check_inputs(base):
    for keys in ([], ['UP'], ['LEFT'], ['RIGHT'], ['RIGHT', 'A'], ['A']):
        e.load(base)
        x0, y0 = position()
        vx = velocity(VX)
        for f in range(1, 61):
            e.step(keys)
            if velocity(VX) != vx - 4 * f or velocity(VY) != 0:
                raise ValueError((keys, f, velocity(VX), velocity(VY)))
        x, y = position()
        state = e.save()
        if heat.gb(state, 176) != 3 or heat.gb(state, 206) or heat.gb(state, 207):
            raise ValueError('無風・過熱中の範囲を外れました')
        print('+'.join(keys) or '無入力', '横速度', vx / 256, '→', velocity(VX) / 256,
              '60 f の移動 px', x - x0, y - y0, '熱', heat.g(178))


def check_release(base):
    # 右下は 60 f 漂っても境界に届かない。右上は上端、左は左端に当たる。
    e.load(base)
    for _ in range(12):
        e.step(['RIGHT', 'DOWN', 'A'])
    fast = e.save()
    for keys in ([], ['RIGHT', 'DOWN']):
        e.load(fast)
        x0, y0 = position()
        for f in range(1, 61):
            e.step(keys)
            vx = 2048 - 4 * f
            vy = max(1024, 2048 - 96 * f) if keys else vx
            if (velocity(VX), velocity(VY)) != (vx, vy):
                raise ValueError((keys, f, velocity(VX), velocity(VY)))
        x, y = position()
        if (x - x0, y - y0) != (450, 259.375 if keys else 450):
            raise ValueError((keys, x - x0, y - y0))
        print('右下に加速後', '+'.join(keys) or '無入力', '60 f の移動 px', x - x0, y - y0,
              '速度 px/f', vx / 256, vy / 256)


def check_stop(base, keys):
    # 速さの符号と大きさだけを変え、縦横とも毎フレーム4ずつ減り、0を越えないことを調べる。
    speeds = (0, 1, 3, 4, 8, 16, 256, 1024, 2048)
    for u in sorted(set(speeds) | {-v for v in speeds}):
        e.load(base)
        for addr, value in ((VX, u), (VY, -u)):
            e.poke8(addr, value >> 8)
            e.poke8(addr + 1, value)
        for f in range(1, 5):
            e.step(keys)
            expected = (1 if u > 0 else -1) * max(0, abs(u) - 4 * f)
            if (velocity(VX), velocity(VY)) != (expected, -expected):
                raise ValueError((u, f, velocity(VX), velocity(VY)))
    print('+'.join(keys) or '無入力', '縦横の減速と停止を', 2 * len(speeds) - 1, '条件で確認')


def check_wind(base, hot, frames):
    # 目標を段16、今の風速を0にする。速度の記憶は1/256、座標は1/16 px単位。
    state = bytearray(base)
    for offset, value in ((206, 1024), (208, 0)):
        state[heat.off(offset)] = value >> 8
        state[heat.off(offset + 1)] = value & 255
    e.load(bytes(state))
    y = position()[1]
    expected = 0
    for f in range(1, frames + 1):
        e.poke8(0x060189A8, 2)
        e.poke8(0x060189A9, 188)
        e.step([])
        expected += (f // 16) / 16
        distance = position()[1] - y
        if distance != expected or velocity(VY) != 0:
            raise ValueError(f'{f} f の落下 {distance} px、予測 {expected} px')
        if f % 60 == 0:
            state = e.save()
            flow = heat.gb(state, 208) * 256 + heat.gb(state, 209)
            if flow != f or (heat.gb(state, 176) == 3) != hot:
                raise ValueError(f'{f} f 風速 {flow}/256、状態 {heat.gb(state, 176)}')
            print('過熱' if hot else '通常', f, 'f 落下', distance, 'px')


if __name__ == '__main__':
    e.load((SATURN_SAVE / 'l2_begin_m7.st').read_bytes())
    if sys.argv[1:] == ['--wind']:
        e.run(20)
        check_wind(e.save(), False, 600)
        check_wind(overheat(), True, 240)
        sys.exit(0)
    e.run(21)
    normal = e.save()
    check_release(normal)
    check_stop(normal, [])
    check_stop(normal, ['A'])
    hot = overheat()
    check_inputs(hot)
    check_stop(hot, ['UP', 'A'])
