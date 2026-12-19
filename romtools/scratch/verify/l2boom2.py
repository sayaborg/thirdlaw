# 検証 288：爆発の段 $06036C04 に入る直前の物の処理（物+4）と r11+2（物+10）、点の表 r10+20（物-16）、段の長さを数える（実。257 章の【未】）
#  python3 l2boom2.py 状態 f数
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
while e.peek16(0x06018A58)&0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
pos={}; prev={}; born={}; out=collections.Counter(); lens=collections.Counter(); tr=collections.Counter(); gone=[]; link=collections.Counter()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['LEFT'] if (f//90)%2 else ['RIGHT'])
    for n in range(4,200):
        b=OT+120*n; h=L(b+4)
        if h==0x06036C04:
            if n not in born:
                born[n]=(f,'%08X'%L(b-16),prev.get(n)); xy=(e.peek16(b+32),e.peek16(b+34))
                m=[g for g in gone if f-g[0]<=2 and g[2] and abs(g[2][0]-xy[0])<16*24 and abs(g[2][1]-xy[1])<16*24]   # 2 f 以内に 24 px 以内で消えた誘導弾
                link[(born[n][1], m[-1][1] if m else '誘導弾なし')]+=1
        elif n in born:
            f0,t,p=born.pop(n); out[(t,p)]+=1; lens[(t,f-f0)]+=1
        if n in prev and prev[n][0]=='06036528' and h!=0x06036528: tr[(prev[n][1],'%08X'%h)]+=1; gone.append((f,prev[n][1],pos.get(n)))   # 誘導弾の処理から次へ移った f：誘導弾の r11+2 と次の処理
        if h!=0x06036C04: prev[n]=('%08X'%h,e.peek8(b+10))
        if h==0x06036528: pos[n]=(e.peek16(b+32),e.peek16(b+34))
print(sys.argv[1]); print(' 爆発（点の表、直前の（処理, r11+2））→ 回数',dict(out)); print(' （点の表、段の長さ f）→ 回数',dict(lens)); print(' 誘導弾（$06036528）の r11+2 と、次の処理 → 回数',dict(tr)); print(' 爆発の点の表と、すぐ前にそこで消えた誘導弾の r11+2 → 回数',dict(link))
