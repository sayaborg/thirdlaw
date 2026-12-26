"""MG-100 を右へ水平に撃ち、弾を初めて読める時点で既に移動したかを調べる。

各試行で保存状態を読み直す。動作を止める比較はエミュレーターの作業メモリーだけで行う。
時刻は B を押し始めてからのエミュレーターの更新数。実機での表示時刻ではない。
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
SHOT = 0x06021AF0
STATES = ('m1_play', 'run_m2_9000', 'duel_m3_r1', 'run_m4_12000', 'run_m6_4500', 'go_m7')


def replace(address, old, new):
    if e.peek16(address) != old:
        raise RuntimeError(f'想定と異なる処理 ${address:08X}')
    e.poke8(address, new >> 8)
    e.poke8(address + 1, new & 255)


def freeze_shot():
    # 初期化直後の値を保つ。弾の更新の入口で呼び出し元に戻る（JMP @R12、NOP）。
    replace(SHOT, 0xE000, 0x4C2B)
    replace(SHOT + 2, 0x80A0, 0x0009)


def first(state, mode):
    W.load('l2_' + state + '.st')
    e.run(2)
    W.setslot(2, 11)
    W.fix_launch_offset()
    W.fix_launch_spread()
    e.run(10)
    # 初期化は $06021794 で寿命を読み、$06021796 で弾に書く。
    if mode == '停止':
        freeze_shot()
    elif mode == '減算なし':
        replace(0x06021B50, 0x70FF, 0x0009)  # ADD #-1,R0 → NOP
    ammo = W.slot(2)[4]
    spent = None
    for f in range(1, 6):
        e.poke8(0x06018994, e.peek8(0x06018994) & ~4)
        e.poke8(0x060189A0, 0)
        e.poke8(0x060189A1, 0)
        e.step(['B'])
        if W.slot(2)[4] < ammo and spent is None:
            spent = f
        for n, (proc, life, x, y) in W.objs().items():
            if 33 <= n <= 80 and proc == SHOT:
                b = W.OT + 120 * n
                if spent is None or e.peek16(b + 16) != 256 or e.peek16(b + 18):
                    raise RuntimeError(f'{state} の発射条件が異なる')
                return spent, f, life, x - W.s16(e.peek16(0x060189AC)) / 16
    raise RuntimeError(f'{state} で通常弾が見つからない')


def main():
    print('保存状態 消費時刻 初回時刻 残り/横px（初期値・通常・減算なし） 初回までの移動回数')
    for state in STATES:
        frozen, normal, kept = [first(state, mode) for mode in ('停止', '通常', '減算なし')]
        moves = frozen[2] - normal[2]
        if (frozen[:2] != normal[:2] or kept[:2] != normal[:2] or kept[2] != frozen[2]
                or kept[3] != normal[3] or normal[3] - frozen[3] != 16 * moves):
            raise RuntimeError(f'{state} の時刻・寿命・移動量が対応しない {frozen} {normal} {kept}')
        print(state, *normal[:2], *(f'{q[2]}/{q[3]:g}' for q in (frozen, normal, kept)), moves)


if __name__ == '__main__':
    main()
