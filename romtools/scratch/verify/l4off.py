# レイノス 3 面・4a の始め：味方の艦の場所を、実機の画面と地図の絵（leynos_s4a_fg.png）で照らす（試作 468）。使い方：python3 -W ignore romtools/scratch/verify/l4off.py
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
from leynos_watch import emu,mem,w16,s16,D
from PIL import Image
import numpy as np
e=emu(); out={}
for st,ts in (('st_stage3',(100,250)),('st_stage4',(60,170))):
    e.load(open(D+st+'.bin','rb').read()); last=-1; m=mem(e)
    for f in range(4000):
        stop=w16(m,0x8076)==last; last=w16(m,0x8076)
        e.step([['A'],['B'],['C'],['START']][f//16%4] if stop and f%16<8 else []); m=mem(e); t=w16(m,0x8076)
        if t in ts and (st,t) not in out:
            out[st,t]=e.em.get_screen().copy(); print(st,t,out[st,t].shape,'cam',w16(m,0xF098),w16(m,0xF09C),[hex(w16(m,a)) for a in range(0xF098,0xF0B8,4)]); Image.fromarray(out[st,t]).save('/tmp/l4off_%s_%d.png'%(st[-1],t))
            for a in range(0xB05C,0xB3A0,0x2C):
                if w16(m,a): print('  %X %04X x %d y %d'%(a,w16(m,a),s16(w16(m,a+12)),s16(w16(m,a+8))))
        if t>max(ts): break
fg=np.array(Image.open('assets/original/bg/leynos_s4a_fg.png').convert('RGBA')).astype(int); s=out['st_stage4',60].astype(int)
c=fg[60:116,90:262]; M=c[...,3]>0; best=[]
for dy in range(40,90):
    for dx in range(0,140):
        if dx+c.shape[1]>s.shape[1]: continue
        d=np.abs(s[dy:dy+c.shape[0],dx:dx+c.shape[1]]-c[...,:3]).sum(2)[M].mean(); best.append((d,dx,dy))
print(sorted(best)[:3],'絵の 90,60 が画面のここ')
