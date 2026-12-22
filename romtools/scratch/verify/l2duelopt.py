# レイノス2 任務 3：試合の相手が連れている浮く砲（処理 $060342B8〜$06034800）を探し、出し入れの印 $0602F9D1・段・弾を数える（検証 333 章）
# 環境変数 GL＝相手の出し入れの長さ r10+4 を、その難しさの表の値（120・180・240・300・480）に書きかえる
# 使い方：python3 romtools/scratch/verify/l2duelopt.py 状態 [f の数]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1]+'.st','rb').read()); e.run(1); N=int(sys.argv[2]) if len(sys.argv)>2 else 1500
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
for _ in range(20):
    if not e.peek16(0x06018A58)&0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
opt=lambda h:0x060342B8<=h<0x06034800
o=OT+112*120; b=o-36; gl=int(__import__('os').environ.get('GL','0'))
if gl: W16(b+4,[120,180,240,300,480][gl-1])
print(sys.argv[1],'相手の処理 %X'%L(o+4),'r10+4',e.peek16(b+4),'r10+24',e.peek16(b+24)); lf=None; seq=collections.defaultdict(list); near=collections.Counter(); sh=[]; pv=set(); fl=[]; hp=[]
for f in range(N):
    W16(OT+360+0x1C,700); W16(o+0x1C,8000); e.step(['LEFT'] if (f//90)%2 else ['RIGHT'])
    k=e.peek8(0x0602F9D1)
    if k!=lf: fl.append((f,k)); lf=k
    now=set()
    for n in range(4,200):
        q=OT+120*n; h=L(q+4)
        if opt(h):
            c='%X'%h
            if not seq[n] or seq[n][-1][1]!=c: seq[n].append((f,c,(s16(e.peek16(q+0x20))-s16(e.peek16(o+0x20)))//16,(s16(e.peek16(q+0x22))-s16(e.peek16(o+0x22)))//16,e.peek8(q-36)))
        if 0x06035200<=h<0x06035400:
            now.add(n)
            if n not in pv: sh.append((f,n,(s16(e.peek16(q+0x20))-s16(e.peek16(o+0x20)))//16,(s16(e.peek16(q+0x22))-s16(e.peek16(o+0x22)))//16))
    pv=now
print('印の変わり',fl[:12])
for n,v in seq.items(): print('浮く砲 物',n,'(f, 処理, 相手からの横・縦 px, r10+0)',v[:14])
print('新しい弾 (f, 枠, 相手からの横・縦 px)',sh[:16],len(sh))
