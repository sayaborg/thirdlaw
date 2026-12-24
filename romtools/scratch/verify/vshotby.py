# ヴァルケンの実機：撃たずに道を進む間、敵の弾が出た f・出た所（画面 px）・始めの速さ・種類の番地を並べ、数を足す（検証 601 章。vwhohit.py は「近い敵」で分けるので、並んで飛ぶ敵では持ち主を取りちがえる）。使い方：python3 vshotby.py 状態 [f 数 1800] [並べる数 40]
import sys, struct, collections, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1], 'rb').read()); e.data.update_ram(); N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800; K = int(sys.argv[3]) if len(sys.argv) > 3 else 40
s16 = lambda v: v - 65536 if v > 32767 else v; live = {}; C = collections.Counter(); n = 0; full = 0
for f in range(N):
    r = e.ram()[0x7E0000]; w = lambda a: struct.unpack_from('<H', r, a)[0]
    if w(0x14D4) == w(0x14FE):
        for a in (0x7E14D4, 0x7E14FE): e.data.memory.assign(a, '|u1', 0); e.data.memory.assign(a + 1, '|u1', 1)
    e.step(['RIGHT'] + (['B'] if f % 90 < 20 else [])); r = e.ram()[0x7E0000]; w = lambda a: struct.unpack_from('<H', r, a)[0]; now = {}
    for t in range(0x1286, 0x14CA, 0x3A):
        if w(t): now[t] = (w(t), s16(w(t + 0x22)), s16(w(t + 0x26)))
    full += len(now) == 10
    for t, (h, x, y) in now.items():
        if t not in live or abs(x - live[t][1]) > 40:
            C['%04X' % h] += 1; n += 1; q = [(abs(s16(w(o + 0x22)) - x) + abs(s16(w(o + 0x26)) - y), '%04X' % w(o)) for o in range(0x1578, 0x17F6, 0x3A) if w(o)]
            if n <= K: print(f, '枠 %04X 処理 %04X' % (t, h), '画面', x, y, '近い敵', min(q)[::-1] if q else '-')
    live = now
print(sys.argv[1], dict(C), '合計', n, '枠 10 個が埋まった f', full)
