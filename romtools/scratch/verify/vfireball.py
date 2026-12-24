"""検証 573：ヴァルケンの大きな火の玉（出す所 $84:E877、動かす所 $85:ED21）が、どの面のどの出来事で出るか。出た数 $1EC0 と、玉ごとの場所・段（枠の ＋04）を f ごとに出す。写しは /tmp にだけ。
 python3 vfireball.py boss1|run10|sec|engine"""
import sys; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
q = sys.argv[1]; st = {'boss1': 'st_boss_real', 'run10': 'st_sc10_k5C', 'sec': 'st_s3_dome', 'engine': 'st_s4_at_1080_504'}[q]; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); A = e.data.memory
def M(): r = e.ram(); k = max(x for x in r if x <= 0x7E1578); return r[k], 0x7E0000 - k
def W(m, a): r, o = m; return r[a + o] | r[a + o + 1] << 8
if q == 'boss1':
    for _ in range(200): A.assign(0x7E14D4, '<u2', 232); e.step([])
e.step([]); m = M(); print([(hex(s), hex(W(m, s))) for s in range(0x1578, 0x17BD, 0x3A) if W(m, s) >= 0x8000]); born = {}; mx = 0; n = 0
for f in range(700):
    A.assign(0x7E14D4, '<u2', 232)
    if q == 'boss1' and f in (5, 150): A.assign(0x7E15EC + 10, '<u2', 0xFFFF)
    if q in ('sec', 'engine') and f == 5: A.assign(0x7E0000 + {'sec': 0x1578, 'engine': 0x15EC}[q] + 10, '<u2', 0xFFFF)
    e.step(['RIGHT'] if q == 'run10' else []); m = M(); c = W(m, 0x1EC0); L = {s for s in range(0x88E, 0x107C, 0x3A) if W(m, s) in (0xED21, 0xED6E)}
    for s in L - set(born): born[s] = f; n += 1; print('f', f, '玉', n, '枠 %04X' % s, '画面のます', W(m, s + 0x14), W(m, s + 0x16))
    for s in set(born) - L: print('f', f, '消えた %04X' % s, '寿命', f - born.pop(s))
    if c > mx: mx = c
    if n and f % 12 == 0 and len(born): Image.fromarray(e.em.get_screen()).save('/tmp/fb_%s_%d.png' % (q, f))
print('いちどきに最大', mx, '全部で', n)
