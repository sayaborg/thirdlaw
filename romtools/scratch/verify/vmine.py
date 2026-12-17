# ヴァルケン種類 $46 の機雷（処理 $82:C005・$C042）の待ち ＋38 を、生まれたときに記録する（検証 89）
import sys, os, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); out=[]
for st in sorted(x for x in os.listdir(D) if x.startswith('st_s3')):
    e.load(open(D+st,'rb').read()); live={}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step([]); r=e.ram()[0x7e0000]; now={}
        for b in range(0x0600,0x1A00,2):
            if rd(r,b) in (0xC005,0xC042) and rd(r,b+2) in (0x8283,0x8483): now[b]=(rd(r,b+0x38),rd(r,b+0x12),rd(r,b))
        for b,v in now.items():
            if b not in live: out.append((st,f,hex(b),'w38',v[0],'t12',v[1],hex(v[2])))
        live=now
for o in out: print(*o)
from collections import Counter; print(Counter(o[4] for o in out if o[1]>0))
