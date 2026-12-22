# レイノス2 任務 3：試合の相手（物 112）が難しさの表から取った値と、銃の係（r10＋28）の段の長さ・弾の出た f を測る（検証 332 章）
# 使い方：python3 romtools/scratch/verify/l2duelgl.py 状態 [f の数]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1]+'.st','rb').read()); e.run(1); N=int(sys.argv[2]) if len(sys.argv)>2 else 1500
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
for _ in range(20):
    if not e.peek16(0x06018A58)&0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
b=OT+112*120-36; print(sys.argv[1],'処理 %X'%L(b+40),'GL',e.peekL8(0x002FFC00),'r10+0',e.peek8(b),'+1',e.peek8(b+1),'+3',e.peek8(b+3),'+4',e.peek16(b+4),'+6',e.peek16(b+6),'+10',e.peek8(b+10),'+22',e.peek16(b+22),'+24',e.peek16(b+24))
last=None; t=0; seq=[]; sh=[]; pv=0
for f in range(N):
    e.poke8(OT+360+0x1C,2); e.poke8(OT+360+0x1D,188); e.poke8(OT+112*120+0x1C,0x1F); e.step(['LEFT'] if (f//90)%2 else ['RIGHT'])
    k=L(b+28)
    if k!=last: seq.append((f,'%X'%(k&0xFFFF),f-t)); last=k; t=f
    v=e.peek8(OT+112*120+10-0) if 0 else e.peek8(b+36+10)   # r11＋2 ＝ 物＋8＋2
    if v>pv: sh.append((f,v))
    pv=v
print('銃の段',seq[:16]); print('撃った f（r11＋2 が入った）',sh[:20])
