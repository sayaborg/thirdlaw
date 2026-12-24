"""検証 581：レイノス 8c の最後の相手（$3DE6）を倒したあとの処理・爆発の数・体が出ている f を測り、画面を /tmp/ly8c.png に並べる（原作の絵なので外へ出さない）。 python3 ly8cend.py [撮る f …]"""
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_verify import nav
from leynos_watch import emu, mem, w16, s16, D, SLOTS
from PIL import Image
F = [int(a) for a in sys.argv[1:]] or [1, 4, 14, 24, 36, 50, 64, 80, 100, 118, 122, 140, 160, 200, 240, 300]
e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1)
bot = nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14))
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
clk = None; halt = 0; m = mem(e); B = None; g = 0; dead = None; I = []; n = collections.Counter(); P = m
for f in range(24000):
    put(0xB044, 100); e.step(bot(f, m) if B is None else (['A' if f // 16 % 2 else 'START'] if halt and f % 8 < 4 else [])); m = mem(e)
    if B is None:
        q = [a for a in SLOTS if w16(m, a) == 0x3DE6]
        if q: B = q[0]; print('f', f, '最後の相手が出た')
        continue
    halt = w16(m, 0x8076) == clk; clk = w16(m, 0x8076); g += 1
    if dead is None:
        if g == 200: [put(a + 0x14, 0xFF) for a in SLOTS if w16(m, a) == 0x3D7E]; print(g, 'f 障壁 $3D7E をこわす')
        if (w16(m, 0xB72E) and not halt and g > 60) or g > 4000: put(B + 0x14, 0xFF); dead = 0; print(g, 'f 倒す（$B72E＝%d）' % w16(m, 0xB72E), '位置', s16(w16(m, B + 12)), s16(w16(m, B + 8)))
    else:
        if halt: P = m; continue
        dead += 1
        if w16(m, B) != w16(P, B): print('  f%d 本体 %04X→%04X' % (dead, w16(P, B), w16(m, B)))
        for a in SLOTS:
            if w16(m, a) and w16(m, a) != w16(P, a) and a != B: n['%04X' % w16(m, a)] += 1
        if dead % 20 == 0:
            if n: print('  f%d' % dead, dict(n), '会話で止まる' if halt else '')
            n.clear()
        if dead in F: I.append(Image.fromarray(e.em.get_screen()[:, :, :3].copy()))
        if dead >= max(F): break
    P = m
c = Image.new('RGB', (1600, 284))
for i, q in enumerate(I[:16]): c.paste(q.resize((198, 140)), (i % 8 * 200, i // 8 * 142))
c.save('/tmp/ly8c.png')
print('撮った f の明るさ', [(f, sum(q.convert('L').crop((0, 0, q.width, 170)).resize((40, 20)).getdata()) // 800) for f, q in zip(F, I)])
