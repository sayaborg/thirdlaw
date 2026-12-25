"""ヴァルケン場面14。突進ごとの時間・地図上の移動・最高速・15 f ごとの変位を測る。"""
import struct
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))
from emu import Emu

STATES = TOOLS.parent / 'assets/original/romdata/states'


def read(ram, address, fmt='H'):
    return struct.unpack_from('<' + fmt, ram, address)[0]


def measure(e, state, move):
    e.load(state)
    runs, xs, speeds = [], [], []
    for f in range(3000):
        e.data.memory.assign(0x7E14D4, '|u1', 0)
        e.data.memory.assign(0x7E14D5, '|u1', 1)
        if f < 200:
            keys = ['A'] if f % 16 < 4 else []
        else:
            keys = ['LEFT' if f % 360 < 180 else 'RIGHT'] if move else []
        e.step(keys)
        ram = e.ram()[0x7E0000]
        ace = next((a for a in range(0x1578, 0x17BC, 0x3A)
                    if read(ram, a) == 0xDA2D and read(ram, a + 0x2A) == 0xC736), None)
        if ace is not None:
            # +$20 は画面内の16.16固定小数点座標。カメラが動いても地図上の距離で比べる。
            xs.append(read(ram, ace + 0x20, 'i') / 65536 + read(ram, 0x19CC))
            speeds.append(abs(read(ram, ace + 0x18, 'i')) / 65536)
        elif xs:
            distances = [round(abs(x - xs[0])) for x in xs[14:60:15]]
            runs.append(f'{len(xs)}f {xs[-1] - xs[0]:.0f}px 最高{max(speeds):.2f} {distances}')
            xs, speeds = [], []
    if not runs:
        raise ValueError('完了した突進がありません')
    return runs


if __name__ == '__main__':
    emu = Emu('v')
    state = (STATES / (sys.argv[1] if len(sys.argv) > 1 else 'st_sc14_play.bin')).read_bytes()
    for move in (False, True):
        print('動く' if move else '止まる', ' | '.join(measure(emu, state, move)))
