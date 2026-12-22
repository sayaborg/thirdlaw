# レイノス：位置で置く物（$A48 の一覧）の出る・消える・また出るを、印の表 $80C4（倒した）・$80E4（今いる）で記録する（検証 329 章）
# 使い方：python3 romtools/scratch/verify/lyplace.py 状態 'キー*フレーム,…' [物の番号 倒す f]
#  耐久力が 2 以上の物は、出て 20 f 後に 1 だけ減らす（また出た時に戻るかを見る）。物の番号と f を渡すと、その f 以後で耐久力を −1（倒れた）にする
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,D
e=emu(); e.load(open(D+sys.argv[1]+'.bin','rb').read()); e.step([])
plan=[p.split('*') for p in sys.argv[2].split(',')]; kill=[int(v) for v in sys.argv[3:5]]
def put(a,v): e.data.memory.assign(0xFF0000+a,'|u1',v)
H={0x63DC,0x644E,0x6626,0x659A,0x64C6,0x65AA,0x6896,0x68A8,0x68DC,0x69DA,0x69C6,0x3D7E,0x3DE6,0x5240,0x2C64}   # 置いた物の処理（ふつうの敵と番号 0 が混じらないように）
on={}; f=0; born={}
for keys,n in plan:
    for _ in range(int(n)):
        e.step([k for k in keys.split('+') if k!='-']); m=mem(e); f+=1; N=w16(m,0x80C0)
        if f==1: print('物の数',N,'一覧 %X'%((w16(m,0x80BC)<<16)|w16(m,0x80BE)),'始めの画面',s16(w16(m,0xF096)),s16(w16(m,0xF098)),'印',w16(m,0x80B8),w16(m,0x80BA))
        S={}
        for a in range(0xB3A0,0xB558,0x2C):
            if w16(m,a) in H: S[w16(m,a+0x22)]=S.get(w16(m,a+0x22),[])+[a]
        for i,A in S.items():
            if i>=N or not on.get(i,(0,0))[0]: continue
            a=A[-1]; hp=int(m[a+0x14])
            if f==born.get(i,f)+20 and 2<=hp<128: put(a+0x14,hp-1); print(f,'番号',i,'耐久',hp,'→',hp-1)
            if kill and i==kill[0] and f>=kill[1] and f<kill[1]+3: put(a+0x14,255); print(f,'番号',i,'倒す')
        put(0xB044,16)
        for i in range(N):
            b=int(m[0x80E4+(i>>3)])>>(i&7)&1; d=int(m[0x80C4+(i>>3)])>>(i&7)&1
            if (b,d)!=on.get(i,(0,0)):
                a=(S.get(i) or [None])[-1]
                print(f,'番号',i,'いる' if b else '消えた','倒した' if d else '', ('枠 %X 処理 %X 画面 (%d,%d) 耐久 %d'%(a,w16(m,a),s16(w16(m,a+0xC)),s16(w16(m,a+8)),m[a+0x14])) if a else ''); on[i]=(b,d)
                if b: born[i]=f
