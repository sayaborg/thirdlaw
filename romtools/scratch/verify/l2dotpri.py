# レイノス2：画面の部品（VDP2）の優先の設定を読み、地形の面（RBG0）に「点ごとに物より手前へ出る」色があるかを調べる（検証 411 章）
#  SFPRMD の RBG0 の欄が 2 なら、色の番号の下 4 ビットが SFCODE の選んだ組に入る点だけ、優先の数の下 1 ビットが 1 になる。絵の並びの印（PNCR のビット 9）も要る
# 使い方：python3 romtools/scratch/verify/l2dotpri.py 状態[,…] [画面を置く所]
import sys, gzip, struct, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
from leynos2_vdp2 import regs
from leynos2_vdp1 import parse, cmds
e = Sat(); e.run(2)
for st in sys.argv[1].split(','):
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st, 'rb').read()); e.run(8); b = bytes(e.save()); r = regs(b); g = lambda o: int(r[o // 2]); C = cmds(parse(b)[0])
    pr = [g(0xF0) & 7, g(0xF0) >> 8 & 7, g(0xF2) & 7, g(0xF2) >> 8 & 7]; n = collections.Counter(c['colr'] >> 13 & 3 for c in C if c['cmd'] < 4)
    print(st, '物の優先（組→数）', pr, '物の組の数', dict(n), '地形', g(0xFC) & 7, '遠景 NBG0', g(0xF8) & 7, 'NBG1', g(0xF8) >> 8 & 7, 'NBG2', g(0xFA) & 7, 'NBG3', g(0xFA) >> 8 & 7, 'SFPRMD %04X' % g(0xEA), 'SFSEL %04X' % g(0x24), 'SFCODE %04X' % g(0x26), 'CHCTLB %04X' % g(0x2A), 'PNCR %04X' % g(0x38))
    if len(sys.argv) > 2: e.img().save('%s/s_%s.png' % (sys.argv[2], st))
