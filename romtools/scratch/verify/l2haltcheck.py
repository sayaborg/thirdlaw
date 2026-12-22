# レイノス2：会話を正しい印（336.2）で送りながら、拍の数・止まった f・落石の箱の番地（物＋44+32）を見る（検証 337 章）
# 使い方：python3 romtools/scratch/verify/l2haltcheck.py 状態 N [キー]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1]+'.st','rb').read()); N=int(sys.argv[2]); K=sys.argv[3].split('+') if len(sys.argv)>3 else []
L=lambda a:e.peek16(a)<<16|e.peek16(a+2); OT=0x06018824
halt=tick=0; p=e.peek8(0x0601880F); rock=collections.Counter(); at=[]
for f in range(N):
    w=e.peek16(0x06018A58); h=bool(w>>8 and w&1); halt+=h
    if h and (not at or at[-1][1]!=w>>8): at.append((f,w>>8))
    e.step((['START'] if f%16<6 else []) if h else K); v=e.peek8(0x0601880F); tick+=(v-p)&255; p=v
    for i in range(81,160):
        a=OT+120*i
        if L(a+4)==0x060A9838: rock[('%X'%L(a+44+32),'%X'%L(a+32+44+0))]+=1
print(sys.argv[1],'f',N,'拍',tick,'会話で止まった f',halt,'会話（f,番号）',at,'落石',dict(rock))
