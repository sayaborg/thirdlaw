# 場面 8：砲 2 門（処理 $82:BAC4）を f 100 で枠から消し、時間の表 $83:9F64（900・1800・3000・3600 に $84:B38E→$84:E22A、表 $83:A7DA ほか）で出直すかを見る（検証 135）。
#  python3 v8turret.py [f数]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc08_play.bin','rb').read()); old={}
for f in range(int(sys.argv[1]) if len(sys.argv)>1 else 3800):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    if f==100:
        r=e.ram()[0x7e0000]
        for o in range(0x1578,0x17BC,0x3A):
            if rd(r,o) in (0xBAC4,0xBB5F) and (rd(r,o)==0xBAC4 or 'BB' in __import__('os').environ.get('KILL','')): e.data.memory.assign(0x7E0000+o,'<u2',0)
    e.step([])
    r=e.ram()[0x7e0000]
    tl=[(rd(r,i+0x12),'%04X'%rd(r,i+0x10)) for i in range(0x600,0x1A00,2) if rd(r,i)==0xA34F and rd(r,i+2)==0x8483]
    cur={o:rd(r,o) for o in range(0x1578,0x17BC,0x3A) if rd(r,o)}
    for o,h in sorted(cur.items()):
        if not old.get(o) and f>0: print('f',f,'表',tl,'新 %04X'%h,'枠 %04X'%o,rd(r,o+0x22),rd(r,o+0x26),'耐久',rd(r,o+0x0A))
    old=cur
