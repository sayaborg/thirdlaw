from inject import *
import numpy as np
e.load(open('st_stage2_fly.bin','rb').read())
# 仮想 x の変数を探す：3 ずつ増え、2048 で折り返さない 16 ビット値
r0=R(); 
for f in range(700):
    r=R(); w16(0x14d4,256); w16(0x14ec,100); w16(0x14f0,60 if f<400 else 112)
    e.step(['B'] if (r[0x3ce]==1 and f%8<4) else [])
r1=R(); cands=[a for a in range(0,0x2000,1) if rd16(r1,a)-rd16(r0,a)==2100 or rd16(r1,a)-rd16(r0,a)==2097 or rd16(r1,a)-rd16(r0,a)==2103]
print('cam now',rd16(r1,0x1bc),'cands',[(hex(a),rd16(r0,a),rd16(r1,a)) for a in cands])
