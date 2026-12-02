"""レイノス2：物体の位置だけをずらして、一緒に動いた絵の部品を描く（解析 26・27）。近くの別の物の絵が混ざらない。
  python3 romtools/leynos2_shift_art.py <任務> <種類の始めの番地(16進)> <状態ファイル> <物体の番号|spawn> [先に進めるフレーム数]
spawn：物体 81 に、任務の種類の表 $060A0000 のその種類を、自機の右 120 px に出す（leynos2_boss_art.py と同じ書き方）。
出力：assets/original/sprites/leynos2/m<任務>_shift_<番地>.png（原作の絵）"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
from leynos2_vdp1 import parse
from leynos2_sprites import quads, zoom, draw
D = '/home/claude/rom/saturn_save/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'leynos2')
m = int(sys.argv[1]); a0 = int(sys.argv[2], 16); stn = sys.argv[3]; who = sys.argv[4]; pre = int(sys.argv[5]) if len(sys.argv) > 5 else 30
e = Sat(); e.run(2)
def L(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
e.load(open(D + stn, 'rb').read()); e.run(1)
if who == 'spawn':
    tbl = [L(0x060A0000 + i * 4) for i in range(24)]; r1 = 0x0601ADF8
    W32(r1 + 32, 0); W32(r1 + 44 + 32, 0); W16(r1 + 44 + 24, 0x4000 + 120 * 16); W16(r1 + 44 + 26, 0x4000); W16(r1 + 16, 1); W32(r1 + 40, tbl[tbl.index(a0)]); n = 81
else: n = int(who)
for t in range(pre): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])
if who == 'spawn':
    c = [k for k in range(81, 113) if (0 <= L(0x06018824 + k * 120 + 4) - a0 < 0x400 or 0 <= L(0x06018824 + k * 120) - a0 < 0x400)]
    print('出た物体', c); n = c[0] if c else n
base = e.save(); a = 0x06018824 + n * 120
print('物体', n, '位置', (e.peek16(a + 0x20) - 0x4000) / 16, (e.peek16(a + 0x22) - 0x4000) / 16, '耐久', e.peek16(a + 0x1C))
def run(dx):
    e.load(base)
    if dx: W16(a + 0x20, e.peek16(a + 0x20) + dx * 16)
    for t in range(4): e.step([])
    v1, _, cr = parse(e.save()); return v1, cr, quads(v1)
v1, cr, QA = run(0); _, _, QB = run(40)
key = lambda it: (it[0]['colr'] >> 7, tuple(round(x) for x in it[2]))
kb = set(key(it) for it in QB); z = zoom(QA)
# 40 px ずらすと、画面では約 40×倍率 動く。同じ色の組・同じ大きさの部品が、横に 0.6〜1.4 倍のずれ・縦は ±4 で B にあれば、一緒に動いたとみなす（照準の印 83 は除く）
nb = [it for it in QB if key(it) not in set(key(q) for q in QA)]
def moved(it):
    w = it[2][2] - it[2][0]; h = it[2][3] - it[2][1]
    return any((q[0]['colr'] >> 7) == (it[0]['colr'] >> 7) and abs((q[2][2] - q[2][0]) - w) <= 2 and abs((q[2][3] - q[2][1]) - h) <= 2 and 0.6 * 40 * z <= q[2][0] - it[2][0] <= 1.4 * 40 * z and abs(q[2][1] - it[2][1]) <= 4 for q in nb)
mine = [it for it in QA if key(it) not in kb and (it[0]['colr'] >> 7) != 0x83 and moved(it)]
print('部品', len(mine), sorted(set(it[0]['colr'] >> 7 for it in mine)))
if not mine: sys.exit('一緒に動いた部品が無い')
im = draw(mine, v1, cr, z); im = im.crop(im.getbbox()); name = 'm%d_shift_%07X' % (m, a0); im.save(os.path.join(OUT, name + '.png'))
ix = json.load(open(os.path.join(OUT, 'index.json'))); ix[name] = dict(size=list(im.size), parts=len(mine), scale=round(z, 3), seen=1, votes={}, state='%s %s +%d f（物体の位置をずらして一緒に動いた部品）' % (stn, who, pre)); json.dump(ix, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
print(name, im.size)
