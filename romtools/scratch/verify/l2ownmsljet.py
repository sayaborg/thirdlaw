"""検証 503：レイノス2 の自機の誘導弾（武器 41）を撃ち、弾・光・煙の絵を色の番号ごとに数える。使い方：python3 l2ownmsljet.py 状態 …"""
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as F
from leynos2_foe_light import ld
from leynos2_vdp1 import parse, cmds
e=F.e
for st in sys.argv[1:]:
    e.load(ld(st)); e.run(2); F.setslot(1,41); e.run(10); K={}; s0=set()
    for f in range(170):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['X'] if f%60 in (20,21) else [])
        for q in cmds(parse(e.save())[0]):
            if q['cmd']<=2 and (0x73280<=q['src']<0x73380 or 0x73480<=q['src']<0x73A80 or 0x76700<=q['src']<0x76A80): k=('%X'%(q['src']&~0x7F),'%X'%q['colr']); K[k]=K.get(k,0)+1
    print(st,dict(sorted(K.items())))
