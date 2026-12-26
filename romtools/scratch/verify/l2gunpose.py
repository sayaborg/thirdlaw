"""原作の自機の基準点から銃口までの高さ。胴・腕・銃の描画位置も照合する。

MG-100 は描画の倍率が落ち着くまで待つ。描画は表示 px で下が正、
発射位置は自機を原点とする地図の px で右と上が正。比較先は tests/l2_muzzle.js。
"""
import l2energy as E
from l2gunlife import W, e, SHOT, freeze_shot
from leynos2_vdp1 import cmds, parse


def level(keys):
    e.poke8(0x06018994, e.peek8(0x06018994) & ~4)
    e.poke8(0x060189A0, 0)
    e.poke8(0x060189A1, 0)
    e.step(keys)


def pose():
    state = e.save()
    center_y = E.gb(state, 202) * 256 + E.gb(state, 203)
    z = e.peek16(0x06018A14) / 256
    origin = 112 + (e.peek16(0x060189AE) - center_y) * z / 16
    sprites = {a['src']: a['xy'][0][1] for a in cmds(parse(state)[0]) if a['cmd'] == 2}
    print('  描画 倍率・基準点・胴・腕・銃の縦位置', z, origin,
          *(sprites[src] for src in (0x8020, 0x93E0, 0xE020)))


def measure(state, weapon):
    W.load('l2_' + state + '.st')
    e.run(2)
    W.setslot(2, weapon)
    W.fix_launch_offset()
    W.fix_launch_spread()
    for _ in range(56 if weapon == 11 else 10):
        level([])
    if weapon == 11:
        pose()
    freeze_shot()
    for _ in range(4):
        level(['B'])
        for n, (p, life, x, y) in W.objs().items():
            if 33 <= n <= 80 and p == SHOT:
                if e.peek16(W.OT + 120 * n + 18):
                    raise RuntimeError('水平射撃ではない')
                return x - W.s16(e.peek16(0x060189AC)) / 16, W.s16(e.peek16(0x060189AE)) / 16 - y
    raise RuntimeError(f'{state} で通常弾が見つからない')


if __name__ == '__main__':
    for name in ('m1_play', 'duel_m3_r1', 'run_m6_4500', 'go_m7', 'm6_upper'):
        print(name)
        for k in (11, 13, 35, 47) if name != 'm6_upper' else (11,):
            print(' ', W.N[str(k)], '発射位置', *measure(name, k))
