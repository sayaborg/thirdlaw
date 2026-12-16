from stages import *
import stages
e,f0=jump(1)
for k in range(900): e.step(['C'] if k%30<3 else [])
f=0
while f<5600:
    m=mem(e); task=w16(m,0x8000)<<16|w16(m,0x8002)
    if task==0x12872: e.step(['START'] if f%60<3 else []); f+=1; continue
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    k=['RIGHT']
    if f%90<25: k.append('B')
    if f%8<4: k.append('A')
    if f%45<2: k.append('C')
    e.step(k); f+=1
st=e.save(); open('st_s2_landed.bin','wb').write(st)
m=mem(e); slot=[a for a in range(0xB030,0xB1E8,0x2C) if w16(m,a)==0x4784][0]; print('艦の枠 %X'%slot,'艦 画面上',w16(m,slot+0xC),w16(m,slot+8),'自機',w16(m,0xB03C),w16(m,0xB038),'+26',w16(m,slot+0x26),'+2A',w16(m,slot+0x2A))
e.img().save('/tmp/view/s2_landed.png')
# 試し：自機を艦のいろいろな所へ置いて、+$26 が動くかを見る
for dx,dy in [(0,0),(0,30),(0,60),(-40,40),(40,40),(-70,56),(70,56),(0,80)]:
    e.load(st); e.run(1); m=mem(e); sx,sy=w16(m,slot+0xC),w16(m,slot+8)
    got=None
    for k in range(240):
        poke16(e,0xB03C,sx+dx); poke16(e,0xB038,sy+dy); e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([]); m=mem(e)
        if w16(m,slot+0x26)!=0 and got is None: got=k
    print('自機を艦から(%d,%d)に置く：+26 が動き出したフレーム'%(dx,dy),got,'成功の旗',w16(m,0xB750),'艦の処理 %X'%w16(m,slot))
