"""ステージ1 の終わり（本体の耐久が 2 回尽きたあと）を 1 f ずつ追う：係の番地の替わり目、画面の送り、自機の位置と速さ、艦の位置。絵は /tmp/vs1end.png。試作 431"""
import sys,os,struct;os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));sys.path[:0]=['romtools']
from emu import Emu
from PIL import Image
import numpy as np
e=Emu('v');e.load(open('assets/original/romdata/states/st_boss_real.bin','rb').read())
R=lambda:e.ram()[0x7e0000];rd=lambda a,r=None:struct.unpack_from('<h',R() if r is None else r,a)[0]
def W(a,v): [e.data.memory.assign(0x7E0000+a+i,'|u1',v>>8*i&255) for i in(0,1)]
def slots():
    r=R();return [(a,struct.unpack_from('<H',r,a)[0]) for a in range(0x600,0x1B00,2) if struct.unpack_from('<H',r,a+2)[0] in(0x8283,0x8483) and struct.unpack_from('<H',r,a)[0]>=0x8000]
for f in range(200): W(0x14D4,232); e.step([])
def boss():
    for a,h in slots():
        if a==0x15ec: return h
im=[];t0=None;k=0;ph=0;prev={}
for f in range(1100):
    if ph<2 and f in(5,150): W(0x15ec+0xA,-1); ph+=1; print(f,'kill')
    if f<150: W(0x14D4,232)
    e.step([]);r=R()
    s=dict(slots()); 
    if f>=150:
        for a,h in s.items():
            if h!=0x9da8 and prev.get(a)!=h: print(f-150,hex(a),hex(h),[rd(a+q,r) for q in(0x22,0x26)])
        for a in prev:
            if a not in s and prev[a]!=0x9da8: print(f-150,hex(a),'gone',hex(prev[a]))
        if (f-150)%20==0: print('  ',f-150,'cam',rd(0x1BC,r),rd(0x1BE,r),'me',rd(0x14EC,r),rd(0x14F0,r),'v',round(struct.unpack_from('<i',r,0x14ca+0x18)[0]/65536,2),round(struct.unpack_from('<i',r,0x14ca+0x1c)[0]/65536,2),'boss',rd(0x15ec+0x26,r))
        if (f-150)%45==0: im.append(np.array(e.em.get_screen())[:,:,:3].copy())
    prev=s
n=24;im=im[:n]
Image.fromarray(np.vstack([np.hstack(im[i:i+6]) for i in range(0,len(im)//6*6,6)])).save('/tmp/vs1end.png')
