# ヴァルケン ステージ2：基地の入口（st_s2_gate。会話の途中）から、会話を送ったあと画面の横 $19CC がどこで止まり、何をすると先へ進むか（検証 324 章）
# 使い方：python3 romtools/scratch/verify/vs2gate.py [会話を送ったあとに押し続けるキー ...]
import sys, glob, struct; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v'); e.load(open(glob.glob('assets/original/romdata/states/**/st_s2_gate.bin', recursive=True)[0], 'rb').read())
r = lambda a: struct.unpack_from('<H', e.ram()[0x7E0000], a)[0]; k = sys.argv[1:]; old = None; run = 0
for f in range(1600):
    e.data.memory.assign(0x7E14D4, '<u2', 0x100)
    e.step((['A'] if f % 20 < 10 else []) if f < 300 else k); v = r(0x19CC)
    if v != old:
        if run > 30 or old is None: print('f%d 動き出す %s → %d 自機の画面 %d,%d 処理 %04X' % (f, old, v, r(0x14EC), r(0x14F0), r(0x14CA)))
        run = 0
    else:
        run += 1
        if run == 30: print('f%d 止まっている %d 自機の画面 %d,%d 処理 %04X 右の限界 %d' % (f, v, r(0x14EC), r(0x14F0), r(0x14CA), r(0x1988)))
    old = v
print('終わり', old, r(0x14EC), r(0x14F0))
