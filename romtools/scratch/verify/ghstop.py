# 原作の敵が「止まれ」（脚本の命令）から何 px 滑って止まるか。使い方：python romtools/scratch/verify/ghstop.py 面 画面の横 f数（例 1-2 2600 2600）
import sys, pathlib; sys.path[:0]=[str(pathlib.Path(__file__).resolve().parents[2])]
import gunhazard_map as M
from gunhazard import Game,WRAM
u=lambda w,a:int(w[a])|int(w[a+1])<<8
sg=lambda v:v-65536 if v>32767 else v
st=sys.argv[1]; X=int(sys.argv[2]); N=int(sys.argv[3]); g=Game(); g.start(0,st,wait=1); full=[0]; t0=None; f=0; H={}; R={}
while f<9000:
    M.guard(g.e,full); w=g.e.ram()[WRAM]; cx,cy=M.cam(w)
    if t0 is None and f>400 and cx>=X: t0=f
    if t0 is not None and f-t0>N: break
    g.e.step(M.tap(f) if f<400 or t0 is not None else M.right(f)); f+=1; w=g.e.ram()[WRAM]
    if t0 is None: continue
    me=sg(u(w,0xE16)); cam=M.cam(w)[0]
    for a in range(0xE80,0x1240,0x40):
        h=u(w,a+0x24); k='%04X'%u(w,a+0x30); x=sg(u(w,a+0x16))
        if u(w,a) and 0<h<0x8000 and k!='D502': H.setdefault((a,k),[]).append((f-t0,x+cam,x-me,'%04X'%u(w,a+0x3A)))
for (a,k),T in H.items():
    i=1
    for i in range(6,len(T)-60):
        p,q=T[i-1][3],T[i][3]
        if p!=q and T[i][0]-T[i-1][0]==1:
            v=(T[i][1]-T[i-4][1])/4
            if abs(v)>.8:
                end=T[i+45]; tr=[T[i+j][1]-T[i][1] for j in range(0,46,5)]
                if abs(T[i+45][1]-T[i+40][1])<=1: print(st,k,'f',T[i][0],p,'→',q,'速さ %.1f'%v,'相手まで',T[i][2],'→',end[2],'滑り',tr)
