# 検証 294：任務 4 の台本の 3 つ目の係（$06037E28 ↔ $06037E80）が 1 拍おきに行き来する時、128 拍ごとの削りが本当に起きるか（実。273.1 の【未】、試作 l2scene 450 行の【未】）
#  l2_run_m4_12000 から：大きい車（物 17）の耐久を 399 にして会話 1 を出させ、そのあと毎 f 大きい車の物差し r10＋20 を中心＋0x3000（768 px 先）に置く。
#  台本の物（r10＝$0601FCB8：＋16・＋24・＋40 に台本の段と $06036FF4 が入っている所を主記憶から探した）の数え r10＋0 と 3 つ目の段 r10＋24、会話、物 11〜18 の耐久を毎 f 書く（変わった f だけ）
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+(sys.argv[1] if len(sys.argv)>1 else 'l2_run_m4_12000.st'),'rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
SC=0x0601FCB8; BIG=OT+120*17
print('中心 %X'%L(0x0602F954),'大きい車 r10+20 %X'%L(BIG-36+20),'耐久',e.peek16(BIG+28),'段 %08X'%L(SC+24))
W16(BIG+28,399)
last=None; hp0=None
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 1500):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    W32(BIG-36+20,L(0x0602F954)+0x3000)
    e.step(['RIGHT'] if f%20 else ['RIGHT','B'])
    hp=tuple(e.peek16(OT+120*n+28) for n in range(11,19))
    row=('%08X'%L(SC+24),'%04X'%e.peek16(0x06018A58))
    cnt=e.peek16(SC)
    if hp0 and any(a-b>=100 for a,b in zip(hp0,hp)): print(f,'  削られた？ 数え',cnt,'下 7 ビット',cnt&127,'耐久',[b-a for a,b in zip(hp0,hp)])
    if row!=last: print(f,'段',row[0],'会話',row[1],'数え',cnt,'(&127=%d)'%(cnt&127))
    last=row; hp0=hp
# 2 回目（引数 3 つ目 parity）：拍ごとに「その拍に走った段」（step の前の段）と「その拍の数え」（step の後の数え。段を呼ぶ前に 1 足すので）を組にし、$06037E80 が走った拍の数えの偶奇と、削りの回数を数える
if len(sys.argv)>3 and sys.argv[3]=='parity':
    import collections
    e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
    W16(BIG+28,399); par=collections.Counter(); chips=0; hp0=None; dl=collections.Counter()
    for f in range(int(sys.argv[2])):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); W32(BIG-36+20,L(0x0602F954)+0x3000)
        s0=L(SC+24); e.step(['RIGHT'] if f%20 else ['RIGHT','B']); c=e.peek16(SC)
        d=e.peek16(0x06018A58)>>8; dl[d]+=1
        if s0==0x06037E80: par[(d,'偶' if c%2==0 else '奇', '128 の倍数' if c%128==0 else '')]+=1
        hp=tuple(e.peek16(OT+120*n+28) for n in range(11,19))
        if hp0 and any(a-b>=100 for a,b in zip(hp0,hp)): chips+=1; print('削り',f,c)
        hp0=hp
    print('E80 が走った拍（会話, 数えの偶奇, 128 の倍数）→ 回数',dict(par)); print('削り',chips,'会話の番号ごとの拍',dict(dl))
