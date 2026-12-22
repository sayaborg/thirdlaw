"""検証 356：レイノス 6c の番人（$3620・跳ぶ $3804・着地 $38FE・構え $3976）の段の並びと長さを実機で記録する。 python3 lyguardland.py f
   leynos_verify.py の L25 と同じ置き方（部屋の印 $8086、番人を画面へ運ぶ）。番人が歩いて 40 f たつごとに、自機を番人の横 120 px に置いて跳ばせる"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import watch, bring, chain
from leynos_stages import w16
def put(e, a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
S = {'h': None, 't': 0, 'shot': set(), 'n': 0}
def rec(e, m, f):
    put(e, 0x8086, 1); put(e, 0xB044, 0x1000)
    for a in range(0xB3A0, 0xB558, 0x2C):
        h = w16(m, a)
        if not 0x3620 <= h <= 0x3BB6: continue
        x = w16(m, a + 12); vy = (w16(m, a + 0x22) ^ 0x8000) - 0x8000 + w16(m, a + 0x24) / 65536
        if h != S['h']: print(f, '%s → %X' % ('%X' % S['h'] if S['h'] else '-', h), '前の段の長さ', f - S['t'], '縦の速さ %.2f' % vy, '画面 横', x, '縦', w16(m, a + 8), '前の段で変わった横', x - S.get('x', x)); S.update(h=h, t=f, x=x)
        if h == 0x3620 and f - S['t'] == 40 and x < 400: put(e, 0xB03C, x - 120 if x > 160 else x + 120)
        return
watch('st_scene6c.bin', frames=int(sys.argv[1]), bot=lambda f, m: [], hold=False, hook=chain(bring(0x3620, 250, 96), rec))
