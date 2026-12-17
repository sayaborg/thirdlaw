# 検証 253：R9（＝試合 3 人目と同じ組み立て）の段ごとの横の向き（実）。計画スレッドの依頼。
#  浮く 6958 の横の加速の向き、歩く 65FC の向き、上がる 6838 の横の速さ、近くの打撃 6274 に入る間と銃の数え r11+2（物+10）。
#  python3 r9dir.py f数 [LEFT]   LEFT：自機は左へ歩き続ける（離れる）。自機・R9 の位置は自機を 1024 px に置いた相対の物差し
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m2_base.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
left='LEFT' in sys.argv[2:]; who=None; prev=None; t0=0; ent=[]
conv=None; face=collections.Counter(); acc=collections.Counter(); walk=collections.Counter(); up=collections.Counter(); upchg=0; hov=collections.Counter()
for f in range(int(sys.argv[1])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step((['A'] if f%20<3 else [])+(['LEFT'] if left else []))
    if who is None:
        for n in range(81,113):
            if 0x060A5D58<=L(OT+120*n)<=0x060A6A00: who=n; break
        continue
    if conv is None and e.peek8(0x06018A58)==4: conv=f
    ph='会話4の後' if conv is not None else '会話4の前'
    if L(OT+120*who+4)!=0x060A5E24: print('R9 が消えた f',f); break
    b=OT+120*who; st=L(b)&0xFFFF; vx=s16(e.peek16(b+16)); x=s16(e.peek16(b+32)); side=1 if 1024*16>x else -1
    fb=e.peek8(b+14)&1; fs=-1 if fb else 1
    face[(ph,'自機の方を向く' if fs==side else '自機と逆を向く')]+=1
    if prev:
        pst,pvx,pside,pjdir=prev
        if st==0x6958 and pst==0x6958 and vx!=pvx:
            d=1 if vx>pvx else -1
            acc[(ph,'自機の側' if d==pside else '逆の側', '向いた側' if d==fs else '向きの逆')]+=1
            hov[vx-pvx]+=1
        if st==0x65FC and vx: walk[(ph,'歩く','自機の側' if (vx>0)==(side>0) else '逆の側','向いた側' if (vx>0)==(fs>0) else '向きの逆')]+=1
        if st==0x6710 and vx: walk[(ph,'遅い歩き','自機の側' if (vx>0)==(side>0) else '逆の側','向いた側' if (vx>0)==(fs>0) else '向きの逆')]+=1
        if st==0x6838: up[vx/16]+=1; upchg+= (pst==0x6838 and vx!=pvx)
        if st==0x6274 and pst!=0x6274: ent.append((f,e.peek8(b+10)))
        jdir=pjdir
        if st==0x6838 and pst!=0x6838: jdir=1 if vx>0 else -1 if vx<0 else 0
    else: jdir=0
    prev=(st,vx,side,jdir)
print('向き r11+6 ビット0（1＝左【推定】）',dict(face)); print('会話 4',conv); print('物',who,'自機','左へ歩く' if left else '止まる')
print('浮く 6958 の横の速さの変わり（f 数）',dict(acc),' 1 f の変わり（1/16 px/f）',dict(hov))
print('歩く 65FC・遅い歩き 6710 の向き（f 数）',dict(walk))
print('上がる 6838 の横の速さ（px/f：f 数）',dict(sorted(up.items())),' 上がる間に変わった f',upchg)
print('近くの打撃 6274 に入った f と r11+2',ent,' 間',[b[0]-a[0] for a,b in zip(ent,ent[1:])])
