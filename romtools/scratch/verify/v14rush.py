"""ヴァルケン場面14。突進ごとの時間・地図上の移動・最高速・15 f ごとの変位を測る。"""
import argparse
import struct
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))
from emu import Emu

STATES = TOOLS.parent / 'assets/original/romdata/states'


def read(ram, address, fmt='H'):
    return struct.unpack_from('<' + fmt, ram, address)[0]


def check_left(speeds):
    # 左への突進。$84:C9C3 の加速、$82:8FF3 の抵抗、$82:A269 の速度制限。
    # $82:DA34 で $83:C768 の表を使う。+$0E は $0380（3.5 px/f）。
    limited = 0
    for f, (before, after) in enumerate(zip(speeds, speeds[1:]), 2):
        v = before - 0x2000
        v = max(0, v - 0x0D20) if v > 0 else min(0, v + 0x0D20)
        if v < -0x38000:
            v += 0x2100
            limited += 1
        if v != after:
            raise ValueError(f'{f} f 目の横速度 {after}、予測 {v}')
    return limited


def measure(e, state, move, profile=False):
    e.load(state)
    runs, xs, speeds = [], [], []
    clock = 0
    previous = None
    for f in range(3000):
        e.data.memory.assign(0x7E14D4, '|u1', 0)
        e.data.memory.assign(0x7E14D5, '|u1', 1)
        if profile:
            # 場面の時計が 1 と 70 で止まる間の会話を送る。
            keys = ['A'] if clock <= 70 and f % 16 < 4 else []
        elif f < 200:
            keys = ['A'] if f % 16 < 4 else []
        else:
            keys = ['LEFT' if f % 360 < 180 else 'RIGHT'] if move else []
        e.step(keys)
        ram = e.ram()[0x7E0000]
        if read(ram, 0x1578 + 0x2A) == 0xC736:
            clock = read(ram, 0x19C2)
            if profile:
                # 入口の落下から着地へ。$14EA は自機、$1598 は敵の横位置。
                action = read(ram, 0x14CA)
                if previous == 0x88B8 and action == 0x8930:
                    x = read(ram, 0x14EA, 'i') / 65536 + read(ram, 0x19CC)
                    other = read(ram, 0x1598, 'i') / 65536 + read(ram, 0x19CC)
                    print(f'着地 時計 {clock} 自機 {x:.1f} 相手 {other:.1f} px')
                previous = action
        ace = next((a for a in range(0x1578, 0x17BC, 0x3A)
                    if read(ram, a) == 0xDA2D and read(ram, a + 0x2A) == 0xC736), None)
        if ace is not None:
            # +$20 は画面内の16.16固定小数点座標。カメラが動いても地図上の距離で比べる。
            xs.append(read(ram, ace + 0x20, 'i') / 65536 + read(ram, 0x19CC))
            speeds.append(read(ram, ace + 0x18, 'i'))
            if profile and len(xs) == 1:
                player = read(ram, 0x14EC, 'h') + read(ram, 0x19CC)
                print(f'時計 {clock} 自機 {player} 相手 {xs[0]:.1f} px 初速 {speeds[0] / 65536:.3f} px/f')
        elif xs:
            distances = [round(abs(x - xs[0])) for x in xs[14:60:15]]
            peak = max(map(abs, speeds)) / 65536
            runs.append(f'{len(xs)}f {xs[-1] - xs[0]:.0f}px 最高{peak:.2f} {distances}')
            if profile:
                runs.append(f'44 f の移動 {xs[43] - xs[0]:.1f} px、速度制限 {check_left(speeds)} f')
                break
            xs, speeds = [], []
    if not runs:
        raise ValueError('完了した突進がありません')
    return runs


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('state', nargs='?', default='st_sc14_play.bin')
    parser.add_argument('--profile', action='store_true', help='冒頭と戦闘途中の左向き突進を各フレーム照合')
    args = parser.parse_args()
    emu = Emu('v')
    if args.profile:
        for name in ('st_sc14_s14.bin', 'st_sc14_play.bin'):
            print(name)
            print(' | '.join(measure(emu, (STATES / name).read_bytes(), False, True)))
        sys.exit(0)
    state = (STATES / args.state).read_bytes()
    for move in (False, True):
        print('動く' if move else '止まる', ' | '.join(measure(emu, state, move)))
