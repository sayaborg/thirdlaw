# レイノス2 任務 1 の最後の敵 R11：出た時の任務の時計 $002FFC4C で強さの段（物 108 の r10＋3）が決まることを測る（検証 331 章）
# 使い方：python3 romtools/scratch/verify/l2r11tier.py   （出る前の状態で会話 8 を書いて始めの処理を走らせる。時計は状態のまま）
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as W; e=W.e
OT=0x06018824; r=lambda n,k:e.peek16(OT+n*120-36+k)
for s in ('l2_boss_m1','l2_run_m1_10500','l2_run_m1_12000'):
    W.load(s+'.st'); e.run(1); c=e.peekL16(0x002FFC4C); e.poke8(0x06018A58,8)
    for f in range(30):
        e.run(1)
        if e.peek16(OT+112*120+4)==0x060A: break
    print(s,'出た時の時計',c,'段',e.peek8(OT+108*120-36+3),'109 の待ち',r(109,18),'112 の待ち',r(112,18),r(112,20),'誘導弾の数',e.peek8(OT+112*120-36)+1,'曲がる間',e.peek8(OT+112*120-36+6),'得点の欄 110・112',r(110,18),r(112,4),'110 r10+0',e.peek8(OT+110*120-36),'f',f)
