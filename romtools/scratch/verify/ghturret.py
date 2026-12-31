"""ガンハザード：砲台（B966・B894）が現れてから撃つまでの f と、撃った時の画面の位置：ghturret.py ghnaval_foot 900 RIGHT（/tmp の状態の名、測る f、押し続けるキー）"""
import sys
from ghplay import Play,two,u
s,F,key=sys.argv[1],int(sys.argv[2]),sys.argv[3]; p=Play('/tmp/%s.st'%s,'tw'+s+key); T={0xB966,0xB894}; last={}; born={}
for f in range(F):
    p.step([key]+(['B'] if f%60<30 else [])); w=p.w(); f%8 or p.put(0xE24,360); E=[]
    for a in range(0xF40,0x1340,0x40):
        d=u(w,a+0x30)
        if u(w,a) and d in T:
            x,y=two(w,a+0x16),two(w,a+0x1A); k=u(w,a+0x1C); E.append((x,y,a,d,k))
            if a not in born or k<born[a][1]: born[a]=[f,k]; print(f,hex(a),'出た',x,y,k)
            born[a][1]=k
        else: 
            if born.pop(a,None): print(f,hex(a),'消えた')
    for a in range(0xBC0,0xE00,0x40):
        c=u(w,a)
        if c and not last.get(a) and E:
            x,y=two(w,a+0x16),two(w,a+0x1A); b=min(E,key=lambda e:abs(e[0]-x)+abs(e[1]-y))
            if abs(b[0]-x)+abs(b[1]-y)<60: print(f,hex(b[2]),'撃つ 台',b[:2],'弾',x,y,'生まれて',f-born[b[2]][0],'数え',b[4])
        last[a]=c
