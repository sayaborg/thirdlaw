"""検証 577：レイノスの番人を倒し（耐久 +14 の上のバイトに 0xFF）、処理の移り変わりと、生まれた物の処理の数を 20 f ごとに出し、画面を /tmp/lb_*.png に並べる（原作の絵なので外へ出さない）。
 python3 lybosspix.py 状態 処理(16 進) [待つ f] [撮る f …]
 環境変数 NEAR=横,縦：待つ間、自機を番人からその分だけ離れた所へ置き続ける（画面を番人まで送るため）。STAGE=n：番人の段 +1A に n を書く。"""
import os, sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import Emu, mem, w16, s16
from PIL import Image
st, h, wait = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]) if len(sys.argv) > 3 else 100
F = [int(q) for q in sys.argv[4:]] or [4, 14, 24, 36, 50, 64, 80, 100, 130, 160, 200, 240, 300, 360, 420, 500]
e = Emu('l'); e.load(open('assets/original/romdata/states/leynos/%s.bin' % st, 'rb').read())
def run(): e.data.memory.assign(0xFFB044, '|u1', 9); e.step([]); return mem(e)
def W(a, v): [e.data.memory.assign(0xFF0000 + a + i, '|u1', v >> 8 * (1 - i) & 255) for i in (0, 1)]
NEAR = [int(q) for q in os.environ['NEAR'].split(',')] if 'NEAR' in os.environ else None
for _ in range(wait):
    m = run(); T = [a for a in range(0xB3A0, 0xB710, 0x2C) if w16(m, a) == h]
    if NEAR and T: W(0xB03C, w16(m, T[0] + 12) + NEAR[0] & 0xFFFF); W(0xB038, w16(m, T[0] + 8) + NEAR[1] & 0xFFFF)
SL = range(0xA950, 0xB710, 0x2C); C = [a for a in range(0xB3A0, 0xB710, 0x2C) if w16(m, a) == h]
if not C: print(st, 'いない', ['%04X' % w16(m, a) for a in range(0xB3A0, 0xB710, 0x2C) if w16(m, a)]); sys.exit()
B = C[0]; print(st, '枠 %X' % B, '耐久', w16(m, B + 0x14) >> 8, '位置', s16(w16(m, B + 12)), s16(w16(m, B + 8)))
e.data.memory.assign(0xFF0000 + B + 0x14, '|u1', 0xFF); 
if 'STAGE' in os.environ: W(B + 0x1A, int(os.environ['STAGE']) & 0xFFFF)
P = m; I = []; n = collections.Counter(); top = 0
for f in range(1, max(F) + 1):
    m = run(); top = max(top, sum(1 for a in SL if w16(m, a)))
    if w16(m, B) != w16(P, B): print('  f%d 本体 %04X→%04X' % (f, w16(P, B), w16(m, B)))
    for a in SL:
        if w16(m, a) and w16(m, a) != w16(P, a) and a != B: n['%04X' % w16(m, a)] += 1
    if f % 20 == 0:
        if n: print('  f%d' % f, dict(n), '枠', top)
        n.clear(); top = 0
    P = m
    if f in F: I.append(Image.fromarray(e.em.get_screen()[:, :, :3].copy()))
c = Image.new('RGB', (1600, 2 * 142))
for i, q in enumerate(I[:16]): c.paste(q.resize((198, 140)), (i % 8 * 200, i // 8 * 142))
c.save('/tmp/lb_%s.png' % st)
