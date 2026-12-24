# ヴァルケン場面 10 の実機：長い敵の穴（種類 58。処理 $82:C981〜C9BE）を全部の枠から拾い、待ち ＋06・段・位置と、長い敵がどの穴から出たかを並べる（検証 601 章）。使い方：python3 vwormwait.py [f 数 2300]
import sys, struct, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc10_play.bin', 'rb').read()); e.data.update_ram(); s = lambda v: v - 65536 if v > 32767 else v; clk = None; f = 0; N = int(sys.argv[1]) if len(sys.argv) > 1 else 2300; last = None
R = lambda: e.ram()[0x7E0000]
for T in range(3 * N):
    r = R(); w = lambda a: struct.unpack_from('<H', r, a)[0]
    for a in (0x7E14D4, 0x7E14FE): e.data.memory.assign(a, '|u1', 0); e.data.memory.assign(a + 1, '|u1', 1)
    tk = clk == w(0x19C2); clk = w(0x19C2)
    e.step((['A'] if T % 16 < 4 else []) if tk else ['RIGHT'] + (['B'] if f % 90 < 20 else [])); r = R(); w = lambda a: struct.unpack_from('<H', r, a)[0]
    if tk: continue
    f += 1; H = [(q, w(q), w(q + 6), w(0x19CC) + s(w(q + 0x22)), w(0x19CE) + s(w(q + 0x26))) for q in range(0x400, 0x1286, 2) if w(q) in (0xC981, 0xC9A9, 0xC9BE)]
    key = [(q, h) for q, h, k, x, y in H]
    if key != last or (w(0x7A) == 0) != (last7 == 0) or w(0x7A) == 0 and f % 20 == 0: print(f, '出ている印 $7A', w(0x7A), '自機', w(0x19CC) + s(w(0x14EC)), w(0x19CE) + s(w(0x14F0)), ' '.join('%04X:%04X 待%d @%d,%d' % h for h in H))
    last = key; last7 = w(0x7A)
    if f >= N: break
