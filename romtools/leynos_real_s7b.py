from stages import *
import stages, leynos_bg_all as B
e=stages.Emu('l'); cur=open('st_s7_far.bin','rb').read(); done=False; path=[]
def trial(st,ty,n=2500):
    e.load(st); e.run(1); mx=0; t7=None; seen={}
    for f in range(n):
        m=mem(e); cx,cy=w16(m,0xF096),w16(m,0xF098); task=w16(m,0x8000)<<16|w16(m,0x8002)
        if task==0xEB0E and t7 is None: t7=f; break
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        for a in range(0xB3A0,0xB558,0x2C):
            h=w16(m,a)
            if h in (0x68DC,0x6896,0x68A8,0x65AA) and int(m[a+0x14])<128: e.data.memory.assign(0xFF0000+a+0x14,'|u1',0xFF)
        k=['RIGHT']
        if cy<ty-3: k.append('DOWN')
        elif cy>ty+3: k.append('UP')
        if f%8<4: k.append('A')
        if f%45<2: k.append('C')
        e.step(k); mx=max(mx,cx)
    return mx,t7,e.save()
base=1935
for rnd in range(14):
    best=None
    for ty in range(200,580,30):
        mx,t7,st=trial(cur,ty)
        if best is None or (t7 is not None) or mx>best[0]: best=(mx,ty,st,t7)
        if t7 is not None: break
    path.append((best[1],best[0])); print('回',rnd,'高さ',best[1],'横の最大',best[0],'7b',best[3])
    if best[3] is not None: cur=best[2]; done=True; break
    if best[0]<=base: break
    base=best[0]; cur=best[2]
open('st_s7_last.bin','wb').write(cur); e.load(cur)
for k in range(400): e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(['C'] if k%30<3 else [])
m=mem(e); print('終わり：仕事 %X 画面 %d,%d $B738=%d 面の経過 %d'%(w16(m,0x8000)<<16|w16(m,0x8002),w16(m,0xF096),w16(m,0xF098),w16(m,0xB738),w16(m,0x8076)),'通った高さ',path)
e.img().save('/tmp/view/s7last.png'); open('st_scene7b.bin','wb').write(e.save()) if done else None
