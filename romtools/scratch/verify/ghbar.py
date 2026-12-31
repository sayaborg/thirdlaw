"""道の終わりを強敵がふさぐ面（7-11・8-6・9-8）：強敵を倒した後の段・会話・面の移りを並べる。
使い方：ghstage.py start / go で強敵の出た所まで進めて残した状態を渡す。 ghbar.py 状態.st 名 定義（BAE7・B4CE・B26A）"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from ghplay import Play,u,two,SUIT
from PIL import Image
import numpy as np
st,n,d=sys.argv[1:4]; d=int(d,16); p=Play(st,'end'+n); seen=None; O=Image.new('RGB',(256*5,224*3)); k=0; dead=0
for f in range(1700):
    w=p.w(); t=p.talk(); p.guard(); L=[a for a in range(0xF40,0x1340,0x40) if u(w,a) and u(w,a+0x30)==d]
    live=[a for a in L if 0<u(w,a+0x24)<0x8000]
    if f in (400,900) and live: p.put(live[0]+0x24,0); print(f,'倒す',hex(live[0]))
    key=(u(w,0x1CE4),int(w[0xD4]),int(w[0x1BA9]),t is not None,len(L),tuple(hex(u(w,a+0x3A)) for a in L) if f>399 else 0)
    if key!=seen: print(f,key,[(two(w,a+0x16),two(w,a+0x1A)) for a in L],flush=True) if key[:5]!=(seen or key[:5]+(1,))[:5] or f<2 or (f-dead>0 and 400<=f<430) else None; seen=key
    if f%113==0 and k<15: O.paste(Image.fromarray(np.array(p.e.img())[:224,:256,:3]),(k%5*256,k//5*224)); k+=1
    p.step((['A'] if f%16<8 else []) if t is not None else [])
O.save(f'/tmp/end_{n}.png')
