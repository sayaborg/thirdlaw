# 4b の入口：案内役の味方（$4472／$44DE）が入口に着いて爆弾（$4604）を置き、爆発で入口が開くまでを実機で追う。開いたあと自機を入口へ歩かせて、切り替わりを見る
import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from leynos_stages import *
import leynos_stages as stages
e=stages.Emu('l'); st=open('/tmp/st_4b_end.bin','rb').read(); e.load(st); e.run(1)
def s16(v): return v-65536 if v>32767 else v
def pos(m): return (w16(m,0xF096)+s16(w16(m,0xB03C)),w16(m,0xF098)+s16(w16(m,0xB038)))
def task(m): return '%X'%(w16(m,0x8000)<<16|w16(m,0x8002))
def objs(m):
    o=[]
    for a in list(range(0xA950,0xACC0,0x2C))+list(range(0xB05C,0xB1E9,0x2C)):
        h=w16(m,a)
        if h in (0x4472,0x44DE,0x4604): o.append(('%04X'%h, w16(m,0xF096)+s16(w16(m,a+0xC)), w16(m,0xF098)+s16(w16(m,a+8)), s16(w16(m,a+6))))
    return o
def attr(m): return bytes(m[0x6000:0x6000+32*64])
m=mem(e); a0=attr(m); last=None; boom=None
for f in range(3000):
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([]); m=mem(e); o=objs(m); k=(tuple(x[0] for x in o), task(m))
    if k!=last: print(f, '物', o, '仕事', task(m), '自機', pos(m)); last=k
    a1=attr(m)
    if a1!=a0:
        ch=[(i%32,i//32,a0[i],a1[i]) for i in range(len(a0)) if a0[i]!=a1[i]]
        print(f,'地形の表が変わった：',[(c,r,'%02X→%02X'%(x,y)) for c,r,x,y in ch][:24]); a0=a1; boom=f
    if boom and f>boom+60: break
e.img().save('/tmp/view/4b_open.png'); open('/tmp/st_4b_open.bin','wb').write(e.save())
# 入口へ歩く
for f in range(600):
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16); m=mem(e); p=pos(m)
    if task(m) not in ('EAB2','15660'): print('切り替わり',f,task(m),'自機',p); break
    e.step(['LEFT'] if p[0]>2424 else ['RIGHT'] if p[0]<2408 else [])
    if f%30==0: print('  歩く',f,p,task(m))
