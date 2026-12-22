# ヴァルケン ステージ3 の外：レールの発射機（3A）のミサイルを実機で追う（検証 383 章）。自機を発射機の上に置き続け、ミサイルの枠（処理 $82:BD35〜）の位置・向きと、消えたわけを出す。
# 使い方：python3 romtools/scratch/verify/vrailmis.py [自機の横のずれ px] [縦のずれ px]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); dx, dy = (int(a) for a in (sys.argv[1:3] + ['-70', '-60'][len(sys.argv) - 1:])); r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
e.load(open('assets/original/romdata/states/st_s3_rail.bin', 'rb').read()); e.step([]); old = {}
for f in range(700):
    R = [a for a in range(0x610, 0x1A00, 0x3A) if r(a + 2) & 0xFF == 0x83 and 0xBC72 <= r(a) & 0xFFFF <= 0xBCFF]
    if f % 100 == 0: print('f', f, 'カメラ', r(0x1C0), r(0x1C2), '発射機', [(r(a + 0x22), r(a + 0x26), '＋12', r(a + 0x12)) for a in R], '自機', r(0x14EC), r(0x14F0))
    if R: W(0x14EC, r(R[0] + 0x22) + dx); W(0x14F0, r(R[0] + 0x26) + dy); W(0x14D4, 256); [W(0x14E2 + i, 0) for i in (0, 2, 4, 6)]
    e.step([]); now = {}
    for a in range(0x610, 0x1A00, 0x3A):
        h = r(a) & 0xFFFF
        if r(a + 2) & 0xFF == 0x83 and 0xBD33 < h < 0xBDAC: now[a] = (h, r(a + 0x22), r(a + 0x26), r(a + 0x0A), r(a + 0x12), r(a + 0x10), r(a + 0x2A))
    for a in now:
        if a not in old: near = min(R, key=lambda q: abs(r(q + 0x22) - now[a][1])) if R else None; print('出た f', f, '枠 %04X' % a, '画面', now[a][1:3], '発射機から', (now[a][1] - r(near + 0x22), now[a][2] - r(near + 0x26)) if near else '', '傷', now[a][3]); old[a] = [f, now[a]]
        else: old[a][1] = now[a]
        if (f - old[a][0]) % 20 == 0: print('   f', f - old[a][0], '%04X' % now[a][0], now[a][1:3], '待ち', now[a][4], '追う', now[a][5], '角', now[a][6])
    for a in [a for a in old if a not in now]: q = old.pop(a); print('消えた', '%04X' % a, '生きた f', f - q[0], '最後', q[1][1:3], '自機', r(0x14EC), r(0x14F0), '耐久', r(0x14D4))
