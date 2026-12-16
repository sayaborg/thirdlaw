from stages import *
import stages
e=stages.Emu('l'); st=open('st_auto7_EAFE.bin','rb').read()
best=None
for ty in range(200,420,12):
    e.load(st); e.run(1); mx=0; seen=set(); t7=None
    for f in range(5000):
        m=mem(e); cx,cy=w16(m,0xF096),w16(m,0xF098); task=w16(m,0x8000)<<16|w16(m,0x8002)
        if task==0xEB0E and t7 is None: t7=f
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        for a in range(0xB3A0,0xB558,0x2C):
            h=w16(m,a)
            if h==0x68DC and int(m[a+0x14])<128: e.data.memory.assign(0xFF0000+a+0x14,'|u1',0xFF)
        k=['RIGHT']
        if cy<ty-3: k.append('DOWN')
        elif cy>ty+3: k.append('UP')
        if f%8<4: k.append('A')
        if f%45<2: k.append('C')
        e.step(k); mx=max(mx,cx)
    print('画面の縦',ty,'で右へ：画面の横の最大',mx,'7b に入ったフレーム',t7,'最後の画面',w16(m,0xF096),w16(m,0xF098),'$B738',w16(m,0xB738))
    if best is None or mx>best[0]: best=(mx,ty,e.save())
open('st_s7_far.bin','wb').write(best[2]); e.load(best[2]); e.run(1); e.img().save('/tmp/view/s7far.png'); print('best',best[:2])
