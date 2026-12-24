# 場面 6 の一騎打ちの敵が跳ぶ回数（検証 603 章）。実機は st_s6_late を 8000 f：左右へ 240 f ずつ歩き、時々跳ぶ自機の道を json に書く。使い方：python3 v6jumps.py m|s 道.json（s は止まった自機）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
mode=sys.argv[1]; e=Emu('v'); e.load(open('assets/original/romdata/states/st_s6_late.bin','rb').read()); e.data.update_ram(); prev=0;VV=[];OF=[];PP=[]; J=[];air=0;n=0;D=[];px=[]
import collections;C=collections.Counter()
for f in range(8000):
    r=e.ram()[0x7E0000]; w=lambda a:struct.unpack_from('<H',r,a)[0]
    if w(0x14D4)==w(0x14FE):
        for a in(0x7E14D4,0x7E14FE): e.data.memory.assign(a,'|u1',0); e.data.memory.assign(a+1,'|u1',1)
    e.step([] if mode=='s' else (['RIGHT'] if f//240%2==0 else ['LEFT'])+(['B'] if f%90<20 else []))
    r=e.ram()[0x7E0000]; o=[(o,w(o)) for o in range(0x1578,0x17F6,0x3A) if w(o) in(0xD381,0xD3B9,0xD3C1)]
    PP.append((w(0x14EC)+w(0x19CC),w(0x14F0)+w(0x19CE)))
    if not o: continue
    n+=1;h=o[0][1];C['%X'%h]+=1; VV.append(abs(((w(o[0][0]+0x1A)<<16|w(o[0][0]+0x18))+0x80000000)%0x100000000-0x80000000)/65536) if h==0xD3B9 else 0; OF.append(not 0<=w(o[0][0]+0x22)<256); D.append(abs(w(o[0][0]+0x22)-w(0x14EC))if w(o[0][0]+0x22)<32768 else 999); px.append(w(0x14EC))
    if h==0xD381 and prev!=0xD381: J.append(f)
    prev=h
print('実機',mode,n,dict(C),'跳び',len(J),'横の差の中央',sorted(D)[len(D)//2],'自機の画面の横',min(px),max(px))

import json;json.dump({'path':PP},open(sys.argv[2],'w'));print('カメラ',w(0x19CC),w(0x19CE),PP[0],[min(p[i] for p in PP) for i in(0,1)],[max(p[i] for p in PP) for i in(0,1)])
print('地上の速さの中央・最大',sorted(VV)[len(VV)//2],max(VV),'画面の外',sum(OF))
