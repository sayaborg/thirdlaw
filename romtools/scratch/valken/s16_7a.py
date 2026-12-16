"""場面 16 の種類 7A：枠の中身を毎フレーム書く。python3 s16_7a.py st_sc16_play.bin FA01,FA98 75 [Y]（Y＝撃つ）
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
KEYS=sys.argv[4].split(",") if len(sys.argv)>4 and sys.argv[4] else []
H=[int(x,16) for x in sys.argv[2].split(',')]; N=int(sys.argv[3])
R=lambda: e.ram()[0x7e0000]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
for f in range(N):
    W(0x14D4,256)
    e.step(KEYS)
    r=R(); hp=rd(r,0x14D4)
    for b in range(0x600,0x1A00,2):
        if rd(r,b) in H and rd(r,b+2) in (0x8283,0x8483):
            print(f,hex(b),' '.join('%04X'%rd(r,b+i) for i in range(0,0x3A,2)),'| me',rd(r,0x14EC),rd(r,0x14F0),'hp',hp)
    if hp<256 : print(f,'dmg',256-hp)
