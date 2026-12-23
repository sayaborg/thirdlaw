# ヴァルケン場面 6：何も撃たない時の、味方機（枠 $1578）と一騎打ちの敵（枠 $15B2）の処理と位置（検証 469 章）。使い方：python3 v6ally_idle.py
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a: struct.unpack_from('<h',m,a)[0]; H=lambda m,a: '%04X'%(W(m,a)&0xFFFF)
e.load(open('assets/original/romdata/states/st_s6_start.bin','rb').read()); last=None
for f in range(6500):
    m=bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4,'<u2',300)
    q=(H(m,0x1578),H(m,0x15B2)); 
    if (q!=last or f%200==0) and f>800: print('f',f,'時計',W(m,0x19C2),'自機',W(m,0x14EC),W(m,0x14F0),'味方',q[0],W(m,0x159A),W(m,0x159E),'耐久',W(m,0x1582),'敵',q[1],W(m,0x15D4),W(m,0x15D8),'耐久',W(m,0x15BC),'カメラ',W(m,0x19CC),W(m,0x19CE),'場面',W(m,0x19D0))

    last=q; e.step((['A'] if f%16<3 else []) if W(m,0x1B7A) else [])
