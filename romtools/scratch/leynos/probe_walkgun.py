# 脚で歩く敵（$544E）の上の砲（砲の表 $5758）が実際に撃つかを実機で見る：敵の弾の枠（$AE78〜）に入った弾の速さと、出た位置を記録する
import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from leynos_stages import *
import leynos_stages as stages, os, collections
D='/home/claude/thirdlaw/assets/original/romdata/states/leynos/'
e=stages.Emu('l')
def s16(v): return v-65536 if v>32767 else v
for nm in sys.argv[1:]:
    e.load(open(D+nm,'rb').read()); e.run(1); prev={}; born={}; res=collections.Counter(); wf=0; ex=[]
    for f in range(7000):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([]); m=mem(e)
        walkers=[(s16(w16(m,a+0xC)),s16(w16(m,a+8))) for a in range(0xB3A0,0xB559,0x2C) if w16(m,a)==0x544E]; wf+= bool(walkers)
        sx,sy=s16(w16(m,0xB766)),s16(w16(m,0xB768))
        for a in range(0xAE78,0xB030,0x2C):
            h=w16(m,a); p=(s16(w16(m,a+0xC)),s16(w16(m,a+8)))
            if h and not prev.get(a): born[a]=(f,p,list(walkers),w16(m,0x804C))
            elif h and a in born and f==born[a][0]+4:
                f0,p0,wk,fc=born.pop(a); v=((p[0]-p0[0])/4,(p[1]-p0[1])/4); sp=round((v[0]**2+v[1]**2)**.5,1)
                near=any(abs(p0[0]-wx)<=8 and abs(p0[1]-(wy-12))<=8 for wx,wy in wk)
                res[('歩く敵の上 12 px から' if near else 'ほか', '%04X'%h, sp)]+=1
                if near and len(ex)<6: ex.append((f0,'数え&$2F=%d'%(fc&0x2F),p0,wk,v))
            prev[a]=h
    print(nm,'脚で歩く敵がいたフレーム',wf); 
    for k,v in sorted(res.items()): print('  ',k,v)
    for x in ex: print('   例',x)
