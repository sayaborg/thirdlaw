# 場面 7 の時間の表 $83:A486（$84:ABE4 が $84:A26D で登録、行は 10 B：[時刻, 処理, $12, $14, $16]）が出す飛ぶ機体（$82:B880）の出る f・位置・縦の速さ（検証 135）。
#  python3 v7wave.py [状態] [f数]
import sys, struct, os; PRESS=os.environ.get('PRESS')  # PRESS=1：始めの止まった画面を START で進める
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+(sys.argv[1] if len(sys.argv)>1 else 'st_sc07_23.bin'),'rb').read()); old={}; tr={}
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 800):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step(['START'] if PRESS and f%30==0 else [])
    r=e.ram()[0x7e0000]
    tl=[(rd(r,i+0x12),rd(r,i+0x10)) for i in range(0x600,0x1A00,2) if rd(r,i)==0xA34F and rd(r,i+2)==0x8483]
    cur={o:rd(r,o) for o in range(0x1578,0x17BC,0x3A) if rd(r,o)}
    for o,h in cur.items():
        if h==0xB880 and not old.get(o): tr[o]=f; print('f',f,'表の数え',tl,'出た',sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'v %.3f %.3f'%(fx(r,o,0x18),fx(r,o,0x1C)),'自機y',rd(r,0x14F0))
    for o in list(tr):
        if cur.get(o)!=0xB880: del tr[o]
        elif f-tr[o] in (16,32): print('   +%d'%(f-tr[o]),sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'v %.3f %.3f'%(fx(r,o,0x18),fx(r,o,0x1C)))
    old=cur
