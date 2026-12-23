# レイノス2：任務 1 を終わらせて（終わりの印 $0602F9D0）次の任務の始めまで決定ボタンで送り、耐久・力・枠の弾が前の任務から持ち越されるかを見る（検証 423 章）
#  使い方：[WIN=1] python3 romtools/scratch/verify/l2nextmission.py [状態] [f 数]  （WIN：成功の印 $060FB7FE＝128 を直に書く。無ければ最後の敵の印だけで、任務 1 は艦に押しつぶされて失敗になる）
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; st = sys.argv[1] if len(sys.argv) > 1 else 'l2_boss_m1_go.st'; N = int(sys.argv[2]) if len(sys.argv) > 2 else 9000
P = lambda a, v: (e.poke8(a, v >> 8), e.poke8(a + 1, v & 255))
def look(): return dict(任務=e.peek16(0x0605DE10), 終わり方=e.peek8(0x060FB7FE), 耐久=e.peek16(0x060189A8), 終わり=e.peek8(0x0602F9D0), 時計=e.peek16(0x0602F95C) << 16 | e.peek16(0x0602F95E), 枠=[(W.slot(s)[0] >> 8, W.slot(s)[4], W.slot(s)[9]) for s in range(1, 6)])
W.load(st); e.run(5); print('始め', look()); P(0x060189A8, 300); P(W.SLOT + 128 + 8, 3); P(W.SLOT + 128 + 18, 5); e.run(2); print('書いた後', look()); e.poke8(0x060FB7FE, 128) if os.environ.get('WIN') else e.poke8(0x0602F9D0, 1); p = None; alive = True   # 敵に倒されないよう、終わりの演出（$060FB7FE のビット 7）が立つまで耐久を 300 に保つ
for f in range(N):
    e.step(['B'] if f % 40 < 4 else ['A'] if f % 40 in (20, 21, 22) else []); c = look(); alive = alive and not c['終わり方'] & 128
    if alive and c['耐久'] != 300: P(0x060189A8, 300)
    q = (c['終わり'], c['終わり方'], c['任務'], [x[0] for x in c['枠']], c['時計'] >> 20)
    if q != p or f % 1000 == 999: print(f, c, flush=True)
    p = q
    if f % 1000 == 0: e.img().save(os.environ.get('SHOT', '/tmp') + '/n%05d.png' % f)   # 画面は自分で見るだけ
