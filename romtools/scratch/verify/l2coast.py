"""レイノス2 任務7。過熱直後の同じ状態から、無風時の慣性と入力の効き方を測る。"""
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


def check_stop(base):
    # 速さの符号と大きさだけを変え、縦横とも毎フレーム4ずつ減り、0を越えないことを調べる。
    speeds = (0, 1, 3, 4, 8, 16, 256, 1024, 2048)
    for u in sorted(set(speeds) | {-v for v in speeds}):
        e.load(base)
        for addr, value in ((VX, u), (VY, -u)):
            e.poke8(addr, value >> 8)
            e.poke8(addr + 1, value)
        for f in range(1, 5):
            e.step(['UP', 'A'])
            expected = (1 if u > 0 else -1) * max(0, abs(u) - 4 * f)
            if (velocity(VX), velocity(VY)) != (expected, -expected):
                raise ValueError((u, f, velocity(VX), velocity(VY)))
    print('縦横の減速と停止を', 2 * len(speeds) - 1, '条件で確認')


if __name__ == '__main__':
    hot = overheat()
    check_inputs(hot)
    check_stop(hot)
