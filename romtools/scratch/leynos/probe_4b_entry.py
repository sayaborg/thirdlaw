# 4b の終わり（建物の入口）で、自機を歩かせて、地図上の位置の変わり方と、場面の切り替わりを見る
import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from leynos_stages import *
import leynos_stages as stages, os
D='/home/claude/thirdlaw/assets/original/romdata/states/leynos/'
e=stages.Emu('l'); e.load(open(D+'st_auto4_EAB2.bin','rb').read()); e.run(1)
def s16(v): return v-65536 if v>32767 else v
for f in range(4000):
    m=mem(e); cx=w16(m,0xF096)
    if cx>=2174 and f>100: break
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    e.step(['RIGHT']+(['B'] if f%90<25 else [])+(['A'] if f%8<4 else [])+(['C'] if f%45<2 else []))
for k in range(200): e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([])
st=e.save(); m=mem(e); print('止まった所：画面',w16(m,0xF096),w16(m,0xF098),'自機（画面）',w16(m,0xB03C),w16(m,0xB038),'＝地図',w16(m,0xF096)+w16(m,0xB03C),w16(m,0xF098)+w16(m,0xB038))
e.img().save('/tmp/view/4b_end.png'); open('/tmp/st_4b_end.bin','wb').write(st)
# そのまま右へ歩かせる
log=[]; t0=w16(m,0x8000)<<16|w16(m,0x8002)
for f in range(900):
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(['RIGHT']); m=mem(e); t=w16(m,0x8000)<<16|w16(m,0x8002)
    p=(w16(m,0xF096)+s16(w16(m,0xB03C)),w16(m,0xF098)+s16(w16(m,0xB038)))
    if not log or log[-1][1]!=p: log.append((f,p,'%X'%t))
    if f in (100,300): e.img().save('/tmp/view/4b_walk%d.png'%f)
print('右へ歩く：', ' '.join('%d:%d,%d'%(f,p[0],p[1]) for f,p,t in log[::6][:60]))
print('仕事の変わり：', sorted(set(t for f,p,t in log)), '最後', log[-1])
