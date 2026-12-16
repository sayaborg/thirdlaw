"""場面 9：出口の見張り（$82:CB5A）が始まる時と、4 機を倒す時が同じか。python3 s09_watch.py st_sc09_idle.bin 3000
敵の機体（$1578〜$17BC の枠）を 1 機ずつ 300 フレームおきに耐久力 −1 にし、$19A0 と見張りの係（処理 CB33 → CB5A）の替わる時を記す。（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
last=None; kills=0
for f in range(int(sys.argv[2])):
    W(0x14D4,256); r=R()
    en=[b for b in range(0x1578,0x17BC,0x3A) if rd(r,b) and s16(rd(r,b+0xA))>0 and rd(r,b+2)==0x8283]
    if f%300==150 and en:
        b=en[0]; print(f,'倒す',hex(b),'処理 %04X'%rd(r,b),'耐',s16(rd(r,b+0xA))); W(b+0xA,0xFFFF); kills+=1
    e.step(["RIGHT"]); r=R()
    watch=[('%04X'%rd(r,b)) for b in range(0x1286,0x1A00,2) if rd(r,b) in (0xCB33,0xCB5A) and rd(r,b+2)==0x8283]
    st=(rd(r,0x19A0),tuple(watch),rd(r,0x020A),rd(r,0x19AC))
    if st!=last: print(f,'$19A0',hex(st[0]),'係',st[1],'$020A',st[2],'$19AC:$19AA',hex(st[3]),hex(rd(r,0x19AA)),'カメラ',rd(r,0x19CC),'倒した数',kills,'敵',[('%04X'%rd(r,b),s16(rd(r,b+0xA))) for b in range(0x1578,0x17BC,0x3A) if rd(r,b)]); last=st
