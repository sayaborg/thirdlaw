"""場面 17：2 段目の部品 A の弾（E004）と部品 B の飛ぶ弾（DFF9）。python3 s17_shots.py 1100
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc17_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
prev=set()
for f in range(int(sys.argv[1])):
    W(0x14D4,256)
    if f==100: W(0x15b2+0xA,0xFFFF)
    if f==150: W(0x1660+0xA,0xFFFF); W(0x16d4+0xA,0xFFFF)
    e.step([]); r=R()
    cur={b for b in range(0x1286,0x1A00,2) if rd(r,b) in (0xE004,0xDFD0,0xDFF9) and rd(r,b+2)==0x8283}
    for b in cur-prev: print(f,'出た','%04X'%rd(r,b),hex(b),s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),'v %.3f %.3f'%(s16(rd(r,b+0x1A))+rd(r,b+0x18)/65536, s16(rd(r,b+0x1E))+rd(r,b+0x1C)/65536),'+0A',rd(r,b+0xA))
    prev=cur
    if rd(r,0x14D4)<256: print(f,'傷',256-rd(r,0x14D4),'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)),sorted((abs(s16(rd(r,b+0x22))-60)+abs(s16(rd(r,b+0x26))-159),'%04X'%rd(r,b),hex(b)) for b in range(0x600,0x1A00,2) if rd(r,b+2) in (0x8283,0x8483) and rd(r,b)>=0x8000 and b!=0x14CA)[:3])
