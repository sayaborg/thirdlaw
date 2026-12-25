"""レイノス2 の武器・盾を 1 個ずつ装備し、出撃確定時の WEAPON POW LEFT から必要点を照合。
python3 romtools/scratch/verify/l2weaponpower.py [装備番号 …]（省略時は空欄と全 72 品）
"""
import json
import sys
from pathlib import Path

from l2dashaccel import SATURN_SAVE, Sat

path = Path(__file__).resolve().parents[3] / 'assets/original/romdata/leynos2/weapon_power.json'
points = {'1': 0, **json.loads(path.read_text())}
e = Sat()
e.run(2)
e.load((SATURN_SAVE / 'l2_setup2.st').read_bytes())
e.run(2)
for _ in range(5):
    e.run(6, ['DOWN'])
    e.run(12)
start = e.save()
for key in sys.argv[1:] or points:
    expected = points[key]
    e.load(start)
    for i in range(7):
        e.poke8(0x0606EA4A + i, int(key) if i == 0 else 1)
    e.poke8(0x0605DE0B, 18)  # MOBILE + WEAPON + REPAIR = 65
    e.poke8(0x0605DE0C, 25)
    e.run(6, ['B'])
    e.run(52)
    budget = e.peek8(0x0606E7E8)
    left = e.peek8(0x0606E7DD)
    if budget != 25 or budget - left != expected:
        raise ValueError(f'装備 {key}: 配分 {budget} 残り {left} 表 {expected}')
    print(key, budget - left, flush=True)
