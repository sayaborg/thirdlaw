"""場面 10 の種類 60：置いて触れ、傷と押しを測る。python3 s10_60.py 120 136 RIGHT
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
from valken_put import put
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc10_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
sl=put(e,0x60,int(sys.argv[1]),int(sys.argv[2]))
for f in range(40):
    e.step(sys.argv[3].split(',') if len(sys.argv)>3 else [])
    r=R()
    print(f, s16(rd(r,0x14EC)), s16(rd(r,0x14F0)), 'w',rd(r,0x19CC),'v %.3f %.3f'%(s16(rd(r,0x14E4))+rd(r,0x14E2)/65536, s16(rd(r,0x14E8))+rd(r,0x14E6)/65536), 'hp',rd(r,0x14D4), '%04X'%rd(r,sl), end=' ; ')
