# 敵の弾の枠 $1286〜$14CA に処理の番地の物が出るたびに、時計・速さ・場面 5・6 の敵の状態と縦を出す（検証 133）。 python3 vspawns.py 状態 処理,… f数
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
H={int(x,16) for x in sys.argv[2].split(',')}; old=set()
for f in range(int(sys.argv[3])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([])
    r=e.ram()[0x7e0000]
    cur={(o,rd(r,o)) for o in range(0x1286,0x14CA,0x3A) if rd(r,o) in H}
    for o,h in sorted(cur-old):
        if (o,h) in {(a,b) for a,b in old}: continue
        en=[(rd(r,b),sg(rd(r,b+0x26))) for b in range(0x1578,0x17BC,0x3A) if rd(r,b) in (0xD348,0xD381,0xD3C1,0xD3B9,0x9EE1)]
        print(f,'時計',rd(r,0x19C2),'%04X'%h,'v %.3f %.3f'%(sg(rd(r,o+0x1A))+rd(r,o+0x18)/65536,sg(rd(r,o+0x1E))+rd(r,o+0x1C)/65536),'敵',['%04X y%d'%x for x in en])
    old={(o,h) for o,h in cur}
