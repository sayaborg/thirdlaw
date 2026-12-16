"""場面 17 の動く部品 A の 2 段目：前へ出る動き（状態 3）を毎フレーム。python3 s17_a2.py 1400 [自機の横] [自機の縦]
自機の位置を固定して、A の目標（＋36・＋38）と位置・速さを見る。（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc17_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
A=0x15b2; last=None; t0=0; px=int(sys.argv[2]) if len(sys.argv)>2 else None; py=int(sys.argv[3]) if len(sys.argv)>3 else None
for f in range(int(sys.argv[1])):
    W(0x14D4,256)
    if px is not None: W(0x14EC,px); W(0x14F0,py)
    e.step([]); r=R()
    if f==20: W(A+0xA,0xFFFF)
    if f==60: W(0x1660+0xA,0xFFFF); W(0x16d4+0xA,0xFFFF)
    st=rd(r,A+0x2C)
    x=s16(rd(r,A+0x22))+rd(r,A+0x20)/65536; y=s16(rd(r,A+0x26))+rd(r,A+0x24)/65536
    if st!=last: print(f,'状態',st,'前の長さ',f-t0,'x,y %.1f %.1f'%(x,y),'目標',s16(rd(r,A+0x36)),s16(rd(r,A+0x38)),'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)),'画面縦',s16(rd(r,0x7C))); last=st; t0=f
    if st==3 and (f-t0)%8==0: print('   ',f-t0,'x,y %.2f %.2f'%(x,y),'v %.3f %.3f'%(s16(rd(r,A+0x1A))+rd(r,A+0x18)/65536,s16(rd(r,A+0x1E))+rd(r,A+0x1C)/65536),'目標',s16(rd(r,A+0x36)),s16(rd(r,A+0x38)),'t',s16(rd(r,A+0x2E)))
