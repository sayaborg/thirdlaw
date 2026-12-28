"""ガンハザード：面 2-5 の戦車が、いつ・どの角で・何を撃つか：ghtank.py 自機の横 f 数（先に ghvent.py が /tmp/ghvent_fight.st を作る）"""
import sys
from ghplay import Play, two, u
px=int(sys.argv[1]); N=int(sys.argv[2]); B=0xF40
p=Play('/tmp/ghvent_fight.st','ghtankx%d'%px); last=None; old={}; v=lambda w,a:round(int.from_bytes(bytes(w[a:a+4]),'little',signed=True)/65536,2)
for f in range(N):
    p.put(0xE24,300); p.put(0xE16,px+(40 if f%600>300 else 0)); p.put(B+0x24,1500); p.step([]); w=p.w()
    k=(hex(u(w,B+0x3a)),)
    if k!=last: print(px,f,k[0],'角',hex(u(w,B+0x36)),'横',two(w,B+0x16),'縦',two(w,B+0x1a),'自機',two(w,0xE16),two(w,0xE1A)); last=k
    for a in list(range(0xBC0,0xE00,0x40)):
        n=u(w,a)
        if a!=B and n and not old.get(a): print('  新',px,f,hex(a),hex(n),'角',hex(u(w,B+0x36)),'所',two(w,a+0x16)-two(w,B+0x16),two(w,a+0x1a)-two(w,B+0x1a),'速',v(w,a+0xc),v(w,a+0x10),hex(u(w,a+0x30)))
        old[a]=n
