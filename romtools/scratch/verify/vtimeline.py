# 時間の表（処理 $84:A34F、印 $8483。$84:A26D が登録。行は 10 B：[時刻, 処理, $12, $14, $16]、時刻 0 で終わり）の数えと、敵の枠 $1578〜$17BC に新しく出た物を並べる（検証 135）。
#  自機は無敵で動かない。 PRESS=1 で 30 f ごとに START。 python3 vtimeline.py 状態 f数
import sys, struct, os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read()); old={}
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step(['START'] if os.environ.get('PRESS') and f%30==0 else [])
    r=e.ram()[0x7e0000]
    tl=[(rd(r,i+0x12),'%04X'%rd(r,i+0x10)) for i in range(0x600,0x1A00,2) if rd(r,i)==0xA34F and rd(r,i+2)==0x8483]
    cur={o:rd(r,o) for o in range(0x1578,0x17BC,0x3A) if rd(r,o)}
    for o,h in sorted(cur.items()):
        if not old.get(o): print('f',f,'表',tl,'新 %04X'%h,'枠 %04X'%o,sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'v %.3f %.3f'%(fx(r,o,0x18),fx(r,o,0x1C)),'耐久',rd(r,o+0x0A))
    old=cur
