"""検証 553：レイノス2 で自機がやられてからやり直した時、選んでいる枠（$060FB7E7）・倍率・その目標がどうなるか（実）。B で武器を選んでから耐久に 0 を書き、あとはボタンだけ。python3 l2retry.py 状態 [f の数] [絵を撮る f,…]"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
import leynos2_weapon_fire as W
e = W.e; st = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 3000; G = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else []
W.load(st + '.st'); q = None
for f in range(N):
    v = (e.peek8(0x060FB7E7), e.peek16(0x060202F8), e.peek16(0x06018A14) if e.peek16(0x06018A14) in (256, 320, 576, 128) else -1, e.peek16(0x0602F95C) << 16 | e.peek16(0x0602F95E) and 1, e.peek8(0x060FB7FE))
    if v != q: print('f%d 枠 %d 目標 %d 倍率 %d 印 %d %02x 耐久 %d' % ((f,) + v + (e.peek16(0x060189A8),)), flush=True)
    q = v
    if f == 330: e.poke8(0x060189A8, 0); e.poke8(0x060189A9, 0)
    if f in G:
        from PIL import Image; Image.fromarray(e.em.get_screen() if hasattr(e, 'em') else e.screen()).save('/tmp/rt%d.png' % f)
    e.step(['B'] if 230 <= f < 234 or f > 700 and f % 60 < 4 else [])
