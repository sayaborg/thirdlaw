# ヴァルケン：画面の送りは 2 組ある（$1998/$199A ＝ 手前の地図、$199C/$199E ＝ 奥の地図）。状態ごとに、毎 f の 2 組の合計と、違った f の数を数え、
# 奥の送りで動く物（下の H の処理を通った物）が居たかも出す（検証 595 章）。使い方：python3 vscroll2.py 状態の名前の始め… ［フレーム数］
import sys, glob, os; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); n = 240; pre = [a for a in sys.argv[1:] if not a.isdigit()]
for a in sys.argv[1:]:
    if a.isdigit(): n = int(a)
s16 = lambda v: v - 65536 if v & 0x8000 else v
for p in sorted(x for q in pre for x in glob.glob('assets/original/romdata/states/' + q + '.bin')):
    for keys in (['RIGHT'], ['LEFT', 'B']):
        try: e.em.set_state(open(p, 'rb').read())
        except Exception as x: print(os.path.basename(p), '読めない'); break
        t = [0] * 4; d = 0
        for f in range(n):
            e.step(keys); r = e.ram()[0x7E0000]; W = lambda a: s16(int(r[a]) | int(r[a + 1]) << 8)
            v = [W(a) for a in (0x1998, 0x199A, 0x199C, 0x199E)]
            d += v[:2] != v[2:]; t = [x + y for x, y in zip(t, v)]
        print('%-22s %-5s 手前 %5d %5d 奥 %5d %5d 違う f %3d 重さ %.3f' % (os.path.basename(p)[:-4], keys[0], *t, d, W(0x1958) / 65536), flush=True)
