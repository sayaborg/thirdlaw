# ステージ2 のボスの所の物 AF07（ひな形 $83:9C5B、枠 $1782）の出かたと飛びかた（検証 120）。
# 自機は無敵、話は A で送る。引数：left なら自機を毎 f 画面の左（x=16）に置き、本体との差を 0x170 以上にする。
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open(D+'st_s2_bossarea.bin','rb').read())
left='left' in sys.argv; N=int(([a for a in sys.argv[1:] if a.isdigit()] or ['3000'])[0])
prev=None; hp0=None
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    if left: e.data.memory.assign(0x7E14EC,'<u2',16)
    e.step(['A'] if f%20==0 else [])
    r=e.ram()[0x7e0000]; o=0x1782
    h=rd(r,o); x=sg(rd(r,o+0x22)); y=sg(rd(r,o+0x26)); vx=sg(rd(r,o+0x1A))+rd(r,o+0x18)/65536; vy=sg(rd(r,o+0x1E))+rd(r,o+0x1C)/65536
    st=(h,rd(r,0x177A))
    if st!=prev or (h not in (0xAF07,0xAF15) and f%4==0):
        print(f, 'h=%04X'%h, 'x,y=',x,y,'v=%.3f,%.3f'%(vx,vy),'hp',sg(rd(r,o+0x0A)),'c',rd(r,o+0x12),'body x',sg(rd(r,0x176A)),'+32=%04X'%rd(r,0x177A),'me',sg(rd(r,0x14EC)),rd(r,0x14F0),'HP',r[0x14D4])
        prev=st
