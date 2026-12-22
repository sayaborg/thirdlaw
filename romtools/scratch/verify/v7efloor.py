# ヴァルケン場面 16 の相手（種類 7E）：画面が横へ流れている f（$199C≠0）は耐久が 4000 より下がらないかを見る（検証 315 章）。
# 使い方：python3 romtools/scratch/verify/v7efloor.py <状態> <f 数>   耐久に 100 を書き、次の f の値を記録する
import sys, struct
sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1], 'rb').read())
rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def find(): return next((b for b in range(0x0600, 0x1A00, 2) if (rd(b) & 0xFFFF) in (0xFBE4, 0xFBF3) and (rd(b + 2) & 0xFFFF) == 0x8283), None)
def spawn():   # 出す処理 $84:FA1E〜$84:FA42 と同じ値：ひな形 $83:F77B の 18 バイト、＋2A・＋34・＋1A・＋28、位置だけ画面の中
    for k in range(0, 0x3A, 2): W(0x1578 + k, 0)
    for k, v in {0: 0xFBE4, 2: 0x8283, 8: 0xF78D, 0xA: 0x1770, 0xC: 0x2000, 0xE: 0, 0x10: 0x20, 0x2A: 0xF99F, 0x34: 0x80, 0x28: 0xFFFF, 0x22: 200, 0x26: 128}.items(): W(0x1578 + k, v)
put_at = int(sys.argv[3]) if len(sys.argv) > 3 else -1; last = None
for f in range(int(sys.argv[2])):
    W(0x14D4, 256)
    if f == put_at: spawn()
    b = find()
    if b and f % 20 == 0: W(b + 0xA, 100)
    e.step(['RIGHT'] if f % 60 < 50 else ['RIGHT', 'B'])
    b2 = find(); v = (hex(b2) if b2 else None, rd(b2 + 0xA) if b2 else None, rd(0x199C) != 0)
    if v != last: print(f, '枠 %s 耐久 %s 流れ %s' % v, 'カメラ', rd(0x19CC), '流れの値', rd(0x199C)); last = v
