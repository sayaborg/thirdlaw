# 検証 282：ステージ2 のボスが出た時の 8 個の岩の ＋16（撃つ係 $B256 か 0）と ＋06（色）を、出す処理 $84:A503 が走った直後に読む（実）。
# 出す処理は乱数 $19E2 ← ASL($19E2)＋$19E0（＋桁上がり）を岩ごとに進め、ビット 7 が立てば ＋06＝$2B04・＋16＝$B256（プ）。その式で予想も並べる。
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
D='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read())
keys=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else []
S=[0x1578+0x3A*k for k in range(8)]
prev=None
for f in range(int(sys.argv[3]) if len(sys.argv)>3 else 6000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)   # 自機の耐久を保つ（前と同じ書きかえ）
    r0=e.ram()[0x7e0000]; a0,b0=rd(r0,0x19E0),rd(r0,0x19E2)
    e.step(keys); r=e.ram()[0x7e0000]
    h=[rd(r,b) for b in S]
    if prev is not None and h!=prev and h[0] in (0xB17D,0xB1B4) and prev[0] not in (0xB17D,0xB1B4):
        # 予想：始めの $19E2 から、出す処理と同じ式で 8 回進める（間に別の物が乱数を進めていなければ合う）
        x=b0; pred=[]
        for k in range(8):
            c=x>>15; x=((x<<1)&0xFFFF); x=x+a0+c; x&=0xFFFF; pred.append(1 if x&0x80 else 0)
        print('f',f,'$19E0=%04X $19E2(前)=%04X'%(a0,b0))
        print(' 実 ＋16:', ['%04X'%rd(r,b+0x16) for b in S])
        print(' 実 ＋06:', ['%04X'%rd(r,b+0x06) for b in S])
        print(' 予想（撃つ＝1）:', pred)
        break
    prev=h
else: print('出なかった')
