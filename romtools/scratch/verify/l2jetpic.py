"""検証 502：レイノス2 の自機の噴射の絵を、押し方ごとに並べる（実）。使い方：python3 l2jetpic.py 出力.png
 段：任務 1 で空中の噴射、任務 5 と任務 7 で 右・左・上・下・なし。左から、押し始めて 4〜11 f。自機の上半身（VDP1 の命令 8020）を中心に 96×96 px（世界の px）を 2 倍"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as F
from PIL import Image
from leynos2_vdp1 import parse, cmds
e = F.e; T = range(4, 12); W, Z = 96, 2; rows = [('l2_m1_play.st', 'A', ['A'])] + [(s, k, [k] if k else []) for s in ('l2_run_m5_3000.st', 'l2_begin_m7.st') for k in ('RIGHT', 'LEFT', 'UP', 'DOWN', '')]
c = Image.new('RGB', (W * Z * len(T), W * Z * len(rows)))
for r, (st, k, key) in enumerate(rows):
    try: F.load(st)
    except Exception:
        from leynos2_foe_light import ld; e.load(ld(st[:-3]))
    e.run(2); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 0xBC))
    if k == 'A':
        for f in range(34): hold(); e.step(['A'] if f < 6 else [])
    else:
        for f in range(60): hold(); e.step([])
    L = []
    for f in range(max(T) + 1):
        hold(); e.step(key)
        if f in T:
            z = e.peek16(0x06018A14) / 256; im = e.img().convert('RGB'); C = [q for q in cmds(parse(e.save())[0]) if q['cmd'] <= 2 and q['src'] == 0x8020]; at = tuple(sum(q[i] for q in C[0]['xy']) / 4 for i in (0, 1)) if C and len(C[0]['xy']) == 4 else None; X, Y = at if at else (160, 160 - 24 * z); L.append(at)
            c.paste(im.crop([round(v) for v in (X - W * z / 2, Y - W * z / 2, X + W * z / 2, Y + W * z / 2)]).resize((W * Z, W * Z), 0), ((f - 4) * W * Z, r * W * Z))
    print(r, st, k or 'なし', '倍率', e.peek16(0x06018A14), '上半身の左上', L)
c.save(sys.argv[1])
