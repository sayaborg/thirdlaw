# レイノス 1 面目：敵の艦が沈む動き（処理 $5CE4）を実機で見る。艦の枠の処理を $5CE4 に書きかえ、位置・縦の速さ・成功の旗 $B750・新しく出た敵を毎フレーム読む
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
from leynos_watch import watch, w16, s32, SLOTS
from leynos_stages import poke16
st = {'a': None, 'log': [], 'flag': None}
def hook(e, m, f):
    if st['a'] is None:
        for a in SLOTS:
            if w16(m, a) == 0x5B0E:
                st['a'] = a; st['f'] = f; poke16(e, a, 0x5CE4); poke16(e, a + 0xC, 160); poke16(e, a + 8, 0); poke16(e, a + 0x22, 0); poke16(e, a + 0x24, 0); break
        return
    a = st['a']; st['log'].append((f - st['f'], '%X' % w16(m, a), round(s32(m, a + 0xC), 1), round(s32(m, a + 8), 2), round(s32(m, a + 0x22), 3)))
    if st['flag'] is None and w16(m, 0xB750): st['flag'] = f - st['f']
R = watch(sys.argv[1] if len(sys.argv) > 1 else 'st_ship_9800.bin', 700, hook=hook)
L = st['log']; print('枠', st['a'] and '%X' % st['a'], '成功の旗', st['flag'])
if L:
    print(L[:3]); print('向きが返った所', [L[i] for i in range(1, len(L)) if (L[i - 1][4] > 0) != (L[i][4] > 0)][:12])
    print('沈む間に出た敵', [(o.f0 - st['f'], '%X' % o.h0) for o in R.objs if o.grp == '敵' and 1 < o.f0 - st['f'] <= (st['flag'] or 700)][:12])
