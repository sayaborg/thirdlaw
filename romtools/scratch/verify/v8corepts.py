"""検証 587：場面 8 のシャトルの部品と芯を実機で順に倒し、得点が何回入るかを見る。 python3 v8corepts.py"""
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc08_play.bin','rb').read())
def put(a,v):
    for i in (0,1): e.data.memory.assign(0x7E0000+a+i,'|u1',v>>8*i&255)
last=None; seen=set()
for f in range(2600):
    put(0x14D4,0x100); e.step(['A'] if f%16<4 else []); r=bytes(e.ram()[0x7E0000]); W=lambda a:r[a]|r[a+1]<<8
    sc='%X%04X'%(W(0x1F2),W(0x1F4))
    if sc!=last: print(f,'得点',sc,'残り',W(0x7A)); last=sc
    L=[(s,W(s+0xC),W(s+0xA),W(s+0x30)) for s in range(0x1578,0x17F6,0x3A) if W(s)==0xBB5F]
    for q in L:
        if (q[0],q[1]) not in seen: seen.add((q[0],q[1])); print(f,'部品 枠 %X 点 %X 耐久 %d 欄30 %X'%q)
    if f%40==39 and L: put(L[0][0]+10,0xFFFF)
