# 検証 292：任務 3 の試合の相手が遠くで消えたら、試合は次へ進むか（試作 l2scene 284 行の【未】）
#  l2_d1go（試合 1 人目が始まった所）から、相手（物＋4 が 060A013C 系か 060A457C 系）を探し、放す印 物＋50 を 1 にして、位置を中心から 1200 px 右へ置く。
#  消えた f、罰点 $002FFC48、勝ちの印 $002FFC35、会話 $06018A58、次の相手が出るかを 3000 f 見る
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1] if len(sys.argv)>1 else 'l2_d1go.st'
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
foes=[n for n in range(4,200) if (L(OT+120*n)>>12)==0x060A0 or (L(OT+120*n+4)>>12)==0x060A0 or (L(OT+120*n+4)>>12)==0x060A4]
print('始め：物と処理',[(n,'%08X/%08X'%(L(OT+120*n),L(OT+120*n+4)),e.peek16(OT+120*n+28)) for n in foes])
mode=sys.argv[2] if len(sys.argv)>2 else 'flee'
last=None
for f in range(3000):
    if f==30 and mode=='kill':   # 比べ：耐久を 0 にして倒す
        for n in foes: W16(OT+120*n+28,0); print('耐久を 0 に 物',n)
    if f==30 and mode=='flee':
        for n in foes:
            b=OT+120*n
            if e.peek16(b+28)>0: e.poke8(b+50,e.peek8(b+50)|1); W16(b+32,(e.peek16(b+32)+1200*16)&0xFFFF); print('放して遠くへ 物',n)
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['A'] if f%20<2 else ['B'] if 10<=f%20<12 else [])   # 会話は A と B を交互に押して送る（leynos2_m2_base.py と同じ）
    alive=[(n,'%08X'%L(OT+120*n+4)) for n in range(4,200) if (L(OT+120*n+4)>>16)==0x060A and L(OT+120*n+4)!=0]
    row=(tuple(alive),'%04X'%e.peek16(0x06018A58),e.peekL16(0x002FFC48),e.peekL8(0x002FFC35),e.peekL8(0x002FFC02))
    if row!=last: print(f,'敵',row[0][:6],'会話',row[1],'罰点',row[2],'FC35',row[3],'FC02',row[4])
    last=row
