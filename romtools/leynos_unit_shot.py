"""レイノス：1 種類の物を、撃たずに進む操縦で画面に入れ、まわり 112×96 px の OBJ だけを見本に足す（検証 393・394 章。試作 433）。前の見本に爆発や噴射の炎が重なっていた種類の撮り直し。
  python3 -W ignore romtools/leynos_unit_shot.py → assets/original/sprites/leynos/byhandler/s<場面>_<処理>_<番号>.png と index.json。使う番号は tools/leynos_unit_pics.py の UNITS"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from leynos_watch import watch, bot_right, w16, s16
import mdgfx
BH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'leynos', 'byhandler'); W, H = 112, 96
TAKE = [('6b', 0x33F0, 1, 'st_scene6b.bin'), ('7in', 0x50B8, 2, 'st_s7_far.bin')]   # 場面・処理・見本の番号・状態
pal = lambda m: [tuple((w16(m, 0xF980 + 2 * i) >> b & 7) * 36 for b in (1, 5, 9)) for i in range(64)]   # 色の表は主記憶の $FFF980〜（leynos_spr.py と同じ）
red = lambda im: sum(1 for p in im.getdata() if p[3] and p[0] > 150 and p[2] < 60)   # 炎と爆発の色（赤〜黄）の px
for sc, h, i, st in TAKE:
    got = []
    def hook(e, m, f):
        for a in range(0xA950, 0xB710, 0x2C):
            if w16(m, a) != h or len(got) >= 40: continue
            x, y = s16(w16(m, a + 0xC)), s16(w16(m, a + 8))
            if f % 3 == 0 and 60 < x < 260 and 50 < y < 180: got.append((Image.fromarray(mdgfx.render(dict(mdgfx.parse(e.save()), pal=pal(m)), True)).crop((x - W // 2, y - H // 2, x + W // 2, y + H // 2)), f, x, y, w16(m, a + 6)))
    watch(st, 3000, bot_right(shoot=False), hook=hook); print(sc, '%04X' % h, '撮った', len(got)); im, f, x, y, face = min(got, key=lambda q: red(q[0])); print('炎の色の px', red(im), '〜', max(red(q[0]) for q in got), 'f', f, '向き', face)
    n = 's%s_%04X_%d' % (sc, h, i); im.save(os.path.join(BH, n + '.png')); p = os.path.join(BH, 'index.json'); ix = [q for q in json.load(open(p)) if (q['scene'], q['handler'], q['i']) != (sc, '%04X' % h, i)]
    ix.append(dict(scene=sc, handler='%04X' % h, i=i, frame=f, side='enemy', x=x, y=y, cx=W // 2, cy=H // 2, face=face)); json.dump(ix, open(p, 'w'))
