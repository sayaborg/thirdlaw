# ヴァルケン：効果音の待ち行列（$0104〜$0113、書く位置 $0100）と曲の行列（$012F〜）に入った番号を、押したボタンごとに数える（検証 401 章）
#  使い方：python3 -W ignore romtools/scratch/verify/vsound.py [状態 …]
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = 'assets/original/romdata/states/'
SC = [('何もしない', [], 60), ('跳ぶ', ['B'], 12), ('着地まで', [], 90), ('歩く', ['RIGHT'], 60), ('撃つ', ['Y'], 60), ('打撃・盾 A', ['A'], 40), ('盾 L', ['L'], 40), ('武器の切りかえ X', ['X'], 10), ('撃つ 2', ['Y'], 60), ('切りかえ R', ['R'], 10), ('噴く B', ['B'], 90), ('着地まで 2', [], 90), ('ローラー', ['RIGHT', 'L'], 60)]
def ram(): return bytes(e.ram()[0x7E0000])
for st in sys.argv[1:] or ('st_s3_in', 'st_s2_right_bot'):
    e.load(open(S + st + '.bin', 'rb').read()); m = ram(); print(st); w0 = m[0x100]; pm = m[0x12F:0x13F]
    for n, k, N in SC:
        C = collections.Counter(); hp = m[0x14D4]
        for f in range(N):
            e.step(k); m = ram(); w1 = m[0x100]
            while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; C['%02X' % m[0x100 + w0]] += 1   # 書く位置は進めてから書く（$85:F9B0）
            if m[0x12F:0x13F] != pm: print('   曲の行列', f, m[0x12F:0x13F].hex()); pm = m[0x12F:0x13F]
        print('  %s：' % n, dict(C), '傷 %d' % (m[0x14D4] - hp) if m[0x14D4] != hp else '')
