# 場面 5・6 の飛ぶ敵が落とす物（ひな形 $83:BF69、処理 $82:D4AB→D4BD）の動き（検証 133）。自機は無敵。 python3 vbomb6.py [状態] [f数]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+(sys.argv[1] if len(sys.argv)>1 else 'st_s6_late.bin'),'rb').read())
H=(0xD4AB,0xD4BD); tr=None; born=None; old=set(); seen=0
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 3000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([])
    r=e.ram()[0x7e0000]
    cur={o for o in range(0x600,0x1A00,2) if rd(r,o+2)==0x8283 and rd(r,o) in H}
    if tr is None:
        for o in sorted(cur-old):
            if f>0:
                tr=o; born=f; seen+=1
                en=[b for b in range(0x600,0x1A00,2) if rd(r,b+2)==0x8283 and rd(r,b) in (0xD348,0xD381,0xD3C1,0xD3B9)]
                print('== 出た f',f,'枠 %04X'%o,'時計',rd(r,0x19C2),'敵',[('%04X'%rd(r,b),sg(rd(r,b+0x22)),sg(rd(r,b+0x26))) for b in en],'自機',sg(rd(r,0x14EC)),sg(rd(r,0x14F0)))
                break
    old=cur
    if tr is not None:
        h=rd(r,tr)
        if (f-born)%4==0 or h not in H or (h==0xD4BD and rd(r,tr+0x50)!=1):
            print(f-born,'%04X'%h,sg(rd(r,tr+0x22)),sg(rd(r,tr+0x26)),'v %.4f %.4f'%(fx(r,tr,0x18),fx(r,tr,0x1C)),'自機',sg(rd(r,0x14EC)),sg(rd(r,0x14F0)),'耐久',rd(r,tr+0x0A))
        if h==0xD4BD: e.data.memory.assign(0x7E0000+tr+0x50,'<u2',1)
        else: e.data.memory.assign(0x7E0000+tr+0x50,'<u2',0)
        if h not in H:
            tr=None
            if seen>=3: break
