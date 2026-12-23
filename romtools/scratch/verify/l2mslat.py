# レイノス2：自機の誘導弾が体のどこから出るか（検証 495 章）。使い方：python3 l2mslat.py 出力.png [武器の番号 41]。誘導弾の枠（X）で撃ち、撃ってから 1・4・10・28 f 目の画面を並べ、足もとからの位置を出す
# 銃の枠（B）に誘導弾を入れて撃つと、出る所の決まりを通らず足もとに出る（l2shotpath.py の 41 番）。原作の動きではないので使わない
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as F
from PIL import Image
e = F.e; out = sys.argv[1]; k = int(sys.argv[2]) if len(sys.argv) > 2 else 41; q = lambda a: F.s16(e.peek16(a)) / 16
F.load('l2_m1_enemy.st'); e.run(2); F.setslot(1, k); e.run(10); c = Image.new('RGB', (4 * 480, 400)); T = (1, 4, 10, 28); old = set(F.objs())
for f in range(30):
    e.step(['X'] if f < 2 else [])
    if f not in T: continue
    c.paste(e.img().convert('RGB').crop((110, 80, 230, 180)).resize((480, 400), 0), (480 * T.index(f), 0))
    P = [(q(F.OT + 120 * n + 0x20) - 1024, 1024 - q(F.OT + 120 * n + 0x22)) for n, o in F.objs().items() if n not in old and 19 <= n <= 80 and o[0] & 0xFFFFF == 0x21AF0]
    print('f', f, '倍率', e.peek16(0x06018A14), '足もとからの前・上 px', [(round(x), round(y)) for x, y in P])
c.save(out)
