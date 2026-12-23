# レイノス2：敵の誘導弾 $06036528 と敵の弾を、味方（9〜18 番）・自機の誘導弾（20〜32 番）に重ねて、耐久が減るか・誘導弾が爆発に変わるか・爆発が続けて傷を入れるかを見る（検証 414 章）
# 使い方：python3 romtools/scratch/verify/l2whohit.py 状態 当てる処理（16 進） 的の番号[,…] [f の数]
#  物 n の先頭 b＝$06018824＋120n：処理 b＋4、耐久 b＋$1C、位置 b＋$20・＋$22、撃たれる箱の表 b＋76（中心の横・半幅・中心の縦・半幅）。当たりを見る処理 $0602095C と同じ読み方
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); OT=0x06018824
st,H=sys.argv[1],int(sys.argv[2],16); TG=[int(x) for x in sys.argv[3].split(',')]; N=int(sys.argv[4]) if len(sys.argv)>4 else 900
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&32768 else v
def W(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
B=lambda n:OT+120*n
def center(t):
    p=L(B(t)+76)
    if not p: return None
    c=S(e.peek16(p)); c=-c if e.peek8(B(t)+14)&1 else c
    return (e.peek16(B(t)+0x20)+c)&65535,(e.peek16(B(t)+0x22)+S(e.peek16(p+4)))&65535
for t in TG:
    e.load(open('/home/claude/rom/saturn_save/'+st+'.st','rb').read()); e.run(1); use=None; ph=None; hp=None; log=[]; f0=None
    for f in range(N):
        W(0x060189A8,700)
        if use is None and L(B(t)+4):
            c=[n for n in range(81,200) if L(B(n)+4)==H]
            if c: use=c[0]; f0=f; hp=e.peek16(B(t)+0x1C); ph=H; log.append('f%d 当てる物 %d 的 %d の処理 %08X 耐久 %d'%(f,use,t,L(B(t)+4),hp))
        if use and ph==H:
            c=center(t)
            if c is None: log.append('的に箱が無い'); break
            W(B(use)+0x20,c[0]); W(B(use)+0x22,c[1])
        e.step(['A'] if e.peek16(0x06018A58)>>8 and f%20<2 else [])
        if use is None: continue
        h=L(B(use)+4)
        if h!=ph: log.append('f%d 当てる物の処理 %08X → %08X'%(f,ph,h)); ph=h
        v=e.peek16(B(t)+0x1C)
        if v!=hp: log.append('f%d 的の耐久 %d → %d'%(f,hp,v)); hp=v
        if f-f0>45 or len(log)>45: break
    print(st,'的',t,*log,sep='\n   ',flush=True)
