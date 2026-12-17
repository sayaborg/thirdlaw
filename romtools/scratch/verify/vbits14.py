# 場面 14 の部品 2 個（処理 $82:DAD7）とエースの弾（ひな形 $83:9281）が出る f・傷・速さ（検証 134）。3 つ目の引数 1 で部品の耐久を 300（333 未満）にする。 python3 vbits14.py 状態 f数 [1]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
LOW=int(sys.argv[3]) if len(sys.argv)>3 else 0
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read()); old={}
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); [e.data.memory.assign(0x7E0000+b+0x0A,"<u2",300) for b in (0x15B2,0x15EC) if LOW and f==0]; e.step([])
    r=e.ram()[0x7e0000]
    cur={o:rd(r,o) for o in range(0x1286,0x14CA,0x3A) if rd(r,o)}
    for o,h in cur.items():
        if not old.get(o) and h==0xA550:
            print(f,'傷',rd(r,o+0x0A),'v %.2f %.2f'%(sg(rd(r,o+0x1A))+rd(r,o+0x18)/65536,sg(rd(r,o+0x1E))+rd(r,o+0x1C)/65536),'相手 %04X'%rd(r,0x1578),'7A',rd(r,0x7A),'子', ['%04X'%rd(r,b) for b in (0x15B2,0x15EC)])
    old=cur
