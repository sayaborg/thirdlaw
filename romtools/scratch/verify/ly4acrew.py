# レイノス 4a：先に降りる味方（枠 $B05C）と自機の、地図の横・画面の縦・縦の速さ・横の速さ（検証 497 章）
import sys; sys.path[:0]=['romtools']
from leynos_stages import mem,w16
from emu import Emu
D='assets/original/romdata/states/leynos/'; e=Emu('l'); e.load(open(D+'st_stage4_play.bin','rb').read()); s=lambda v:v-65536 if v>32767 else v
L=[]  # f, 味方の横, 縦, 処理, 縦の速さ, 横の速さ, 自機の横, 縦, 処理
for f in range(300):
    e.step([]); m=mem(e); L.append((f,s(w16(m,0xB05C+12))+s(w16(m,0xF096)),s(w16(m,0xB05C+8)),hex(w16(m,0xB05C))[2:],(w16(m,0xB05C+0x22)<<16|w16(m,0xB05C+0x24))/65536,(w16(m,0xB05C+0x1E)<<16|w16(m,0xB05C+0x20))/65536,s(w16(m,0xB03C))+s(w16(m,0xF096)),s(w16(m,0xB038)),hex(w16(m,0xB030))))
for q in L[36:60:2]+L[60:136:8]+L[136:300:12]: print(*q)
