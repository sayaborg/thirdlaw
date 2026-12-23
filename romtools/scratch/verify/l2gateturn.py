# レイノス2 任務 2 の門（物 81）：砲身の向き ＋14 と処理を毎 f 追う。門を自機の右に置き、会話が出る前・出ている間・閉じたあとを比べる（検証 398 章。396.4 の訂正のため）
#  使い方：python3 -W ignore romtools/scratch/verify/l2gateturn.py [右へ何 px] [縦 px]
import sys, gzip; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(gzip.open('assets/original/romdata/states/leynos2/l2_m2_gate.st.gz').read()); e.run(1)
dx, dy = [int(v) for v in (sys.argv[1:] + ['100', '0'][len(sys.argv) - 1:])]
A = 0x06018824 + 120 * 81; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
last = None
for f in range(900):
    W16(0x060189A8, 700); W16(A + 0x20, 0x4000 + dx * 16); W16(A + 0x22, 0x4000 + dy * 16)
    e.step(['A'] if f > 500 and f % 20 < 3 else [])
    k = ('%08X' % L(A + 4), [('%04X' % e.peek16(A + o)) for o in (0x14,)])
    if f % 25 == 0 or (last and k[0] != last[0]): print(f, k[0], '+14', k[1][0], '+0E %04X 耐久 %d' % (e.peek16(A + 0xE), e.peek16(A + 0x1C)))
    last = k
