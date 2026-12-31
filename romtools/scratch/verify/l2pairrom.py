# レイノス2：保存した状態の画面を撮り、任務・自機の位置（1/16 px、＋1024 の系）と置き場にいる物の一覧を JSON に書く。l2pairdev.py と組で使う。
# 使い方：python3 romtools/scratch/verify/l2pairrom.py 出力先 状態名 ...
import sys, json, os; sys.path.insert(0, 'romtools')
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
out = sys.argv[1]; R = []; e = Sat(); e.run(2)
P = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
S = lambda v: v - 65536 if v > 32767 else v
for st in sys.argv[2:]:
    e.load(open(SATURN_SAVE / (st + '.st'), 'rb').read()); e.run(4)
    q = [[k, '%08X' % P(0x06018824 + 120 * k), '%08X' % P(0x06018828 + 120 * k), S(e.peek16(0x06018824 + 120 * k + 0x20)) / 16, S(e.peek16(0x06018824 + 120 * k + 0x22)) / 16, S(e.peek16(0x06018824 + 120 * k + 0x1C))] for k in range(4, 113) if P(0x06018828 + 120 * k)]
    r = dict(st=st, n=e.peekL8(0x002FFC19) + 1, gl=e.peekL8(0x002FFC00), x=P(0x060189FC) / 16, y=P(0x06018A00) / 16, z=S(e.peek16(0x06018A14)), objs=q); R.append(r)
    e.img().save(f'{out}/{st}_rom.png'); print(st, r['n'], r['gl'], r['x'], r['y'], r['z'], len(q), e.img().size)
json.dump(R, open(out + '/rom.json', 'w'))
