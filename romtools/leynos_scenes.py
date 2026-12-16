from stages import *
import stages, leynos_bg_all as B
from PIL import Image
e=stages.Emu('l'); stages.E_=e
def poke32(a,v): poke16(e,a,v>>16); poke16(e,a+2,v&0xffff)
out='/home/claude/thirdlaw/assets/original/bg/'; ims=[]
#       名前, もとの状態, 準備の番地, 1 フレーム後に入れる主処理（None はそのまま）
for name,base,setup,main in [('4b','st_stage4_play.bin',0xEE5C,0xEAB2),('4c','st_stage4_play.bin',0xEE98,None),('6b','st_stage6_play.bin',0xF094,0xEAEA),('6c','st_stage6_play.bin',0xF0CA,None),
                             ('7b','st_stage7_play.bin',0xF1DC,0xEB0E),('8c','st_stage8.bin',0xF2E6,None)]:
    try:
        e.load(open(base,'rb').read()); e.run(2); poke32(0x8000,setup); e.run(1)
        if main: poke32(0x8000,main)
        for k in range(500): e.step(['C'] if k%30<3 else [])
        m=mem(e); print(name,'仕事 %X'%(w16(m,0x8000)<<16|w16(m,0x8002)),'画面',w16(m,0xF096),w16(m,0xF098),'自機',w16(m,0xB03C),w16(m,0xB038),'くじ %X'%w16(m,0xF0BA))
        st=e.save(); open('st_scene%s.bin'%name,'wb').write(st); ims.append(e.img())
        B.draw(name,st,e,out+'leynos_s%s_fg.png'%name)
    except Exception as ex: print(name,'ERR',repr(ex)[:200])
sheet(ims,3,'/tmp/view/scenes.png',1)
