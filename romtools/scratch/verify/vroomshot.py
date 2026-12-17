# ステージ3 の丸い部屋の発射機（ひな形 $83:AEAC、耐久 2800）の撃つ物（ひな形 $83:AED0、処理 $82:C512→C527）（検証 131）。自機は無敵。
#  python3 vroomshot.py [状態] [f数]：発射機の処理の移りかわりと、撃った物の出た f・位置・速さ・向き ＋2A を並べる
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+(sys.argv[1] if len(sys.argv)>1 else 'st_s3_room.bin'),'rb').read())
old=set(); prev={}; first={}
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 2000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['A'] if f%20==0 else [])
    r=e.ram()[0x7e0000]
    la=[o for o in range(0x1578,0x17BC,0x3A) if rd(r,o) in (0xC441,0xC49D,0xC2CF) or (rd(r,o+2)==0x8283 and rd(r,o+0x0A)>2000 and rd(r,o+0x0A)<=2800)]
    for o in la:
        if prev.get(o)!=rd(r,o): print(f,'発射機',hex(o),'処理 %04X'%rd(r,o),'＋2A',rd(r,o+0x2A),'耐久',rd(r,o+0x0A)); prev[o]=rd(r,o)
    cur={o for o in range(0x1286,0x14CA,0x3A) if rd(r,o) in (0xC512,0xC527)}
    for o in sorted(cur-old):
        par=min(la,key=lambda p:abs(sg(rd(r,p+0x22))-sg(rd(r,o+0x22)))+abs(sg(rd(r,p+0x26))-sg(rd(r,o+0x26)))) if la else None
        print(f,'撃った',hex(o),'位置',sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'速さ %.3f %.3f'%(fx(r,o,0x18),fx(r,o,0x1C)),'耐久',rd(r,o+0x0A),'発射機',hex(par) if par else None,par and (sg(rd(r,par+0x22)),sg(rd(r,par+0x26)),rd(r,par+0x2A)),'自機',sg(rd(r,0x14EC)),sg(rd(r,0x14F0)))
        first[o]=(f,sg(rd(r,o+0x22)),sg(rd(r,o+0x26)))
    for o in sorted(old-cur):
        if o in first: print(f,'消えた',hex(o),'生まれ',first[o][0],'f 数',f-first[o][0])
    for o in cur:
        if o in first and f-first[o][0] in (15,16,17): print('   ',f-first[o][0],'f 目',sg(rd(r,o+0x22)),sg(rd(r,o+0x26)))
    old=cur
