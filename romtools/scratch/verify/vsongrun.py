# ヴァルケン：状態から決まったボタンで進め、曲の行列（書く位置 $012B）に入った番号と、その f・自機の画面の位置・カメラを出す（検証 401 章）。0x80＋n＝曲 n、ほかは鳴り続ける音（$47・$3D・$75 など）
#  使い方：python3 -W ignore romtools/scratch/verify/vsongrun.py f 数 状態 [状態 …]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); h = lambda m, a: struct.unpack_from('<h', m, a)[0]
def ram(): return bytes(e.ram()[0x7E0000])
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); m = ram(); w = h(m, 0x12B); o = []
    for f in range(int(sys.argv[1])):
        for i, v in ((0, 0), (1, 1)): e.data.memory.assign(0x7E0000 + 0x14D4 + i, '|u1', v)
        e.step((['RIGHT', 'Y'] if f // 60 % 4 else ['LEFT', 'Y']) + (['B'] if f % 50 < 25 else [])); m = ram()
        while w != h(m, 0x12B):
            w = 0x12F if w == 0x13E else w + 1; o.append('%d:%02X(カメラ %d)' % (f, m[w], h(m, 0x19CC)) if m[w] >= 0x80 or m[w] not in (0x7F, 0x67) else '%d:%02X' % (f, m[w]))
            if not 0x12F <= h(m, 0x12B) <= 0x13E: break
    print(st, ' '.join(o)[:500], flush=True)
