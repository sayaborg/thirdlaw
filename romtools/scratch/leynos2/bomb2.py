"""R4 大きな飛ぶ艇の爆弾の数え（r10+8）・組の中の番号（r10+10 のバイト）・横の速さ・型（r11+3）を見る。python3 bomb2.py l2_m4_r4.st 1500 [x]
x を付けると飛ぶ艇 108 を毎 f 自機の真上へ書きもどす（試すための手）。（レイノス2 解析 57）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
fl=[n for n in range(81,113) if L(OT+120*n+4)==0x060A0708]
print('飛ぶ艇',fl,'型 r11+3',[e.peek8(OT+120*n+8+3) for n in fl],'r10+4・+6',[(e.peek16(OT+120*n-32),e.peek16(OT+120*n-30)) for n in fl],'難しさ',e.peekL8(0x002FFC00))
prev={n:L(OT+120*n+4) for n in range(113,300)}; last={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    if len(sys.argv)>3:
        v=1024*16; e.poke8(OT+120*fl[0]+0x20,(v>>8)&255); e.poke8(OT+120*fl[0]+0x21,v&255)
    e.step([])
    for n in range(113,300):
        w=L(OT+120*n+4)
        if w in (0x060A04C0,0x060A01B4) and w!=prev[n]:
            par=min(fl,key=lambda m: abs(s16(e.peek16(OT+120*m+0x20))-s16(e.peek16(OT+120*n+0x20))))
            print(f,'爆弾 %08X'%w,'親',par,'前の爆弾から',f-last.get(par,0),'f','親の横の速さ',s16(e.peek16(OT+120*par+0x10)),'組の番号',e.peek8(OT+120*par-26)); last[par]=f
        prev[n]=w
# 2 回目：飛ぶ艇ごとの数え（r10+8）が 0 に戻ったフレーム（＝落とす番が来たフレーム）の間を数える
if len(sys.argv)>4:
    e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1); pc={n:0 for n in fl}; t0={n:None for n in fl}; out={n:[] for n in fl}
    for f in range(int(sys.argv[2])):
        e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
        for n in fl:
            c=e.peek16(OT+120*n-28)
            if c<pc[n]:
                if t0[n] is not None: out[n].append((f-t0[n],pc[n]))
                t0[n]=f
            pc[n]=c
    for n in fl: print('飛ぶ艇',n,'型',e.peek8(OT+120*n+11),'落とす番の間（f, 直前の数え）',out[n][:12])
