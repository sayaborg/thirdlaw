"""レイノス2 任務 2 の飛ぶ敵（$060A862C、物の処理 $060A86C8）の動きの状態（r10＋36）ごとに、横・縦の 1 f の動きと自機との差を集める。
python3 l2hover.py 状態ファイル f [動く]（動くを付けると自機を 200 f ごとに左右へ）（検証 179 章）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
N={0x060A8920:'A 寄る始め',0x060A8974:'B 寄る',0x060A89E4:'C 上がる始め',0x060A8A20:'D 上がる',0x060A8A84:'E',0x060A8AA4:'F 浮く',0x060A8B30:'G',0x060A8B88:'H'}
S=collections.defaultdict(list); prev={}; tr=collections.Counter(); seen=set()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step((['RIGHT'] if (f//200)%2 else ['LEFT']) if len(sys.argv)>3 else [])
    px,py=s16(e.peek16(0x06018994+24)),s16(e.peek16(0x06018994+26))
    for n in range(1,113):
        a=OT+120*n
        if L(a+4)!=0x060A86C8: continue
        st=L(a-36+36); x,y=s16(e.peek16(a+8+24)),s16(e.peek16(a+8+26)); seen.add(n)
        if n in prev:
            pst,px0,py0=prev[n]
            if pst==st: S[st].append(((x-px0)/16,(y-py0)/16,(x-px)/16,(y-py)/16))
            else: tr[(N.get(pst,'%X'%pst),N.get(st,'%X'%st))]+=1
        prev[n]=(st,x,y)
print('物',sorted(seen))
for st,v in S.items():
    dx=[a for a,b,c,d in v]; dy=[b for a,b,c,d in v]
    print(N.get(st,'%08X'%st),len(v),'1 f の横 %.2f〜%.2f'%(min(dx),max(dx)),'縦 %.2f〜%.2f'%(min(dy),max(dy)),'自機との横 %.0f〜%.0f 縦 %.0f〜%.0f'%(min(c for a,b,c,d in v),max(c for a,b,c,d in v),min(d for a,b,c,d in v),max(d for a,b,c,d in v)))
for k,c in tr.most_common(): print(k,c)
