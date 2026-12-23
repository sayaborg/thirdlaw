# ヴァルケン：走る・盾・箱とチップを取る時に、効果音の行列（$0104〜）と 2 つ目の行列（$012F〜）へ入る番号を f ごとに並べる（試作 464）
#  使い方：python3 -W ignore romtools/scratch/verify/vplayersnd.py [状態 …]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = 'assets/original/romdata/states/'
SC = [('走る A', ['A', 'RIGHT'], 50), ('離す', [], 40), ('走る 右右', ['RIGHT'], 40), ('盾 R', ['R'], 40), ('離す', [], 40), ('盾 L', ['L'], 40), ('離す', [], 40), ('盾＋歩く R', ['R', 'RIGHT'], 40), ('離す', [], 40), ('一時停止', ['START'], 4), ('止まり中', [], 40), ('もどす', ['START'], 4), ('あと', [], 40)]
def ram(): return bytes(e.ram()[0x7E0000])
for st in sys.argv[1:] or ('st_s3_in', 'st_s2_right_bot'):
    e.load(open(S + st + '.bin', 'rb').read()); m = ram(); print(st, '割り当て', m[0x218:0x226].hex(), '$0200', m[0x200]); a, b = m[0x100], m[0x12B]
    for n, k, N in SC:
        o = []
        for f in range(N):
            e.step(k); m = ram()
            while a != m[0x100]: a = 4 if a == 0x13 else a + 1; o.append('%d♪%02X' % (f, m[0x100 + a]))
            while b != m[0x12B]: b = 0x2F if b == 0x3E else b + 1; o.append('%d行列2:%02X' % (f, m[0x100 + b]))
        print('  %s：' % n, ' '.join(o), '処理 %02X%02X' % (m[0x14CB], m[0x14CA]))
