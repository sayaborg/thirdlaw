"""レイノス 4a：シャトルから落ちる動き。画面の送り・自機の縦の速さ・始まりの時計（試作 522）"""
import sys; sys.path[:0]=['romtools']
from leynos_stages import mem,w16
from emu import Emu
D='assets/original/romdata/states/leynos/'
e=Emu('l'); s=lambda v:v-65536 if v>32767 else v
e.load(open(D+'st_stage4_play.bin','rb').read()); L=[]; K=[]
for f in range(320):
    m=mem(e); L.append((f,s(w16(m,0xF096)),s(w16(m,0xF098)),s(w16(m,0xB030+8)),s(w16(m,0xB030+12)),w16(m,0xB030),(w16(m,0xB030+0x22)<<16|w16(m,0xB030+0x24))/65536,w16(m,0x804C),w16(m,0xF0A0),w16(m,0xF0A2),w16(m,0xF0A4)))

    e.step([])
for q in L[185:250:3]+L[250::14]: print(*q[:5],hex(q[5]),round(q[6],3),*q[7:])
