"""面 9-6 の通路で、管理官の戦車（定義 C248、脚本 F362）を出し、脚本の番地・横・画面・耐久を並べる
  /tmp/venv/bin/python romtools/scratch/verify/ghwarden.py フレーム数 一覧の絵.png    先に ghstage.py start で bah6B の状態を作る"""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.join(H,'..','..')]
from ghplay import Play,two,u,SUIT
from PIL import Image
import numpy as np
p=Play('/tmp/ghbah6B_in.st','ghwarden'); X,Y=325,1160; seen=None; O=Image.new('RGB',(256*4,224*3)); n=0; b=None; T0=None; log=[]
for f in range(int(sys.argv[1])):
    w=p.w(); t=p.talk(); p.guard(); x,y=two(w,SUIT+0x16)+two(w,0x89),two(w,SUIT+0x1A)+two(w,0x8B); g=lambda v:max(-7,min(7,v))
    if T0 is None and t is None:
        p.put(SUIT+0x16,(two(w,SUIT+0x16)+g(X-x))&0xFFFF); p.put(SUIT+0x1A,(two(w,SUIT+0x1A)+g(Y-y))&0xFFFF)
        for o in (0xC,0xE,0x10,0x12): p.put(SUIT+o,0)
    s=u(w,0x1CE4)
    for a in range(0xF40,0x1340,0x40):
        if u(w,a) and u(w,a+0x30)==0xC248: 
            if b is None: b=a; T0=f; p.save('in'); print('出た',f,'段',s,'画面',two(w,0x89),two(w,0x8B),'物',two(w,a+0x16),two(w,a+0x1A),'耐',u(w,a+0x24),'性',hex(u(w,a+0xA)),flush=True)
    if b and u(w,b+0x30)==0xC248:
        r=(hex(u(w,b+0x3A)),); k=(r,s,t is not None)
        if k!=seen: print(f-T0,'段',s,'番地',r[0],'横',two(w,b+0x16)+two(w,0x89),'縦',two(w,b+0x1A)+two(w,0x8B),'画面',two(w,0x89),two(w,0x8B),'自',x,y,'耐',u(w,b+0x24),'話' if t else '',flush=True); seen=k
        if (f-T0) in (60,110,300,420,540,700,900,1100,1300,1500,1700,1900) and n<12: O.paste(Image.fromarray(np.array(p.e.img())[:224,:256,:3]),(n%4*256,n//4*224)); n+=1
    if b is None and f%150==0: print(f,x,y,'画面',two(w,0x89),two(w,0x8B),'話',t is not None,flush=True)
    elif s!=seen and not b: print(f,'段',s,x,y,flush=True); seen=s
    p.step((['A'] if f%16<8 else []) if t is not None else [])
p.save('end'); O.save(sys.argv[2])
