"""3 作品の保存状態を 60 フレーム進め、画面を取得できるか調べる。"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'romtools'))
from rom_paths import SATURN_SAVE

STATES = ROOT / 'assets/original/romdata/states'
GAMES = {
    'v': ('ヴァルケン', STATES / 'st_s2_inside.bin'),
    'l': ('レイノス', STATES / 'leynos/st_stage4_play.bin'),
    'l2': ('レイノス2', SATURN_SAVE / 'l2_m1_play.st'),
}


def check(game):
    import numpy as np
    name, state = GAMES[game]
    if game == 'l2':
        from saturn_emu import Sat
        emulator = Sat()
    else:
        from emu import Emu
        emulator = Emu(game)
    emulator.load(state.read_bytes())
    emulator.run(60)
    image = emulator.img()
    shades = 0 if image is None else len(np.unique(np.asarray(image).reshape(-1, 3), axis=0))
    if shades < 8:
        raise SystemExit(f'{name} の画面を確認できません（{shades} 色）')
    print(f'{name} 起動確認（{shades} 色）')


if __name__ == '__main__':
    if len(sys.argv) > 1:
        check(sys.argv[1])
    else:
        # stable-retro は 1 プロセスにつき 1 コア。
        failed = [key for key in GAMES if subprocess.call([sys.executable, __file__, key])]
        if failed:
            raise SystemExit('起動失敗 ' + ', '.join(failed))
