# レイノス 7b：大きい艦が倒れる間（処理 $6BD2、384 f）を実機で見る。艦の耐久 ＋$14 と段 ＋$1A を負にして倒し、散る物（処理 $79B8）の数・位置・速さと成功の旗 $B750 を読む。引数 1：画面を残すフォルダ
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
from leynos_watch import watch, w16, s32, SLOTS
st = {'a': None, 'n': [], 'flag': None}; out = sys.argv[1] if len(sys.argv) > 1 else None
def hook(e, m, f):
    if st['a'] is None:
        if f < 5: return
        a = next((a for a in SLOTS if w16(m, a) == 0x6A18), None)
        if a: st['a'], st['f'] = a, f; e.data.memory.assign(0xFF0000 + a + 0x14, '|u1', 0xFF); e.data.memory.assign(0xFF0000 + a + 0x1A, '|u1', 0xFF); e.data.memory.assign(0xFF0000 + a + 0x1B, '|u1', 0xFF)
        return
    k = f - st['f']; q = [a for a in SLOTS if w16(m, a) == 0x79B8]; st['n'].append(len(q))
    if k in (1, 2, 3, 40): print(k, '%X' % w16(m, st['a']), [(round(s32(m, a + 0xC)), round(s32(m, a + 8)), round(s32(m, a + 0x1E), 2), round(s32(m, a + 0x22), 2), '%X' % w16(m, a + 4)) for a in q[:6]], '艦', round(s32(m, st['a'] + 0xC)), round(s32(m, st['a'] + 8)))
    if out and k in (6, 30, 100, 300): e.img().save(out + '/l7b%03d.png' % k)
    if st['flag'] is None and w16(m, 0xB750): st['flag'] = k
R = watch('st_scene7b.bin', 480, hook=hook)
print('成功の旗', st['flag'], '数（20 f おき）', st['n'][::20])
o = [o for o in R.objs if o.h0 == 0x79B8]; print('出た数', len(o), '寿命', sorted(x.f1 - x.f0 for x in o)[::max(1, len(o) // 8)])
