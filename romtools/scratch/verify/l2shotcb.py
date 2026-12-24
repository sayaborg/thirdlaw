# レイノス2：弾の「毎フレームの処理」（枠 r10+28）に決まった番地が入っている弾を追い、位置・齢 r11+7・地形の値の変わり目・火花の数・自機の耐久を並べる（検証 627 章）
# 使い方：python3 romtools/scratch/verify/l2shotcb.py 状態 番地(16進) [f の数]
import sys,ctypes as C,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; R10=0x06018824-36; st=sys.argv[1]; cb=int(sys.argv[2],16); N=int(sys.argv[3]) if len(sys.argv)>3 else 900
e=Sat(); e.run(2); e.load(open(SAVE+st+'.st','rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>32767 else v
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
tr={}; spark=collections.Counter(); seen=set(); hp0=e.peek16(0x060189A8)
for f in range(N):
    W16(0x060189A8,700); e.run(1); now=set(); h=e.peek16(0x060189A8)
    if h!=700: print('f',f,'自機の傷',700-h)
    for n in range(0,230):
        b=R10+120*n; H=L(b+40)
        sp=L(b+28)==cb and 0x06036000<=H<0x06037000   # 火花は弾の写しなので、枠の +28 が同じまま残る
        if sp and n not in seen: spark[f]+=1; print('f',f,'火花 物',n,'px',(e.peek16(b+68)-0x4000)/16,(e.peek16(b+70)-0x4000)/16)
        if sp: now.add(n)
        if L(b+28)==cb and H and 0x06035000<=H<0x06036000:
            r=b+44; x,y=(e.peek16(r+24)-0x4000)/16,(e.peek16(r+26)-0x4000)/16
            tr.setdefault(n,[]).append((f,x,y,e.peek8(r+7),s16(e.peek16(b+16)),e.peek8(b+7)))
    seen=now
for n,t in tr.items():
    print('弾の物',n,'長さ',len(t)); last=None
    for q in t:
        if q is t[0] or q is t[-1] or q[5]!=last or q[3] in(12,24): print('  f %d  px %.1f %.1f  齢 %d  命 %d  地形の印 %d'%q)
        last=q[5]
print('火花の数',sum(spark.values()))
