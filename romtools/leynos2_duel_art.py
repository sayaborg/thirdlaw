"""レイノス2：任務 3 の試合の相手 5 機の絵を、回ごとの状態（l2_duelN_m3_r1〜5.st。romtools/leynos2_duel_run.py が作る）から、その相手の色の組だけを描いて作る（解析 18 の 12 章）。
出力：assets/original/sprites/leynos2/m3_duel_r1〜r5.png（原作の絵）"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leynos2_vdp1 import parse
from leynos2_sprites import quads, clusters, zoom, draw
D = '/home/claude/rom/saturn_save/'; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'leynos2') + '/'
P = {1: [0x46], 2: [0x46], 3: [0x4B], 4: [0x47, 0x49], 5: [0x48]}      # 回ごとの状態に出ている色の組から、自機・計器のものを除いた残り
ix = json.load(open(out + 'index.json'))
for r, pals in P.items():
    b = open(D + 'l2_duelN_m3_r%d.st' % r, 'rb').read(); v1, v2, cr = parse(b); qs = quads(v1); z = zoom(qs)
    g = [it for it in qs if (it[0]['colr'] >> 7) in pals and it[0]['w'] * it[0]['h'] >= 64]
    cl = max(clusters(g, 10), key=len); im = draw(cl, v1, cr, z); im = im.crop(im.getbbox()); name = 'm3_duel_r%d' % r
    im.save(out + name + '.png'); ix[name] = dict(size=im.size, parts=len(cl), scale=round(z, 3), seen=1, votes={}, state='l2_duelN_m3_r%d.st（実機で 1 回戦ずつ撃って進めた）' % r); print(name, im.size)
json.dump(ix, open(out + 'index.json', 'w'), indent=1)
