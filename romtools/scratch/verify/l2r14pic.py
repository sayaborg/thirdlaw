# レイノス2：宇宙の R14 の脚の絵が、横・縦の速さと向きのどこで替わるか（検証 489 章）。使い方：python3 l2r14pic.py
# 任務 5 の状態から R14 を 1 機選び、毎 f 位置を自機の (±96, −48) px へ戻し、速さと動きの数え（r10＋16）を書いて 12 f 後の脚の絵を読む。ほかの敵は画面の外へ置く（縦も横も 900 px）。胴 $24660 から 40 px より近い脚だけを数え、左右の返しも出す。FACE=0/1 で向きの印を毎 f 書く。速さは 1/16 px/f、右・下が＋
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
T = 0x06018824; PIC = (0x26CE0, 0x27160, 0x275E0, 0x261A0, 0x27A60); BODY = 0x24660; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m5_3000.st', 'rb').read())
def w16(a, v): v &= 65535; e.poke8(a, v >> 8); e.poke8(a + 1, v & 255)
L = [n for n in range(81, 113) if e.peek16(T + 120 * n + 4) == 0x060A and 0x0130 <= e.peek16(T + 120 * n + 6) < 0x0A00]; O = T + 120 * L[0]; s0 = e.save()
print('物', L)
FACE = os.environ.get('FACE'); mid = lambda q: (sum(p[0] for p in q['xy']) / len(q['xy']), sum(p[1] for p in q['xy']) / len(q['xy']))
def pic(X, vx, vy):
    e.load(s0)
    for f in range(16):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
        for n in range(81, 113):
            if n != L[0]: w16(T + 120 * n + 0x20, 0x4000 - 16 * 900); w16(T + 120 * n + 0x22, 0x4000 - 16 * 900)
        if FACE is not None: e.poke8(O + 0x0E, e.peek8(O + 0x0E) & 254 | int(FACE))
        w16(O - 36 + 16, 40); w16(O + 0x20, 0x4000 + 16 * X); w16(O + 0x22, 0x4000 - 16 * 48); w16(O + 0x10, vx); w16(O + 0x12, vy); e.step([])
    A = [q for q in cmds(parse(e.save())[0]) if q.get('xy')]; B = [mid(q) for q in A if q['src'] == BODY]
    c = [q for q in A if q['src'] in PIC and any(abs(mid(q)[0] - b[0]) < 40 and abs(mid(q)[1] - b[1]) < 40 for b in B)]
    return '%d:胴%d:%s' % (e.peek8(O + 0x0E) & 1, len(B), ','.join(sorted({'%X%s' % (q['src'], '左' if q['xy'][1][0] < q['xy'][0][0] else '右') for q in c})) or '無し')
for X in (96,):
    for vy in (-32, -18, -14, 0, 32):
        row = [(vx, pic(X, vx, vy)) for vx in (-48, -34, -30, -18, -14, -8, 0, 8, 14, 18, 30, 34, 48)]
        print('置く所', X, '縦', vy / 16, ' '.join('%+.2f→%s' % (v / 16, p) for v, p in row), flush=True)
