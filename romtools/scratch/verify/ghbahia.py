"""面 9-6 の中の壊せる物（隔壁・灯り）を順に回って壊し、壊した後の状態 /tmp/gh<名前>.st を残す（壊れた跡の絵を、地図から切るため）
  python3 ghbahia.py 名前 横,縦 …   brA 2300,150 1600,790 1512,150 ／ brB 1000,440 800,1060 ／ brC 2600,1080 2500,1040 2728,540。先に ghstage.py start で bah6B"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', '..')]
from ghplay import Play,two,u,SUIT
from PIL import Image
import numpy as np
out=sys.argv[1]; pts=[tuple(map(int,a.split(','))) for a in sys.argv[2:]]
p=Play('/tmp/ghbah6B_in.st','c'); p.save=lambda *a:None; O=Image.new('RGB',(256*4,224*3)); i=0; hold=0; n=0; done=set()
for f in range(2600):
    if i>=len(pts): break
    X,Y=pts[i]; w=p.w(); t=p.talk(); p.guard(); x,y=two(w,SUIT+0x16)+two(w,0x89),two(w,SUIT+0x1A)+two(w,0x8B); g=lambda v:max(-7,min(7,v))
    if t is None:
        p.put(SUIT+0x16,(two(w,SUIT+0x16)+g(X-x))&0xFFFF); p.put(SUIT+0x1A,(two(w,SUIT+0x1A)+g(Y-y))&0xFFFF)
        for o in (0xC,0xE,0x10,0x12): p.put(SUIT+o,0)
    if abs(X-x)<8 and abs(Y-y)<8:
        hold+=1
        if hold in (12,90) and n<12: O.paste(Image.fromarray(np.array(p.e.img())[:224,:256,:3]),(n%4*256,n//4*224)); n+=1
        if hold==14:
            for a in range(0xE40,0x1340,0x40):
                if u(w,a) and u(w,a+0x30)==0xCBA0:
                    print(i,hex(a),(two(w,a+0x16)+two(w,0x89),two(w,a+0x1A)+two(w,0x8B)),'耐',u(w,a+0x24),'欄',[hex(u(w,a+o)) for o in (0x1C,0x1E,0x20,0x22,0x3A)]); p.put(a+0x24,0)
        if hold>90: i+=1; hold=0
    p.step((['A'] if f%16<8 else []) if t is not None else [])
O.save(f'/tmp/gh{out}.png'); open(f'/tmp/gh{out}.st','wb').write(p.e.save()); print('済',i)
