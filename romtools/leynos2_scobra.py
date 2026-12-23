"""レイノス2：S-COBRA（機体 3 VRS-19A GALLIVER の背中の 2 門の砲。武器の行 7。処理 $060342B8）を出し、絵と動きを取り出す（試作 447）。
  python3 romtools/leynos2_scobra.py [f の数]   -> 毎 f の出し入れの印と数、出す前と後に描いている絵の一覧、画面を並べた図（一時フォルダ）
状態：l2_body3_b（機体 3 で任務 1 を始めた所）。枠 2 に行 7 を入れ、B で出し入れする（出し入れの印 $0602F9D2 の 1 ビット目）。"""
import sys, os, tempfile; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import leynos2_weapon_fire as W
from leynos2_vdp1 import parse, cmds, tex
from PIL import Image
e = W.e; P = lambda n: W.OT + 120 * n; u = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); s16 = lambda a: W.s16(e.peek16(a))
W.load('l2_body3_b.st'); e.run(2); W.setslot(2, 7); e.run(6); e.poke8(0x0602F9D2, 0); e.run(4)
pod = [n for n in range(0, 252) if 0x060342B8 <= u(P(n) + 4) < 0x06034800 or 0x060342B8 <= u(P(n) + 40) < 0x06034800]; print('砲の物', pod, [hex(u(P(n) + 40)) for n in pod])
def spr(): return [(int(c['src']), c['w'], c['h'], int(c['colr']), c['flip'], int(c['pmod']), c['xy']) for c in cmds(parse(e.save())[0]) if c['cmd'] in (0, 1, 2)]
base = spr(); shots = [e.img().copy()]
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 60):
    e.step(['B'] if f < 2 else [])
    if f in (4, 8, 12, 16, 40): shots.append(e.img().copy())
    if f % 4 == 0 or f < 16: print('f', f, '印', e.peek8(0x0602F9D2), '数', W.slot(2)[4], [(s16(P(n) + 24) / 16, s16(P(n) + 44 + 12), s16(P(n) + 44 + 14), s16(P(n) + 44 + 24) / 16, s16(P(n) + 44 + 26) / 16) for n in pod])
now = spr(); b = {q[:4] for q in base}
for q in base: print('前', hex(q[0]), q[1:3], hex(q[3]), q[4:]) 
for q in now: print('今', hex(q[0]), q[1:3], hex(q[3]), q[4:])
w, h = shots[0].size; S = Image.new('RGB', (w * 3, h * 2)); [S.paste(m, ((i % 3) * w, (i // 3) * h)) for i, m in enumerate(shots)]; S.save(os.path.join(tempfile.gettempdir(), 'l2_scobra.png'))
