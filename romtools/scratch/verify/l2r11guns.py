# レイノス2 任務 1 の最後の敵 R11：部品 110（光線）・111（連射）・112（誘導弾）の段の移りかわりを測る（検証 331 章）
# 使い方：python3 romtools/scratch/verify/l2r11guns.py f の数 [自機を置く所：本体の向いている側へ px。0 なら置かない]
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as W; e=W.e; W.load('l2_boss_m1_go.st')
N=int(sys.argv[1]); D=int(sys.argv[2]) if len(sys.argv)>2 else 0
OT=0x06018824; P=OT+360
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
def w16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
last={}
for f in range(N):
    e.run(1); w16(P+0x1C,700); b=OT+108*120
    if D:
        fc=-1 if e.peek8(b+0x32)&1 else 1; w16(P+0x20,(e.peek16(b+0x20)+fc*D*16)&65535)
    for n in (110,111,112):
        o=OT+n*120; k=L(o)
        if last.get(n,(0,))[0]!=k: print('f',f,'部品',n,'段 %X'%k,'前の段の長さ',f-last.get(n,(0,f))[1],'自機−部品 横',(s16(e.peek16(P+0x20))-s16(e.peek16(o+0x20)))//16,'縦',(s16(e.peek16(P+0x22))-s16(e.peek16(o+0x22)))//16,'向き',e.peek8(o+0x32)&1,'GL 列',e.peek8(OT+108*120+0x23)); last[n]=(k,f)
