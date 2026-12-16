# 実機で届かなかったレイノスの行：道と運ぶ係（準備）は前の解析の leynos_verify・leynos_watch のものを使い、測るのは自前の Rec。
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools'); sys.path.insert(0,'/home/claude/vt')
from leynos_verify import *
from lrec import Rec
def go(name, state, frames, bot, hook=None, hs=()):
    R=Rec(); h=chain(hook,R) if hook else R
    watch(state, frames, bot, hook=h)
    print('==',name,state,frames); R.show(hs,print); sys.stdout.flush(); return R
which=sys.argv[1:]
N8=lambda: nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14))
J={
 'L9': lambda: go('L9','st_stage2_play.bin',8000,bot_right(shoot=False),hs=[0x4F08]),
 'L16': lambda: go('L16','st_stage5_play.bin',9500,nav('5', [(160, 680), (808, 672)], margin=(8, 14)),hs=[0x4FCE]),
 'L21': lambda: go('L21','st_scene4c.bin',6000,bot_still,hook=bring(0x6148,240,120),hs=[0x6148,0x6846]),
 'L39': lambda: go('L39_54','st_auto8_EB2A.bin',8000,bot_right(shoot=False,cy=104),hs=[0x51AC,0x69C6,0x2E3A,0x6ED4]),
 'L8c': lambda: go('L40_41_42_57','st_scene8c.bin',20000,N8(),hs=[0x5240,0x3D7E,0x3DE6,0x7DC8]),
 'L55': lambda: go('L55','st_scene6c.bin',15000,nav('6c', [(53, 384), (1400, 480), (1760, 470)]),hs=[0x2C64,0x2DFE,0x6ED4]),
 'L56': lambda: go('L56','st_scene6b.bin',12000,bot_right(shoot=True),hs=[0x3F76]),
}
for k in which: J[k]()
