"""レイノス2 の出撃時の配分と、武器点が足りないときの判定を調べる。
python3 romtools/scratch/verify/l2allocation.py > /tmp/thirdlaw-power.txt
node tests/l2_power.js /tmp/thirdlaw-power.txt
"""
from l2dashaccel import SATURN_SAVE, Sat

e = Sat()
e.run(2)
e.load((SATURN_SAVE / 'l2_setup2.st').read_bytes())
e.run(2)


def press(button, wait=12):
    e.run(6, [button])
    e.run(wait)


def start_mission():
    for _ in range(5):
        press('DOWN')


def confirmed():
    return [e.peek8(0x0606E7E5 + 3 * i) for i in range(3)]


# AS-7ES の先頭を G-SONIC に替え、必要な 14 点の前後を操作で確認する。
initial = e.save()
e.poke8(0x0606EA4A, 8)
press('B', 60)
press('DOWN')
for _ in range(7):
    press('LEFT')
at14 = e.save()
for points in (13, 14):
    e.load(at14)
    if points == 13:
        press('LEFT')
    press('B', 90)
    if e.peek8(0x0605DE0C) != points:
        raise ValueError('武器点が選択と違います')
    start_mission()
    press('B', 80)
    # 出撃できなければ確定欄は操作前の値が残る。
    if confirmed() != [22, 21 if points == 13 else 14, 22]:
        raise ValueError(f'WEAPON {points} 点での出撃判定が違います')

# 機体ごとの下限・上限と、装置を外して全項目が上限を超えたとき。
# 武器は PUNCH のみ。GARWIN の固定装置を残す。
e.load(initial)
start_mission()
ready = e.save()
for body in range(8):
    base = 0x0605E0E0 + 34 * body
    low = [e.peek16(base + i) for i in (22, 26, 30)]
    high = [e.peek16(base + i) for i in (24, 28, 32)]
    for points in (low, high, [30, 30, 30], [30, 30, low[2]]):
        e.load(ready)
        e.poke8(0x0605DE08, body)
        for i in range(4):
            e.poke8(0x0606EA5A + i, 39 if body == 7 and i == 3 else 0)
        for i in range(7):
            e.poke8(0x0606EA4A + i, 1 if i else 2)
        for i, value in enumerate(points):
            e.poke8(0x0605DE0B + i, value)
        press('B', 52)
        actual = confirmed()
        if actual != [e.peek8(0x0605DE0B + i) for i in range(3)]:
            raise ValueError(f'機体 {body} の配分が確定していません')
        print(body, *points, *actual, flush=True)
