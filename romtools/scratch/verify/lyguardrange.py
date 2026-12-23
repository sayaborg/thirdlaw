"""検証 537：レイノス 6c の番人の操縦 $3CFA は、地図の横が 1994 px 未満なら左、2416 px 以上なら右の入力を消す（プ）。左の側を実機で見る：
 番人を画面の始め（地図の横 1994 より左）へ運び、自機を番人の左か右に置き続けて、番人が歩いたかを見る。 python3 lyguardrange.py f数 L|R"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import watch, bring, chain
from leynos_stages import w16
P = lambda e, a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); X = []; J = []
def rec(e, m, f):
    P(e, 0x8086, 1); P(e, 0xB044, 0x1000)
    for a in range(0xB3A0, 0xB558, 0x2C):
        h = int(w16(m, a))
        if 0x3620 <= h <= 0x3BB6:
            x = int(w16(m, a + 12)); X.append((f, x + int(w16(m, 0xF096)), '%X' % h, '向きの入力 %X' % int(w16(m, a + 0x1C)))); P(e, 0xB03C, x - 200 if sys.argv[2] == 'L' else x + 80); return
watch('st_scene6c.bin', frames=int(sys.argv[1]), bot=lambda f, m: [], hold=False, hook=chain(bring(0x3620, 215, 96), rec))
print('自機', sys.argv[2], '番人の地図の横', X[5][1], '→', X[-1][1], '入力の種類', sorted({t[3] for t in X[40:]})); print(*X[::60], sep='\n')
