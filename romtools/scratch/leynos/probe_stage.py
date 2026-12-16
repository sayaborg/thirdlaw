# 大きい物の「段階の数え」（+$1A）と耐久力（+$14）を、実機の状態から読む
import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from leynos_stages import *
import leynos_stages as stages, os
D='/home/claude/thirdlaw/assets/original/romdata/states/leynos/'
e=stages.Emu('l'); BIG={0x5B0E:'1面の艦',0x5F36:'3面の番人',0x49AE:'3面の味方の艦',0x4AB6:'2面の付いてくる艦',0x669C:'6面の番人',0x6A18:'7面の艦',0x6148:'4面の番人',0x46FA:'着陸する艦',0x4784:'着陸する艦(2)',0x3620:'6c の機体',0x5CE4:'1面の艦(落ちる)'}
def s16(v): return v-65536 if v>32767 else v
seen=set()
for nm in sorted(os.listdir(D)):
    if 'boot' in nm: continue
    e.load(open(D+nm,'rb').read()); e.run(2); m=mem(e)
    for a in list(range(0xB05C,0xB1E9,0x2C))+list(range(0xB3A0,0xB559,0x2C)):
        h=w16(m,a)
        if h in BIG:
            k=(nm,h); 
            if k in seen: continue
            seen.add(k); print(nm, BIG[h], '耐久', m[a+0x14] if m[a+0x14]<128 else m[a+0x14]-256, '段階の数え', s16(w16(m,a+0x1A)), '箱', m[a+0x10])
