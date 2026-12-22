# レイノス2：状態から f 数進め、物の枠ごとに入った処理（＋4）を f の順に出す。範囲で絞る（検証 334 章）
# 使い方：python3 romtools/scratch/verify/l2handlers.py 状態 f 数 下（16 進） 上（16 進） [押すキー]
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1]+'.st','rb').read()); e.run(1); OT=0x06018824
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
lo,hi=int(sys.argv[3],16),int(sys.argv[4],16); K=sys.argv[5].split('+') if len(sys.argv)>5 else []; last={}
for f in range(int(sys.argv[2])):
    if len(sys.argv)<=6: e.poke8(OT+360+0x1C,2); e.poke8(OT+360+0x1D,188)
    e.step(K if f%40<34 else [])
    for n in range(200):
        o=OT+120*n; h=L(o+4)
        if h!=last.get(n) and lo<=h<hi: print(f,'物',n,'%08X'%h,'自機から',(s16(e.peek16(o+0x20))-s16(e.peek16(OT+360+0x20)))//16,(s16(e.peek16(o+0x22))-s16(e.peek16(OT+360+0x22)))//16,'絵 %08X'%L(o+40))
        last[n]=h
print('自機の処理 %08X'%L(OT+364))
