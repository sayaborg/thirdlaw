# 場面 12 の種類 6A（処理 $82:D71D）の高さの目標 ＋34 と消える所（検証 124）。自機は無敵で右へ歩く、話は A で送る。 python3 v6a.py 状態 [f数]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read()); live={}
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 3000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step((['A'] if f%20==0 else [])+(['RIGHT'] if f%200<120 else []))
    r=e.ram()[0x7e0000]
    for o in range(0x1578,0x17BC,0x3A):
        h=rd(r,o); x,y=sg(rd(r,o+0x22)),sg(rd(r,o+0x26))
        if h==0xD71D:
            if o not in live: live[o]=[f,x,y,sg(rd(r,o+0x34))]; print(f,'出た',hex(o),'x,y',x,y,'+34',sg(rd(r,o+0x34)))
            live[o][4:]=[x,y,rd(r,o+0x2A),sg(rd(r,o+0x34))]
        elif o in live:
            print(f,'消えた',hex(o),'最後の x,y,＋2A,＋34',live[o][4:],'今 %04X'%h); del live[o]
