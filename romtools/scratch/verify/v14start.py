# ヴァルケン場面 14：始まりの 270 f の、自機とエースの地図の位置・時計・仮のパッドを実機で見る（検証 448 章）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); W=lambda m,a:struct.unpack_from('<h',m,a)[0]
e.load(open('assets/original/romdata/states/st_sc14_s14.bin','rb').read())
for f in range(270):
    e.data.memory.assign(0x7E14D4,'<u2',400); e.step([]); m=bytes(e.ram()[0x7E0000])
    if f>=95 and f%6==0: print(f,'時計',W(m,0x19C2),'自機 %04X'%(W(m,0x14CA)&0xffff),W(m,0x14EC)+W(m,0x19CC),W(m,0x14F0)+W(m,0x19CE),'エース %04X'%(W(m,0x1578)&0xffff),W(m,0x159A)+W(m,0x19CC),W(m,0x159E)+W(m,0x19CE),'向',W(m,0x1586),'+12',W(m,0x158A),'部品',W(m,0x15B2+0x22),W(m,0x15B2+0x26),'pad %04X'%(W(m,0x19E4)&0xffff), [hex(W(m,a)&0xffff) for a in (0x1948,0x194A,0x194C,0x1950,0x1954,0x1958)])
