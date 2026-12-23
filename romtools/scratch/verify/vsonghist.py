# ヴァルケン：状態ファイルごとに、曲の行列（$012F〜$013E）に残っている頼みの並び（＝その場面までに替わった曲。0x80＋曲の番号）と、書く位置を出す（検証 401 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vsonghist.py
import sys, glob, os; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); P = None
for p in sorted(glob.glob('assets/original/romdata/states/st_s*.bin')):
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    m = bytes(e.ram()[0x7E0000]); w = m[0x12B] | m[0x12C] << 8; q = m[0x12F:0x13F]
    print(os.path.basename(p)[3:-4].ljust(16), '場面 %02X' % m[0x1E], m[0x126:0x12F].hex(), q.hex(' '))
