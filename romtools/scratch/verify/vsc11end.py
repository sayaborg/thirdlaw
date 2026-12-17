# 場面 11 の落とす物（$82:CFE9／D00B）の生まれと消えの記録（検証 121）。python3 vsc11end.py 状態 f数 [押すキー…]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read())
last={}; N=int(sys.argv[2]); keys=sys.argv[3:] 
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step((['A'] if f%20==0 else [])+[k for k in keys if (f//30)%2==0])
    r=e.ram()[0x7e0000]
    boss=[o for o in range(0x1578,0x17BC,0x3A) if rd(r,o) in (0xCE2B,0xCE58,0xCF01,0xCF50,0xCF7F,0xD045)]
    for o in range(0x1286,0x14CA,0x3A):
        h=rd(r,o)
        if h in (0xCFE9,0xD00B):
            if o not in last: last[o]=[f,sg(rd(r,o+0x22)),sg(rd(r,o+0x26))]
            last[o][3:]=[sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),rd(r,0x19CE)]
        elif o in last:
            print('born',last[o][:3],'gone',f,'last',last[o][3:],'now %04X'%h,'boss',['%04X %d,%d'%(rd(r,b),sg(rd(r,b+0x22)),sg(rd(r,b+0x26))) for b in boss],'me',sg(rd(r,0x14EC)),rd(r,0x14F0)); del last[o]
