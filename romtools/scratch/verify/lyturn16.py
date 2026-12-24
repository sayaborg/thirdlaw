# レイノス：1 段回す処理 $70E8（16 方位）が「合った」（$B74A≠0）と見る範囲を、全部の角度で実機で測る（検証 589 章）。
#  浮く砲台 $5A4A を敵の枠に置き、位置を自機から決まった角度・距離に毎 f 止めて、16 f ごとの向き ＋19 と $B74A を 12 回ぶん見る。
#  使い方：python3 lyturn16.py [距離 px] [角度の刻み]
import sys, math; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
R = int(sys.argv[1]) if len(sys.argv) > 1 else 80; ST = int(sys.argv[2]) if len(sys.argv) > 2 else 5
e = emu(); st = open(D + 'st_scene7b.bin', 'rb').read(); P = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); W = lambda m, a: w16(m, a) & 0xFFFF
S = 0xB3CC; settle = {}
for deg in range(int(sys.argv[3]) if len(sys.argv) > 3 else 0, int(sys.argv[4]) if len(sys.argv) > 4 else 360, ST):
    e.load(st); hist = []
    for a in range(0xB3A0, 0xB710, 0x2C): P(a, 0)
    for f in range(16 * 14):
        m = mem(e); px, py = W(m, 0xB03C), W(m, 0xB038); e.data.memory.assign(0xFFB044, '|u1', 16)
        if f == 0:
            for i in range(0, 0x2C, 2): P(S + i, 0)
            P(S, 0x5A4A); P(S + 0x18, 0); P(S + 0x1A, 0)
        P(S + 0xC, px + 8 - round(R * math.cos(math.radians(deg)))); P(S + 8, py + 8 + round(R * math.sin(math.radians(deg)))); e.data.memory.assign(0xFF0000 + S + 0x14, '|u1', 0)
        e.step([]); m = mem(e)
        if W(m, S + 0x1A) % 16 == 0: hist.append((W(m, S + 0x18) & 0xFF, 1 if W(m, 0xB74A) else 0))
    settle[deg] = hist
print('距離', R, '：角度（0 右、反時計回り） → 終わりの 4 回の（向き・合った）')
for d, h in settle.items(): print(d, h[-4:])
print('いつまでも合わない角度', [d for d, h in settle.items() if not any(x[1] for x in h[-4:])])
