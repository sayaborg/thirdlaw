"""検証 503：レイノス2 の爆発のかけら（$06036E8C）の速さ・角度・命を実機で追い、描く命令の四隅も出す。敵の耐久を 30 f ごとに 0 にして出す。使い方：python3 l2chipfly.py"""
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as F
from leynos2_foe_light import ld
from leynos2_vdp1 import parse, cmds
e=F.e; e.load(ld('l2_m1_enemy')); e.run(2); L=lambda a:e.peek16(a)<<16|e.peek16(a+2); W=lambda a,v:(e.poke8(a,v>>8&255),e.poke8(a+1,v&255)); n=0; seen={}
for f in range(900):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    if f%30==0:
        for i in range(81,113):
            a=0x06018824+120*i
            if L(a+4) and 0<e.peek16(a+0x1C)<0x4000: W(a+0x1C,0); n+=1
    e.step(['RIGHT'])
    for i in range(1,300):
        a=0x06018824+120*i
        if L(a+4)==0x06036E8C: seen.setdefault((i,),[]).append((f,[e.peek16(a+q) for q in (8,0xC,0x10,0x12,0x14,0x18,0x20,0x22)]))
    if any(v[-1][0] == f for v in seen.values()): seen.setdefault('絵', []).append((f, [('%X' % q['src'], q['xy']) for q in cmds(parse(e.save())[0]) if q['cmd'] <= 2 and 0x74C00 <= q['src'] < 0x75000]))
print('倒した', n)
for k, v in seen.items():
    if k == '絵':
        for f, q in [z for z in v if z[1]][::8][:10]: print('  絵 f', f, q[:2])
    else: print('枠', k[0], '居た f', len(v), '始め [番号, 0, 横, 縦（1/16 px/f）, 角（1024 で 1 周）, …]', v[0], v[1], '終わり', v[-1])
