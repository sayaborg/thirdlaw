"""場面 17 の動く部品 A：状態の長さと傷。python3 s17_a.py 2000 free [A を壊すフレーム] [下の部品を壊すフレーム]
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc17_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
A=0x15b2; last=None; t0=0
for f in range(int(sys.argv[1])):
    W(0x14D4,256)
    if sys.argv[2]=='away': W(0x14EC,200); W(0x14F0,60)
    e.step([]); r=R()
    if len(sys.argv)>3 and f==int(sys.argv[3]): W(A+0xA,0xFFFF)
    if len(sys.argv)>4 and f==int(sys.argv[4]): W(0x1660+0xA,0xFFFF); W(0x16d4+0xA,0xFFFF)
    st=(rd(r,A+0x2C),rd(r,A+0x34))
    if rd(r,0x14D4)==240: print(f,'傷16','A',s16(rd(r,A+0x22)),s16(rd(r,A+0x26)),'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)),'st',st)
    if f%100==0 and f>100: print(f,'A','%04X'%rd(r,A),'st',st,'耐',s16(rd(r,A+0xA)),'t',rd(r,A+0x2E),'x,y',s16(rd(r,A+0x22)),s16(rd(r,A+0x26)))
    if st!=last: print(f,'状態',st,'前の長さ',f-t0,'x,y',s16(rd(r,A+0x22)),s16(rd(r,A+0x26)),'耐',s16(rd(r,A+0xA)),'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)),'hp',rd(r,0x14D4)); last=st; t0=f
