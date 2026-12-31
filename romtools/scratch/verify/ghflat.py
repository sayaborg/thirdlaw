"""敵が撃つのを待つ高さを測る：ghflat.py 状態.st 定義。撃つ旗（枠 ＋2E の 8000）を毎 f 立て、敵を自機の横 60 px・縦 dy に置いて、旗が下りる（撃つ）dy の幅を出す。どの高さでも撃つ敵は、幅が見た範囲と同じになる"""
import sys; sys.path[:0]=[__file__.rsplit('/',1)[0],__file__.rsplit('/',3)[0]]
from ghplay import Play,u,two
F,d=sys.argv[1],int(sys.argv[2],16); S=open(F,'rb').read(); p=Play(F,'flat'); w=p.w()
a=next(a for a in range(0xE80,0x1340,0x40) if u(w,a) and u(w,a+0x30)==d and 0<=two(w,a+0x16)<256 and 0<=two(w,a+0x1A)<224); X,Y=two(w,0xE16),two(w,0xE1A); dx=60 if X<128 else -60
def shot(dy):
    p.e.load(S); w=p.w()
    for i in range(3):
        p.put(a+0x2E,(u(w,a+0x2E)|0x8000)&0xffff); p.put(a+0x1A,Y+dy); p.put(a+0x16,X+dx); p.put(a+0xA,(u(w,a+0xA)&0xBFFF)|(0x4000 if dx>0 else 0)); p.step([]); w=p.w()
        if not u(w,a+0x2E)&0x8000: return True
R=[q for q in range(-60,76) if 0<=Y+q<224]; L=[q for q in R if shot(q)]; print(sys.argv[2],'自機',X,Y,'撃つ dy',L and (L[0],L[-1]),'見た範囲',R[0],R[-1])
