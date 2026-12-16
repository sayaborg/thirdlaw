"""任務 6 の 68 機（$060A66C4、coverage R19）：撃つ状態（r10+36）ごとに、撃った f（r11+2 の数えが入れ直された f）と撃つ状態の長さ、出た敵の弾の記録ごとの数を、添え値（r11+1）で分けて数える。
python3 r19_fire.py 状態 フレーム数（レイノス2 解析 58）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
FIRE={0x060A6FF0:0,0x060A7088:1,0x060A7128:2,0x060A71C0:3,0x060A7258:4,0x060A699C:5}
shots=collections.defaultdict(list); born=collections.Counter(); bt=collections.defaultdict(list); prevh={}; runs=collections.defaultdict(list); start={}; prevc={}; prm={}
print('難しさ',e.peekL8(0x002FFC00))
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(9,249):
        h=L(OT+120*n+4)
        if h in (0x06035374,0x06035380,0x06036528) and prevh.get(n) not in (0x06035374,0x06035380,0x06036528,0x0603523C,0x06036454):
            k='%08X'%L(OT+120*n) if h!=0x06036528 else '誘導弾 威力%d'%e.peek16(OT+120*n-20); born[k]+=1; bt[k].append(f)
        prevh[n]=h
        b=OT+120*n; st=L(b-36+36)
        if st in FIRE:
            p=e.peek8(b+8+1); prm[n]=p; c=e.peek8(b+8+2)
            if n not in start: start[n]=(f,st)
            if n in prevc and c>prevc[n]: shots[(n,p,FIRE[st])].append(f)
            prevc[n]=c
        else:
            if n in start: s=start.pop(n); runs[(prm.get(n),FIRE[s[1]])].append(f-s[0])
            prevc.pop(n,None)
for k,v in sorted(shots.items()):
    g=[b-a for a,b in zip(v,v[1:])]
    print('物',k[0],'添え値',k[1],'撃つ状態の番',k[2],'撃った数',len(v),'最初',v[:3],'間',collections.Counter(g).most_common(4))
for k,v in born.most_common(): print('出た弾',k,v,'最初の f',bt[k][:12])
for k,v in sorted(runs.items(),key=str): print('添え値',k[0],'撃つ状態',k[1],'長さ',collections.Counter(v).most_common(5))
