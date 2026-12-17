# 処理の番地の物が出た f に、敵の枠 $1578〜$17BC の物（処理・組 ＋2A・位置）を並べる（検証 133：弾の持ち主を探す）。 python3 vwho.py 状態 処理,… f数
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
H={int(x,16) for x in sys.argv[2].split(',')}; old=set(); k=0
for f in range(int(sys.argv[3])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([])
    r=e.ram()[0x7e0000]
    cur={o for o in range(0x600,0x1A00,2) if rd(r,o+2)==0x8283 and rd(r,o) in H}
    for o in sorted(cur-old):
        print('f',f,'弾 %04X'%o,sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'| 敵',[('%04X'%b,'%04X'%rd(r,b),'組%04X'%rd(r,b+0x2A),sg(rd(r,b+0x22)),sg(rd(r,b+0x26))) for b in range(0x1578,0x17BC,0x3A) if rd(r,b)]); k+=1
    old=cur
    if k>=4: break
