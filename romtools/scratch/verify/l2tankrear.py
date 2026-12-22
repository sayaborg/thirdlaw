# 検証 357：287 章の l2tankback.py と同じ置き方のまま、自機の後ろに置いた戦車が撃つかを 1500 f 見る（新しい弾の f・戦車からの横縦・速さ）。 python3 l2tankrear.py DX
# 検証 287：戦車（任務 1、$060A4190）が画面の中にいる間に、自機の後ろ側へ置き直すと、前（r11+6 ビット 0）は向き直すか（実。261.2 の【未】）
# l2_m1_enemy から進め、戦車が画面の中で自機の側を向いた所で、戦車の横の位置（物+32、自機は相対 1024 px）を自機をはさんだ反対へ移す
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_enemy.st','rb').read()); e.run(1)
while e.peek16(0x06018A58)&0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
def tanks(): return [n for n in range(4,200) if 0x060A4190<=L(OT+120*n)<0x060A4600 or 0x060A4190<=L(OT+120*n+4)<0x060A4600]
seen=set(); shots=[]; moved=None; DX=int(sys.argv[1]) if len(sys.argv)>1 else 100
for f in range(2700):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([] if moved else (['LEFT'] if (f//120)%2 else ['RIGHT']))   # 移すまでは l2facing.py と同じく 120 f ごとに左右へ歩く
    for n in tanks():
        b=OT+120*n; x=s16(e.peek16(b+32)); face=-1 if e.peek8(b+14)&1 else 1; side=-1 if x>16384 else 1
        if moved is None and abs(x-16384)<16*600 and side==face and f>1150:
            nx=16384-DX*16 if x>16384 else 16384+DX*16   # 自機をはさんで反対の側へ、自機から DX px の所（DX は引数。画面の中なら 100、外なら 400 など）
            e.poke8(b+32,(nx>>8)&255); e.poke8(b+33,nx&255); moved=(f,n)
            print('移した',f,'物',n,'横',x,'→',nx,'前',face,'処理 %08X'%L(b+4)); continue
        if moved and moved[1]==n and (f-moved[0])%10==0 and (f-moved[0])%100==0:
            print(f,'物',n,'横(自機から px)',(x-16384)/16,'前','左' if face<0 else '右','自機の側を向く' if side==face else '自機と逆を向く','処理 %08X'%L(b+4))
    if moved:
        b=OT+120*moved[1]; now=set()
        for q in range(4,240):
            o=OT+120*q
            if L(o+4) in (0x06035374,0x06035380):
                now.add(q)
                if q not in seen and abs(s16(e.peek16(o+32))-s16(e.peek16(b+32)))<16*90: shots.append((f-moved[0],(s16(e.peek16(o+32))-s16(e.peek16(b+32)))//16,(s16(e.peek16(o+34))-s16(e.peek16(b+34)))//16,s16(e.peek16(o+16))/16,s16(e.peek16(o+18))/16,'左' if e.peek8(b+14)&1 else '右',s16(e.peek16(b+32))//16-1024))
        seen=now

T=[q for q in shots if 2.5<(q[3]**2+q[4]**2)**.5<3.3]   # 戦車の弾は 3 px/f（ほかの敵の弾を除く）
print('DX',DX,'戦車の弾',len(T),'自機に背を向けて',sum((q[5]=='左')==(q[6]<0) for q in T)); print('[置いてから f, 銃の前, 戦車の自機からの横 px, 弾の横の速さ]',[(q[0],q[5],q[6],q[3]) for q in T])
