# 「絵の表が 0」の砲（$5758・$67DC・$31E4）は、$B73C に残った値が 0 でないときだけ撃つ。実機でその値を見る
import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from leynos_stages import *
import leynos_stages as stages, os
D='/home/claude/thirdlaw/assets/original/romdata/states/leynos/'
e=stages.Emu('l')
USERS={0x544E:'脚で歩く敵',0x669C:'6面の番人',0x6148:'4面の番人',0x3060:'$3060',0x30F0:'$30F0'}
for nm in sorted(os.listdir(D)):
    if not ('play' in nm or 'scene' in nm or 'auto' in nm or nm in('st_stage1.bin',)): continue
    e.load(open(D+nm,'rb').read()); e.run(1); nz=0; seen={}; tot=0; nzu=0; totu=0
    for f in range(900):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([]); m=mem(e); v=(w16(m,0xB73C)<<16)|w16(m,0xB73E); tot+=1; nz+= v!=0
        us=[w16(m,a) for a in range(0xB3A0,0xB559,0x2C) if w16(m,a) in USERS]
        if us:
            totu+=1; nzu+= v!=0
            for u in us: seen[u]=seen.get(u,0)+1
    print(nm,'0 でないフレーム %d/%d'%(nz,tot),'砲を持つ物がいるフレーム %d/%d'%(nzu,totu),{USERS[k]:v for k,v in seen.items()})
