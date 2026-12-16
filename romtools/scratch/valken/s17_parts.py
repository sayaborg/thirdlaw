"""場面 17：砲の間合いの表、部品 B の耐久力の戻り、下の部品・芯を壊したとき。python3 s17_parts.py B|lower|core フレーム数 間隔
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc17_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
mode=sys.argv[1]; N=int(sys.argv[2]); prev=set()
for f in range(N):
    W(0x14D4,256)
    if mode=='B' and f==10: W(0x15ec+0xA,100)
    if mode=='lower' and f==10: W(0x1660+0xA,0xFFFF); W(0x16d4+0xA,0xFFFF)
    if mode=='lower' and f==200: W(0x15ec+0xA,100)
    if mode=='core' and f==10: W(0x169a+0xA,0xFFFF)
    e.step([]); r=R()
    sh={b for b in range(0x1286,0x14CA,0x3A) if rd(r,b)==0xDF38}
    for b in sh-prev: print(f,'弾',s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),'v %.3f %.3f'%(s16(rd(r,b+0x1A))+rd(r,b+0x18)/65536, s16(rd(r,b+0x1E))+rd(r,b+0x1C)/65536),'傷',rd(r,b+0xA))
    prev=sh
    if f in (9,11,12,20,199,201,202,210,260,270,300) or f%int(sys.argv[3])==0:
        print(f,{hex(b):('%04X'%rd(r,b),s16(rd(r,b+0xA))) for b in (0x15b2,0x15ec,0x1660,0x169a,0x16d4)},'84:',rd(r,0x84),'88:',rd(r,0x88),'場面',rd(r,0x19D0),'時計',rd(r,0x19C2),'終',rd(r,0x1FE),'文',r[0x3CE])
