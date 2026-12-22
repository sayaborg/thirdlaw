# レイノス2：任務の始めの自機の動き。会話を START で送り、操作なしで状態・位置・速さを見る（検証 335 章）
# 使い方：python3 romtools/scratch/verify/l2start.py 状態 [f の数]
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import l2energy as G   # 内蔵の記憶（カメラ gbr＋200・202）を保存データから読む
P=0x06018824+360; e=G.e; e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1]+'.st','rb').read()); N=int(sys.argv[2]) if len(sys.argv)>2 else 900
s16=lambda v:v-65536 if v&32768 else v
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
pv=pc=None; n=0; print(sys.argv[1])
for f in range(N):
    t=e.peek16(0x06018A58)&0x200; e.step(['START'] if t and f%20<10 else [])
    k=(L(P+4),t); c=(s16(G.g(200))/16,s16(G.g(202))/16) if f%4==0 or k!=pv else c
    if k!=pv or f%60==0 or (c!=pc and f%20==0): print('  ',f,'処理 %X'%k[0],'会話' if t else '','カメラ',c,'自機の絵の印 %04X'%e.peek16(P+0xA)); n+=1; pc=c
    pv=k
    if n>26: break
