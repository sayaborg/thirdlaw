"""原作データは既定でリポジトリと同じ階層の local-rom/ に置く。"""
import os
from pathlib import Path

ROOT = Path(os.environ.get('THIRDLAW_ROM_DIR', Path(__file__).resolve().parents[2] / 'local-rom')).resolve()
ROM = {
    'l': os.environ.get('LEYNOS_ROM', str(ROOT / 'leynos/Juusou Kihei Leynos (Japan).md')),
    'v': os.environ.get('VALKEN_ROM', str(ROOT / 'valken/Juusou Kihei Valken (Japan).sfc')),
    'g': os.environ.get('GUNHAZARD_ROM', str(ROOT / 'gunhazard/Front Mission Series - Gun Hazard (Japan).sfc')),
}
SATURN_SAVE = ROOT / 'saturn_save'
