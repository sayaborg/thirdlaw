"""場面 17：B と A から飛ぶ弾（ひな形 $83:CC6C）の速さ・向き・出る所を毎フレーム追う。python3 s17_fly.py 800
（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc17_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
tr={}; N=int(sys.argv[1])
for f in range(N):
    W(0x14D4,256)
    if f==100: W(0x15b2+0xA,0xFFFF)
    if f==150: W(0x1660+0xA,0xFFFF); W(0x16d4+0xA,0xFFFF)
    e.step([]); r=R()
    parts={hex(b):(s16(rd(r,b+0x22)),s16(rd(r,b+0x26))) for b in (0x15b2,0x15ec,0x1626,0x1660,0x169a,0x16d4)}
    for b in range(0x1286,0x1A00,2):
        if rd(r,b+2)!=0x8283 or rd(r,b) not in (0xDFA4,0xDFCD,0xDFD0,0xDFF9,0xDFB0): continue
        key=(b,)
        vx=s16(rd(r,b+0x1A))+rd(r,b+0x18)/65536; vy=s16(rd(r,b+0x1E))+rd(r,b+0x1C)/65536
        t=tr.setdefault(b,[])
        if t and f-t[-1][0]>1: t.clear()
        if not t: print(f,'出た',hex(b),'位置',s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),'向き +2A',hex(rd(r,b+0x2A)),'部品',parts)
        t.append((f,rd(r,b),vx,vy,s16(rd(r,b+0x22))+rd(r,b+0x20)/65536,s16(rd(r,b+0x26))+rd(r,b+0x24)/65536,rd(r,b+0x12),rd(r,b+0x2A)))
        if len(t)>1 and t[-1][1]!=t[-2][1]: print('    ',hex(b),'経過',len(t),'処理',hex(t[-2][1]),'→',hex(t[-1][1]),'位置 %.2f %.2f'%(t[-1][4],t[-1][5]))
        if len(t) in (40,95,120):
            i=len(t)-1; dx=t[i][4]-t[i-5][4]; dy=t[i][5]-t[i-5][5]
            print('    ',hex(b),'経過',len(t),'5 f の平均の速さ %.3f %.3f 大きさ %.3f 角度 %.1f°（右が 0、下が +）'%(dx/5,dy/5,math.hypot(dx,dy)/5,math.degrees(math.atan2(dy,dx))),'+2A',hex(t[i][7]))
# 最後に追えた組ごとに、段ごとの平均の速さと向きを出す
