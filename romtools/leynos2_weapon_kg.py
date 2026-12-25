"""レイノス2 の武器・盾の重さと必要な WEAPON を DIR04/PROGRAM/MAIN.BIN から取り出す。
python3 romtools/leynos2_weapon_kg.py MAIN.BIN
番号 1 は空き。装備番号から行番号を引いて重さ（16 ビット）と点数（8 ビット）を読む。
"""
import json
import sys
from pathlib import Path

data = Path(sys.argv[1]).read_bytes()
out = Path(__file__).resolve().parents[1] / 'assets/original/romdata/leynos2'
kg, points = {}, {}
for n in range(2, 74):
    row = data[0xED70 + n]
    offset = 0xEC50 + 2 * row
    kg[n] = int.from_bytes(data[offset:offset + 2], 'big')
    points[n] = data[0xECE0 + row]

# 任務 1 の初期装備。WEIGHT は 730、WEAPON は 21 点中 16 点が残る。
start = (2, 5, 13, 28, 35, 41)
assert sum(kg[n] for n in start) == 730
assert sum(points[n] for n in start) == 5
for name, table in [('weapon_kg', kg), ('weapon_power', points)]:
    (out / (name + '.json')).write_text(json.dumps(table, separators=(',', ':')))
