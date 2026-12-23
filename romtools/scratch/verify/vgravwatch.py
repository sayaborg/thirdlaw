# ヴァルケン：場面の重さ $1958 が替わる f と、その時の自機の処理・位置・縦の速さ・カメラを出す（検証 524 章）。使い方：python3 -W ignore romtools/scratch/verify/vgravwatch.py 状態 f 数 ボタン（+ で同時） [鍵 START]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_%s.bin' % sys.argv[1], 'rb').read()); K = [k for k in sys.argv[3].split('+') if k != '-']; p = None; o = []
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4, '|u1', 232); e.step(K if f % 40 < 30 else [k for k in K if k != 'B']); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]; g = W(0x1958)
    if g != p or f % 100 == 0: print('f%d 場面 %d 重さ 0x%04X 自機 %04X 画面 (%d,%d) 縦の速さ %.2f カメラ (%d,%d)' % (f, W(0x19D0), g, W(0x14CA), S(0x14EC), S(0x14F0), struct.unpack_from('<i', m, 0x14E6)[0] / 65536, S(0x1BC), S(0x1BE)), '★' if g != p and p is not None else ''); p = g
