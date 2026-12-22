# ヴァルケン：得点（$01F2:$01F4、BCD）で NAPALM を持つ決まりを実機で見る（検証 315 章）。
# 使い方：python3 romtools/scratch/verify/vnapalm.py <状態> <$01F4 に書く値 16 進|-> [場面を何回終わらせるか]
#  場面の終わりは原作の処理 $80:9C63 と同じ書き方（$01FE＝2、$14D2＝$8026）で起こす。
import sys, struct
sys.path[:0] = ['romtools']
from emu import Emu
ST = 'assets/original/romdata/states/'
e = Emu('v'); e.load(open(ST + sys.argv[1], 'rb').read())
rd = lambda a: struct.unpack_from('<H', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
show = lambda f, s: print(f, s, '場面 %d 得点 %04X%04X 武器L V%d L%d M%d P%d N%d 残P(N) %d' % (rd(0x19D0), rd(0x1F2), rd(0x1F4), rd(0x66), rd(0x68), rd(0x6A), rd(0x6C), rd(0x6E), rd(0x78)))
show(0, '始め')
last = (rd(0x19D0), rd(0x6E), rd(0x78), rd(0x1F4)); n = int(sys.argv[3]) if len(sys.argv) > 3 else 1
seq = sys.argv[2].split(','); k = 0; cool = 30
for f in range(1, 1500 * n + 1):
    cool -= 1
    if cool == 0 and k < n:
        if seq[min(k, len(seq) - 1)] != '-': W(0x1F2, 0); W(0x1F4, int(seq[min(k, len(seq) - 1)], 16))
        W(0x202, 0); W(0x1FE, 2); W(0x14D2, 0x8026); k += 1
    W(0x14D4, 256)
    e.step(['START'] if f % 40 < 4 else [])
    now = (rd(0x19D0), rd(0x6E), rd(0x78), rd(0x1F4))
    if now != last:
        show(f, '変化')
        if now[0] != last[0]: cool = 900
        last = now
show(f, '終わり')
