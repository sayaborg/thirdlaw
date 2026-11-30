import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from leynos_stages import *
import leynos_stages as stages
e=stages.Emu('l'); st=open('/tmp/st_4b_end.bin','rb').read()
def s16(v): return v-65536 if v>32767 else v
def pos(m): return (w16(m,0xF096)+s16(w16(m,0xB03C)),w16(m,0xF098)+s16(w16(m,0xB038)))
def task(m): return '%X'%(w16(m,0x8000)<<16|w16(m,0x8002))
def trial(name, tx, keys, n=240):
    e.load(st); e.run(1)
    for f in range(400):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); m=mem(e); p=pos(m)
        if abs(p[0]-tx)<=1: break
        e.step(['LEFT'] if p[0]>tx else ['RIGHT'])
    m=mem(e); p0=pos(m); ys=set(); t=None; pp=p0
    for f in range(n):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(keys(f)); m=mem(e); pp=pos(m); ys.add(pp[1])
        if task(m)!='EAB2': t=(f,task(m),pp); break
    print(name,'横',tx,'：始め',p0,'縦の範囲',min(ys),'〜',max(ys),'最後',pp,'切り替わり',t)
    return t
for tx in (2400,2408,2415,2416,2424,2432,2440):
    trial('下を押す',tx,lambda f:['DOWN'])
trial('その場で跳ぶ(B)',2420,lambda f:['B'] if f<20 else [])
trial('その場で跳ぶ(C)',2420,lambda f:['C'] if f<20 else [])
trial('その場で跳ぶ(A)',2420,lambda f:['A'] if f<20 else [])
trial('左へ歩き続ける',2440,lambda f:['LEFT'],300)
