# ヴァルケン：武器 0〜4 を選んで撃ち、効果音の待ち行列に入った番号を数える（検証 401 章）。敵の耐久は毎 f 戻さない（当たった音・爆発の音も出る）
#  使い方：python3 -W ignore romtools/scratch/verify/vweaponsnd.py [状態] [f 数]
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = 'assets/original/romdata/states/'; st = (sys.argv + ['st_s3_in'])[1]; N = int((sys.argv + ['', '60'])[2]) if len(sys.argv) > 2 else 60
def ram(): return bytes(e.ram()[0x7E0000])
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def run(keys, n):
    C = collections.Counter(); F = []
    for f in range(n):
        W(0x14D4, 256); w0 = ram()[0x100]; e.step(keys); m = ram(); w1 = m[0x100]
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; C['%02X' % m[0x100 + w0]] += 1; F.append('%d:%02X' % (f, m[0x100 + w0]))
    return dict(C), ' '.join(F[:14])
for k in range(5):
    e.load(open(S + st + '.bin', 'rb').read()); W(0x66 + 2 * k, 1); n = 0; c = {}
    while ram()[0x1F0] != k and n < 16: c = run(['X'], 1), run([], 14); n += 1
    print('武器 %d（実際 %d）選んだ時' % (k, ram()[0x1F0]), c); run([], 60)
    print('   何もしない', run([], N)[0], '\n   撃つ', *run(['Y'], N), '\n   離す', *run([], 40))
