# レイノス2 の左上の計器に出る文と、自然回復の待ち（検証 302 章）。
# 使い方：python3 romtools/scratch/verify/l2hudmsg.py [絵の出力先.png]
#   1) 自機の耐久と撃たれた強さ（$06018999）を書いて、gbr＋171 の移り変わりと、戻り始めの f を出す。
#   2) gbr＋182 のビットを 1 つずつ立て（保存データの中を書きかえて読み直す）、2 行目の文の番号 gbr＋173 と長さを出す。
# 絵はリポジトリに入れない（原作の画面なので）。
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, os.path.join(D, '..', '..')]
import leynos2_weapon_fire as W, l2energy as E
from PIL import Image
e = W.e; ims = []
def begin(): W.load('l2_m1_play.st'); e.run(2)
def hud(): return e.img().crop((0, 0, 320, 60)).copy()
for hp, s in ((600, 1), (600, 4), (100, 0), (100, 1)):
    begin(); e.poke8(0x06018999, s); e.poke8(0x060189A8, hp >> 8); e.poke8(0x060189A9, hp & 255)
    q = last = None; up = 0; out = []
    for f in range(130):
        e.step([]); b = e.save(); k = E.gb(b, 171); h = E.gb(b, 164) << 8 | E.gb(b, 165)
        if k != q: out.append('f%d 印%d' % (f, k)); q = k
        if last is not None and h > last and not up: up = f; out.append('f%d 戻り始め' % f)
        last = h
        if f == 20: ims.append(hud())
    print('耐久', hp, '強さ', s, '：', '、'.join(out), flush=True)
for bit in range(7):
    begin(); b = bytearray(e.save()); b[E.off(182)] = 1 << bit; e.load(bytes(b))
    q = None; out = []
    for f in range(100):
        e.step([]); k = E.gb(e.save(), 173)
        if k != q: out.append('f%d 文%d' % (f, k)); q = k
        if f == 12: ims.append(hud())
    print('gbr＋182 ビット', bit, '：', '、'.join(out), flush=True)
if len(sys.argv) > 1:
    o = Image.new('RGB', (640, 60 * ((len(ims) + 1) // 2)))
    for i, m in enumerate(ims): o.paste(m, (i % 2 * 320, i // 2 * 60))
    o.save(sys.argv[1])
