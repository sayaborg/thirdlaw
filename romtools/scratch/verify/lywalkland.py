"""検証 357：レイノスの脚で歩く敵（$33F0 の組・$544E の組）が、高い所から落ちて着いた時に止まる長さを実機で記録する。
   歩いている敵を画面の上へ LIFT px 持ち上げて落とす（置き方だけ手を入れる）。 python3 lywalkland.py 状態 LIFT [f]"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import watch
from leynos_stages import w16
LIFT = int(sys.argv[2]); N = int(sys.argv[3]) if len(sys.argv) > 3 else 900
SET = {0x33F0: 'A 歩く', 0x34FE: 'A 空中', 0x3594: 'A 着地', 0x544E: 'B 歩く', 0x5520: 'B 空中', 0x557C: 'B 着地'}
def put(e, a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
S = {}; n = [0]
def rec(e, m, f):
    put(e, 0xB044, 0x1000)
    for a in range(0xB3A0, 0xB558, 0x2C):
        h = w16(m, a); s = S.get(a)
        if h not in SET: S.pop(a, None); continue
        x, y = w16(m, a + 12), w16(m, a + 8); vy = (w16(m, a + 0x22) ^ 0x8000) - 0x8000 + w16(m, a + 0x24) / 65536
        if not s: s = S[a] = dict(h=h, t=f, x=x, vy=vy, lift=f)
        if h != s['h']:
            print(f, '枠 %X' % a, SET[s['h']], '→', SET[h], '前の段', f - s['t'], 'f 直前の縦の速さ %.2f' % s['vy'], '前の段で変わった横', x - s['x'], '画面', x, y)
            s.update(h=h, t=f, x=x)
        s['vy'] = vy
        if SET[h].endswith('歩く') and f - s['lift'] > 150 and f - s['t'] > 30 and LIFT < y < 220 and x < 400:
            put(e, a + 8, y - LIFT); s['lift'] = f
watch(sys.argv[1], frames=N, bot=lambda f, m: [], hold=False, hook=rec)
