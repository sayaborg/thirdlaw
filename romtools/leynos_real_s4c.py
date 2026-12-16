from stages import *
import stages, leynos_bg_all as B
e=stages.Emu('l'); e.load(open('st_auto4_EAB2.bin','rb').read()); e.run(1)
for f in range(4000):
    m=mem(e); cx=w16(m,0xF096)
    if cx>=2174 and f>100: break
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    e.step(['RIGHT']+(['B'] if f%90<25 else [])+(['A'] if f%8<4 else [])+(['C'] if f%45<2 else []))
for k in range(200): e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([])
st=e.save(); m=mem(e); print('止まった所：画面',w16(m,0xF096),w16(m,0xF098),'自機',w16(m,0xB03C),w16(m,0xB038)); found=None
for px in (245,260,275,290):
    for py in (20,50,80,110,140):
        e.load(st); e.run(1); poke16(e,0xB03C,px); poke16(e,0xB038,py); hit=None
        for f in range(500):
            e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([]); m=mem(e); t=w16(m,0x8000)<<16|w16(m,0x8002)
            if t not in (0xEAB2,) and t not in (0x15660,0x15432,0x15452,0x14FDE,0x1505E,0x155F6,0x11E00,0x164B2,0x11E46,0x14F38,0x14F5E,0x15488,0x15626,0x15690): hit=(f,t,w16(m,0xF096)+w16(m,0xB03C),w16(m,0xF098)+w16(m,0xB038)); break
        if hit: print('自機を画面の (%d,%d) に置く → f%d で仕事 %X（自機の地図上の位置 %d,%d）'%(px,py,hit[0],hit[1],hit[2],hit[3])); found=(px,py); break
    if found: break
if found:
    for k in range(900): e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(['C'] if k%30<3 else [])
    m=mem(e); t=w16(m,0x8000)<<16|w16(m,0x8002); print('そのあと：仕事 %X 画面 %d,%d 自機 %d,%d くじ %X 秒の数え %X 弾の威力 %d'%(t,w16(m,0xF096),w16(m,0xF098),w16(m,0xB03C),w16(m,0xB038),w16(m,0xF0BA),w16(m,0x809E),w16(m,0xB76A)))
    s2=e.save(); open('st_scene4c.bin','wb').write(s2); e.img().save('/tmp/view/s4c.png')
    if t==0xEAC2: B.draw('4c',s2,e,'/home/claude/thirdlaw/assets/original/bg/leynos_s4c_fg.png')
else: print('見つからず')
