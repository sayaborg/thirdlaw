# 場面 7 の中ボス 0x30 が投げる山なりの物（ひな形 $83:A6B2、処理 $82:B5A4→B5B4、敵の弾の枠）の動き（検証 130）。自機は無敵。 python3 vlob30.py [状態] [f数]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+(sys.argv[1] if len(sys.argv)>1 else 'st_sc07_boss.bin'),'rb').read())
tr=None; born=None; old=set()
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 1500):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['A'] if f%20==0 else [])
    r=e.ram()[0x7e0000]
    cur={o for o in range(0x1286,0x14CA,0x3A) if rd(r,o) in (0xB5A4,0xB5B4)}
    if tr is None:
        for o in sorted(cur-old):
            if f>0: tr=o; born=f; break
    old=cur
    if tr is not None:
        h=rd(r,tr)
        if (f-born)%4==0 or h not in (0xB5A4,0xB5B4): print(f-born,'%04X'%h,sg(rd(r,tr+0x22)),sg(rd(r,tr+0x26)),'v %.4f %.4f'%(fx(r,tr,0x18),fx(r,tr,0x1C)),'c',rd(r,tr+0x12))
        if h not in (0xB5A4,0xB5B4): break
