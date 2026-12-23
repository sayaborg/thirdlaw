# レイノス 1 面目：敵の艦を、耐久を尽きさせてふつうの道で倒し、沈む動き $5CE4 の跳ね返りと成功の旗までを見る（検証 417 章）。使い方：python3 -W ignore romtools/scratch/verify/lyshipsink.py
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
from leynos_watch import emu,mem,w16,s16,s32,sb,D,SLOTS
e=emu()
for st in ('st_ship_10400.bin','st_ship_9800.bin'):
    e.load(open(D+st,'rb').read()); a=None; L=[]; f0=None; flag=None; hp0=None
    for f in range(900):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); m=mem(e)
        if a is None: a=next((s for s in SLOTS if w16(m,s)==0x5B0E),None); continue
        if f>=60 and f0 is None: e.data.memory.assign(0xFF0000+a+0x14,'|u1',255)
        e.step(['RIGHT','B'] if f%3==0 and f<200 else []); m=mem(e)
        if w16(m,a)==0x5CE4 and f0 is None: f0=f; 
        if f0 is not None:
            if flag is None and w16(m,0xB750): flag=f-f0
            if w16(m,a)==0x5CE4: L.append((f-f0,round(s32(m,a+0xC),1),round(s32(m,a+8),1),round(s32(m,a+0x22),3),round(s32(m,a+0x1E),3)))
    print(st,'枠',a and '%X'%a,'沈み始め',f0,'旗',flag); print('  始め',L[:2],'終わり',L[-1:]); print('  返り',[L[i] for i in range(1,len(L)) if L[i-1][3]>0>L[i][3]][:10])
