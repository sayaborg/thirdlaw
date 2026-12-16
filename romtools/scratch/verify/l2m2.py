import sys; sys.path.insert(0,'/home/claude/vt'); from l2row import *
import collections
ME={}
def segs(t):
    out=[];prev=None
    for f,mv,x,y,hp,_ in t:
        if f in ME: x+=ME[f][0]; y+=ME[f][1]
        if prev and prev[0]==f-1: out.append((f,mv,round(x-prev[2],4),round(y-prev[3],4),hp))
        prev=(f,mv,x,y)
    return out
which=sys.argv[1]
if which=='R7':   # 転がる落石：自機は止めたまま
    R=Run(sys.argv[2]).go(3000,keys=lambda f:['RIGHT'] if f%200<60 else [],want={0x060A9584,0x060A9838,0x060A96E0,0x060A9760})
    for f,fr in enumerate(R.frames): ME[f]=(fr['me'][1],fr['me'][2])
    hp=collections.Counter(); dx=collections.Counter(); acc=collections.Counter(); bounce=0; birth=collections.Counter()
    for n,t in R.tr.items():
        birth[('%08X'%t[0][1],t[0][4])]+=1
        s=segs(t)
        for a,b in zip(s,s[1:]):
            if a[1]==b[1]==0x060A9838:
                dx[round(a[2],2)]+=1; d=round(b[3]-a[3],4)
                acc[d]+=1
                if a[3]>0 and b[3]<0: bounce+=1
    print('R7 生まれ(動き,耐久)',birth.most_common(6)); print('  横の差（多い順）',dx.most_common(8)); print('  縦の差の変わり（加速）',acc.most_common(6),'跳ねた回数',bounce)
if which=='R8':   # 敵を出す物（基地の中）：飛ぶ艇 $060A05D4 が同時にいくつか、出る間、$0602F9CF の増え
    cnt=[];   F9=[]
    R=Run('l2_m2_base.st'); R.go(4000,keys=lambda f:[],hook=lambda R,f: F9.append(R.e.peek8(0x0602F9CF)),want={0x060A05D4,0x060A0708,0x060A8F20,0x060A8F84})
    for fr in R.frames: cnt.append(sum(1 for k,c in fr.items() if k!='me' and c[0] in (0x060A05D4,0x060A0708)))
    births=[t[0][0] for n,t in R.tr.items() if t[0][1] in (0x060A05D4,0x060A0708)]
    sp=[(n,'%08X'%t[0][1],t[0][2],t[0][3]) for n,t in R.tr.items() if t[0][1] in (0x060A8F20,0x060A8F84)]
    print('R8 同時の数（最大・多い順）',max(cnt),collections.Counter(cnt).most_common(4),'出た f',sorted(births)[:10],'$0602F9CF の変化',sorted(set(F9))[:10],'出す物',sp[:3])
if which=='R26':
    R=Run('l2_m2_base.st').go(1500,want={0x060A9F88} | set(range(0x060AA000,0x060AB000)))
    hp=collections.Counter(); dx=collections.Counter(); up=[]
    for n,t in R.tr.items():
        if not (9<=n<=11): continue
        for f,mv,x,y,h,_ in t: hp[h]+=1
        s=segs(t)
        for a,b in zip(s,s[1:]):
            dx[round(abs(a[2]),3)]+=1
            if a[3]==0 and b[3]<0: up.append((b[3], [round(c[3],3) for c in s[s.index(b):s.index(b)+6]]))
    print('R26 耐久',hp.most_common(3)); print('  横の差',dx.most_common(6)); print('  跳ぶ始め（縦の差、そのあと 5 f）',up[:5])
if which=='R24':   # 倒した量：自機を撃たせて、$002FFC01 が増えた f に消えた物
    K=[]
    def hk(R,f):
        K.append(R.e.peekL8(0x002FFC01))
        if f%300==0 and f:
            for n in range(81,113):
                a=OT+120*n
                if R.L(R.m,a+4) and R.S(R.m,a+0x1C)>1: R.e.poke8(a+0x1C,0); R.e.poke8(a+0x1D,1)
    R=Run(sys.argv[2]).go(3000,keys=lambda f:(['B'] if f%2==0 else [])+(['RIGHT'] if f%120<30 else []),hook=hk)
    for f in range(1,len(K)-1):
        if K[f]!=K[f-1]:
            gone=[('%08X'%c[0],c[3]) for n,c in R.frames[f-2].items() if n!='me' and n not in R.frames[f].keys() or R.frames[f][n][0]!=c[0]]
            print('R24 f',f,'倒した量',K[f-1],'→',K[f],'消えた物',gone[:4])
