# 大きい物の耐久力を実機の中で −1 に書きかえて、段階の数えと耐久力がどう変わるかを見る（段階の仕組みの確かめ）
import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from leynos_stages import *
import leynos_stages as stages, os
D='/home/claude/thirdlaw/assets/original/romdata/states/leynos/'
e=stages.Emu('l')
def s16(v): return v-65536 if v>32767 else v
def s8(v): v=int(v); return v-256 if v>127 else v
for nm,H,name in (('st_ship_10400.bin',0x5B0E,'1面の艦'),('st_stage3_play.bin',0x5F36,'3面の番人'),('st_stage3_play.bin',0x49AE,'3面の味方の艦'),('st_stage2_play.bin',0x4AB6,'2面の付いてくる艦'),('st_stage6_play.bin',0x669C,'6面の番人')):
    e.load(open(D+nm,'rb').read()); e.run(2); m=mem(e)
    a=[x for x in list(range(0xB05C,0xB1E9,0x2C))+list(range(0xB3A0,0xB559,0x2C)) if w16(m,x)==H]
    if not a: print(name,'いない'); continue
    a=a[0]; log=[]
    for k in range(10):
        e.data.memory.assign(0xFF0000+a+0x14,'|u1',255)
        for f in range(12): e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([])
        m=mem(e); log.append('処理 %04X 耐久 %d 段階 %d'%(w16(m,a),s8(m[a+0x14]),s16(w16(m,a+0x1A))))
        if w16(m,a)!=H: break
    print(name,'：', ' → '.join(log))
