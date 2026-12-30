"""ガンハザードの面 11-1（アトラスの外壁）を始めから終わりまで通し、段が替わるたびに状態を /tmp/ghatl1_<場面>_<段>.st に残す。使い方：ghatlas.py フレーム数（終わりまで約 6500）。始めの状態 /tmp/ghatl1_in.st は ghstage.py で作る"""
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
from ghplay import Play,two,u,SUIT
from ghstage import slots,heard,keep,BY
p=Play('/tmp/ghatl1_in.st','c'); p.save=lambda *a:None
now=None; age={}; had=[]
for f in range(int(sys.argv[1])):
    w=p.w(); at=(w[0x1BA9],u(w,0x1CE4)); heard(p.e,had,'atl1')
    if at!=now or f%250==0 and f>3700:
        print(f,at,'図',u(w,0x89),u(w,0x8B),'自機',two(w,SUIT+0x16),two(w,SUIT+0x1A),'曲%02X %02X'%(w[0x1F00],w[0x1F01]),' '.join(f'{u(w,a+0x30):04X}/{u(w,a+0x3A):04X}@{two(w,a+0x16)},{two(w,a+0x1A)}:{u(w,a+0x24)}' for a in slots(w) if u(w,a+0x30))[:300],flush=True)
        if at!=now: keep(p.e,'atl1','%d_%d'%at)
        now=at; p.e.shot(f'/tmp/ghatl1_{f:05d}.png')
    p.guard(); t=p.talk()
    if t is None:
        for a in slots(w):
            if u(w,a+0x30)>0xA000 and u(w,a+0x30) not in BY and u(w,a+0x30)!=0xCD92 and 0<u(w,a+0x24)<0x7000:
                age[a]=age.get(a,0)+1
                if age[a]>100: p.put(a+0x24,0); age[a]=0
    p.step(t or [])
