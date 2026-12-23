# レイノス2 任務 2 の門（種類 gate、$060A4190）の絵の部品を、romtools/leynos2_boss_pic.py と同じやり方で拾う（検証 396 章）。絵は /tmp にだけ書く
#  使い方：python3 -W ignore romtools/scratch/verify/l2gatepic.py
import sys, os; sys.path[:0] = ['romtools']
B = os.path.abspath('romtools/leynos2_boss_pic.py'); g = {'__file__': B}; exec(open(B).read().split('for m, a0, st in BOSS:')[0], g)
S, D = set(), g['D']; n = 0
for f, (v1, v2, cr), (w1, _, _) in g['shots']('l2_m2_gate', 0x060A4190):
    qs, rs = g['quads'](v1), g['quads'](w1); z = g['zoom'](qs); at = {}; n += 1
    for it in rs: at.setdefault((it[0]['src'], it[0]['colr']), []).append(it[2])
    cl = [it for it in qs if any(abs(q[0] - it[2][0] - D * z) < 4 and abs(q[1] - it[2][1]) < 4 for q in at.get((it[0]['src'], it[0]['colr']), []))]; big = [it for it in cl if it[0]['colr'] >> 7 == 0x4A]
    x0 = min(i[2][0] for i in big); y0 = min(i[2][1] for i in big)
    S.add(tuple(('%X' % i[0]['src'], '組%02X' % (i[0]['colr'] >> 7), '元の絵 %d×%d' % (i[0]['w'], i[0]['h']), 'まとまりの左上から (%d, %d)' % (round((i[2][0] - x0) / z), round((i[2][1] - y0) / z))) for i in big)); im = g['draw'](big, v1, cr, z)
im = im.crop(im.getbbox()); im.save('/tmp/l2gate.png'); print('回', n, '姿の種類', len(S), 'まとめた絵', im.size)
for s in S: print(*s, sep='\n')
