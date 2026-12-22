# レイノス2：任務 6 の人型 R21（$060A37A4、物 112）の、段ごとの顔の向き・後ろ向きに歩く速さ・撃たれた時の割りこみ・大砲の向きを実機で見る（検証 377 章）
# 使い方：python3 romtools/scratch/verify/l2r21face.py [f 数] [入れる段（16 進の下 4 桁。立つ段・選ぶ段のたびに入れる）] [hit（立つ段の 10 f 目に撃たれた印 r11＋5 を立てる）]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
N=int(sys.argv[1]) if len(sys.argv)>1 else 1500; PUT=int(sys.argv[2],16)+0x060A0000 if len(sys.argv)>2 and sys.argv[2]!='-' else None; HIT='hit' in sys.argv
T=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m6_37a4_go.st','rb').read()); e.run(1)
P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
def pk(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def p32(a,v): pk(a,v>>16); pk(a+2,v&65535)
o=T+120*112; NM={0x3E88:'立つ',0x3E54:'立つ始',0x3F28:'歩く',0x3EC4:'歩く始',0x4358:'速い',0x4424:'止まりぎわ',0x44E8:'止まる',0x40B8:'構え',0x40D0:'上がる',0x4110:'落ちる',0x4124:'落ちる',0x4170:'着地',0x42CC:'浮く',0x3D7C:'大砲構え',0x3E38:'大砲後',0x3BF8:'待つ',0x3C80:'選ぶ',0x406C:'跳ぶ始'}
C=collections.defaultdict(collections.Counter); V=collections.Counter(); ev=[]; old=set(); prev=None; n=0; seg=[]
for f in range(N):
    pk(0x060189A8,3000); th=P32(o)-0x060A0000; k=NM.get(th,'%X'%th)
    if PUT and k=='選ぶ': p32(o,PUT)
    if HIT and k=='立つ':
        n+=1
        if n==10: e.poke8(o+13,1); ev.append((f,'立つ段で印を立てた'))
    elif k!='立つ': n=0
    e.run(1); th=P32(o)-0x060A0000; k2=NM.get(th,'%X'%th)
    x,mx=S(e.peek16(o+0x20)),S(e.peek16(0x060189AC)); face=e.peek8(o+14)&1; vx=S(e.peek16(o+0x10)); toward=(mx<x)==bool(face)
    C[k2]['自機の側' if toward else '逆の側']+=1
    if k2=='歩く' and vx: V[('顔と同じ向き' if (vx<0)==bool(face) else '顔と逆向き',abs(vx)/16)]+=1
    if k2!=prev: seg.append((f,k2)); prev=k2
    if HIT and ev and ev[-1][0]==f: ev.append((f,'次の f の段',k2))
    now={j for j in range(113,240) if P32(T+120*j+4) in(0x06035374,0x06035380) and P32(T+120*j)==0x06039358}
    for j in now-old:
        q=T+120*j; ev.append((f,'大砲の弾 速さ',S(e.peek16(q+0x10))/16,S(e.peek16(q+0x12))/16,'腕',S(e.peek16(o+0x14)),'自機との差 px',((mx-x)//16,(S(e.peek16(0x060189AE))-S(e.peek16(o+0x22)))//16),'出た所',(S(e.peek16(q+0x20))-x)/16,(S(e.peek16(q+0x22))-S(e.peek16(o+0x22)))/16))
    old=now
print('段ごとの顔'); [print('  ',k,dict(v)) for k,v in C.items()]
print('歩く速さ px/f',dict(V)); print('出来事'); [print('  ',*q) for q in ev[:24]]; print('段',seg[:40])
