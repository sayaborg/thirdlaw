"""レイノス2：任務の最後の敵の絵を、本来の場所の状態から取る（検証 393 章。試作 433）。
物の自機からの位置（枠の ＋20・＋22。1/16 px、まん中 0x4000）を書いて画面に入れ、横へ D px ずらした時に同じだけ動いた駒だけを描く（動かない駒は、ほかの物）。色の表も、その場所の物になる。
  python3 -W ignore romtools/leynos2_boss_pic.py → assets/original/sprites/leynos2/m<任務>_boss_<番地>.png"""
import sys, os, json, gzip
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
from leynos2_vdp1 import parse
from leynos2_sprites import quads, zoom, draw
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original'); OUT = os.path.join(ROOT, 'sprites', 'leynos2'); AT, D = (-90, -20), 24
BOSS = [(5, 0x060A1CA8, 'l2_boss_m5_go'), (2, 0x060A5D58, 'l2_m2_base')]   # 任務・種類の始めの番地・状態
def shots(st, a0):
    e = Sat(); e.run(2); e.load(gzip.open(os.path.join(ROOT, 'romdata', 'states', 'leynos2', st + '.st.gz')).read()); e.run(1)
    L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
    def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
    def step(k=1): [(W16(0x060189A8, 700), e.step([])) for _ in range(k)]   # 自機の耐久を保つ
    def put(o, dx):
        [(W16(o + 0x20, 0x4000 + (AT[0] + dx) * 16), W16(o + 0x22, 0x4000 + AT[1] * 16), step()) for _ in range(3)]; return parse(e.save())
    for f in range(12):
        step(20); o = next((a for a in (0x06018824 + 120 * n for n in range(81, 113)) if 0 <= L(a + 4) - a0 < 0x400), None)
        if o: put(o, 0); yield f, put(o, 0), put(o, D)
for m, a0, st in BOSS:
    got = []
    for f, (v1, v2, cr), (w1, _, _) in shots(st, a0):
        qs, rs = quads(v1), quads(w1); z = zoom(qs); at = {}
        for it in rs: at.setdefault((it[0]['src'], it[0]['colr']), []).append(it[2])
        cl = [it for it in qs if any(abs(q[0] - it[2][0] - D * z) < 4 and abs(q[1] - it[2][1]) < 4 for q in at.get((it[0]['src'], it[0]['colr']), []))]
        area = lambda c: sum((q[2][2] - q[2][0]) * (q[2][3] - q[2][1]) for q in c); pal = {}
        for it in cl: pal.setdefault(it[0]['colr'] >> 7, []).append(it)   # 物 1 つは色の組 1 つ。たまたま同じだけ動いた、ほかの物を除く
        got += [(k, len(c), area(c), (c, v1, cr, z)) for k, c in pal.items()]
    #  色の組はいちばん多くの回に動いた物、姿はその中でいちばん多い（駒の数・面積）の組
    k = Counter(q[0] for q in got).most_common(1)[0][0]; got = [q for q in got if q[0] == k]; way = Counter(q[1:3] for q in got).most_common(1)[0][0]; best = next(q[3] for q in got if q[1:3] == way)
    print(m, '色の組 %02X' % k, '回', len(got), '姿（駒・面積）', way)
    im = draw(*best); im = im.crop(im.getbbox()); name = 'm%d_boss_%07X' % (m, a0); im.save(os.path.join(OUT, name + '.png')); p = os.path.join(OUT, 'index.json'); ix = json.load(open(p))
    ix[name] = dict(size=im.size, parts=len(best[0]), scale=round(best[3], 3), seen=1, votes={}, state='%s（romtools/leynos2_boss_pic.py）' % st); json.dump(ix, open(p, 'w'), ensure_ascii=False, indent=1); print(name, im.size)
