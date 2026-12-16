import sys; sys.path.insert(0,'/home/claude/vt'); from l2row import *
import collections
# R4 爆弾：艇（動き $060A0708）の横を毎 f 自機の真上（相対 0＝値 1024×16）へ書く（前の解析と同じ準備）。爆弾（物体 113〜299 の 060A…）の縦の位置の差を測る
F=[None]
def hk(R,f):
    m=R.mem() if f==0 else R.m
    if F[0] is None:
        F[0]=[n for n in range(81,113) if R.L(m,OT+120*n+4)==0x060A0708][0]
    a=OT+120*F[0]+0x20; R.e.poke8(a,(16384>>8)&255); R.e.poke8(a+1,0)
R=Run('l2_m4_r4.st'); R.L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]
R.go(1500,hook=hk)
# 爆弾は弾の表の 113〜299 に入る：生まれを shots で拾えないので、主記憶をもう一度動かして拾う
for n,t in R.tr.items():
    if n<113: continue
    c=collections.defaultdict(list); prev=None
    for f,mv,x,y,hp,_ in t:
        if prev and prev[0]==f-1 and prev[1]==mv: c[mv].append(round(y-prev[3],4))
        prev=(f,mv,x,y)
    for mv,v in c.items(): print('物体',n,'%08X'%mv,'縦の差の列',v[:100],'… 最大',max(v),'f数',len(v),'始め',t[0][0])
