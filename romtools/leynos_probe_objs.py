# 実機の状態ファイルを読みこみ、物体の枠（自機側 $B05C〜、敵 $B3A0〜）から、処理の番地・地図上の位置・耐久力・箱を書き出す。
# 使い方：python3 leynos_probe_objs.py st_scene4c.bin st_stage3_play.bin …（状態ファイルは assets/original/romdata/states/leynos/）
from leynos_stages import *
import leynos_stages as stages, sys
import os
D=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'assets/original/romdata/states/leynos/')
e=stages.Emu('l')
def s16(v): return v-65536 if v>32767 else v
def dump(name, n=300, keys=None):
    e.load(open(D+name,'rb').read()); e.run(1); rates=set()
    for f in range(n):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(keys(f) if keys else []); m=mem(e); rates.add(w16(m,0xF0BC))
    m=mem(e); cx,cy=w16(m,0xF096),w16(m,0xF098)
    print('==',name,'仕事 %X'%(w16(m,0x8000)<<16|w16(m,0x8002)),'画面',cx,cy,'自機(画面)',w16(m,0xB03C),w16(m,0xB038),'出やすさ',sorted(rates),'おまけ',w16(m,0xF0BE),'くじ %X'%w16(m,0xF0BA))
    out=[]
    for a in list(range(0xB05C,0xB1E9,0x2C))+list(range(0xB3A0,0xB559,0x2C)):
        h=w16(m,a)
        if h==0: continue
        out.append('%s%04X@%d,%d hp%d 箱%d'%('味' if a<0xB3A0 else '', h, cx+s16(w16(m,a+0xC)), cy+s16(w16(m,a+8)), m[a+0x14] if m[a+0x14]<128 else m[a+0x14]-256, m[a+0x10]))
    print('  ',' | '.join(out))
for nm in sys.argv[1:]: dump(nm)
