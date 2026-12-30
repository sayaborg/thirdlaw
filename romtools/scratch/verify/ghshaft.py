"""ガンハザードの面 11-4 の昇降機を測る：点をたどった後、じっと立つ。200 f ごとに黒い球と砲台を倒す。段ごとの状態を /tmp/<名前>_s<段>_<場面>.st に残す
  /tmp/venv/bin/python romtools/scratch/verify/ghshaft.py 名前 始めの状態.st f 写す間 [横,縦 …]"""
import os, sys; D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(D, "..", ".."), D]
from ghplay import Play,u,two,four,SUIT
from gunhazard_map import cam
from PIL import Image
n,st,N,step=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); way=[tuple(map(int,q.split(','))) for q in sys.argv[5:]]
p=Play(st,n); O=Image.new('RGB',(2080,1140)); k=0; at=None; g0=0
for f in range(N):
    w=p.w(); c=cam(w); s=(u(w,0x1CE4),int(w[0x1BA9])); x,y=two(w,SUIT+0x16)+int(c[0]),two(w,SUIT+0x1A)+int(c[1])
    for a in range(0xE80,0x1340,0x40):
        if u(w,a) and u(w,a+0x30) in (0xBF5E,0xBFD0,0xB85A,0xBA7D,0xD248) and f%200==199: p.put(a+0x24,0)
    if s!=at or f%100==0: print(f,s,'図',int(c[0]),int(c[1]),'自',x,y,'曲%02X %02X'%(w[0x1F00],w[0x1F01]),' '.join(f'{u(w,a+0x30):04X}@{two(w,a+0x16)+int(c[0])},{two(w,a+0x1A)+int(c[1])}:{two(w,a+0x24)}' for a in range(0xE80,0x1340,0x40) if u(w,a) and 0xA000<u(w,a+0x30)<0xE000),flush=True)
    if s!=at: open(f'/tmp/{n}_s{s[0]}_{s[1]}.st','wb').write(p.e.save())
    at=s
    if not way and f%step==0 and k<40: O.paste(p.e.img().convert('RGB').resize((256,224)),(k%8*260,k//8*228)); k+=1
    p.guard(); t=p.talk()
    if t is None and way:
        X,Y=way[0]
        for o in (0xC,0xE,0x10,0x12): p.put(SUIT+o,0)
        for o,d in ((0x16,X-x),(0x1A,Y-y)): p.put(SUIT+o,two(w,SUIT+o)+int(max(-5,min(5,d)))&0xFFFF)
        if abs(X-x)<6 and abs(Y-y)<6: way.pop(0); print(f,'着いた',X,Y)
    p.step(t if t is not None else [])
O.save(f'/tmp/{n}.png'); open(f'/tmp/{n}_out.st','wb').write(p.e.save()); p.sheet() if p.pages else None
