# レイノス 7b：艦を倒し、倒れる処理 $6BD2 の間に音の口 $8088 へ入る番号を、時計の下 2 ビットごとに数える（検証 418 章）。使い方：python3 -W ignore romtools/scratch/verify/ly7bdiesnd.py
import sys,collections; sys.path[:0]=['romtools','romtools/scratch/verify']
from leynos_watch import emu,mem,w16,s16,D,SLOTS
e=emu(); e.load(open(D+'st_scene7b.bin','rb').read()); e.step([]); dead=None; S=collections.Counter(); C=[]; T=collections.Counter()
for f in range(700):
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16); m=mem(e); b=next((a for a in SLOTS if w16(m,a) in(0x6A18,0x6BD2)),None)
    if b and w16(m,b)==0x6A18 and f>30: e.data.memory.assign(0xFF0000+b+0x14,'|u1',255); 
    p=m; e.step([]); m=mem(e)
    if b and w16(m,b)==0x6BD2:
        dead=dead or f; k=('成功まで' if not w16(m,0xB750) else '成功のあと','時計&F=0' if w16(m,0x804C)&15==0 else '&3=0' if w16(m,0x804C)&3==0 else 'ほか'); S[k,'%02X'%(w16(m,0x8088)-1) if w16(m,0x8088) else '-']+=1; C.append(sum(1 for a in SLOTS if w16(m,a) and w16(p,a)!=w16(m,a)))
print('倒れ始め',dead,'続いた f',len(C),'口',dict(S),'新しい物/f %.2f'%(sum(C)/max(1,len(C))),'旗',w16(m,0xB750))
