# ヴァルケン場面 5 の実機：動いてくる母艦の甲板に、着く前から乗せて、甲板に対する動きを見る（検証 619 章）。使い方：python3 deckride.py [状態]
import sys, struct, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); P = 'assets/original/romdata/states/' + (sys.argv[1] if len(sys.argv) > 1 else 'st_s5_play') + '.bin'
def W(a): return struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def put(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
K = [0]
def step(k): K[0] += 1; put(0x14D4, 300); put(0x14FE, 300); e.step((['A'] if K[0] % 16 < 3 else []) if W(0x1B7A) else k)
def look(): return W(0x19C2), W(0x14EC), W(0x14F0), W(0x7A), W(0x7C), W(0x14E2), W(0x14E6), '%04X' % (W(0x14CA) & 0xFFFF), W(0x7E), W(0x19D0)
e.load(open(P, 'rb').read()); e.step([]); print('始め', look())
n = 0
while W(0x19C2) < 2540 and n < 5000: step([]); n += 1
print('出たあと', look()); S = e.save()
for nm, key in (('放す', lambda f: []), ('右', lambda f: ['RIGHT'] if 60 <= f < 100 else []), ('左', lambda f: ['LEFT'] if 60 <= f < 100 else []), ('跳ぶ', lambda f: ['B'] if 60 <= f < 80 else []), ('撃つ', lambda f: ['Y'] if f >= 60 and f % 8 < 4 else [])):
    e.load(S); e.step([]); o = []; H = ''
    for f in range(170):
        if f < 2: put(0x14EC, W(0x7A) + 330); put(0x14F0, W(0x7C) - 8)
        step(key(f)); q = look()
        if f % 12 == 0: o.append('%d:%+d,%+d%s' % (f, q[1] - q[3], q[2] - q[4], '' if q[7] == H else '(' + q[7] + ')')); H = q[7]
    print(nm, '（f:甲板から見た横, 縦）', ' '.join(o), '甲板', q[3:5], '場面', q[9], flush=True)
