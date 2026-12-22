# ヴァルケン：NAPALM を撃ち、弾（枠 $112A〜、処理 $82:9946）の動きと跳ね返りをレベルごとに測る（検証 316 章）。
# 使い方：python3 romtools/scratch/verify/vnapalmfire.py <NAPALM を持つ状態> <レベル 1〜3> <f 数> [上|下|-] [絵の名前]
#  状態は vnapalm.py と同じ道で作る（リポジトリの外に置く）。レベルだけ主記憶 $006E に書く。
import sys, struct
sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open(sys.argv[1], 'rb').read())
rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
u = lambda a: rd(a) & 0xFFFF
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
W(0x6E, int(sys.argv[2])); d = {'上': ['UP'], '下': ['DOWN']}.get(sys.argv[4] if len(sys.argv) > 4 else '-', [])
n = 0
while rd(0x1F0) != 4 and n < 12:   # 武器を NAPALM（4 番）まで送る
    e.step(['X'] if n % 2 == 0 else [])
    for _ in range(20): e.step([])
    n += 1
print('武器', rd(0x1F0), 'レベル', rd(0x6E), '力', rd(0x64))
if d:
    for _ in range(40): W(0x14D4, 256); e.step(d)
p = {}
for f in range(int(sys.argv[3])):
    W(0x14D4, 256); e.step(['Y'])
    c = {}
    for b in range(0x10F0, 0x1286, 0x3A):
        if u(b) == 0x9946: c[b] = (rd(b + 0x22), rd(b + 0x26), round(rd(b + 0x1A) + u(b + 0x18) / 65536, 2), round(rd(b + 0x1E) + u(b + 0x1C) / 65536, 2), rd(b + 0x12), rd(b + 0xA), rd(b + 0x28))
    for b in c:
        if b not in p: print('f%d 出 %X x,y %d,%d v %.2f,%.2f 残り跳ね %d 威力 %d 向き %d 力 %d' % ((f, b) + c[b] + (rd(0x64),)))
        elif c[b][2:4] != p[b][2:4]: print('f%d   跳ね %X %d,%d v %.2f,%.2f → %.2f,%.2f 残り %d' % ((f, b) + c[b][:2] + p[b][2:4] + c[b][2:4] + (c[b][4],)))
    for b in p:
        if b not in c: print('f%d   消 %X 最後 %d,%d 残り %d' % (f, b, p[b][0], p[b][1], p[b][4]))
    p = c
    if len(sys.argv) > 5 and f == 30:
        from PIL import Image; Image.fromarray(e.em.get_screen()).save(sys.argv[5])
