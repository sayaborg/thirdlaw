# レイノス2：難しさ GL を上げるための「倒した量」$002FFC01 が、時間で減るか（検証 365 章）
# 使い方：python3 romtools/scratch/verify/l2gldecay.py 状態 [f の数]
#   GL を 5（しきい値 200）、倒した量を 100 にして、減った f と、係 $06018BC0 の数え（＋0 秒・＋1 秒・＋2 段・＋4・＋6）を出す。自機の耐久は 700 に保つ
import sys, ctypes as C; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as W
e=W.e; st=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 1500; S=0x06018BC0
def low8(a,v): C.memmove(e.L.retro_get_memory_data(2)+((a-0x00200000)^1),bytes([v&255]),1)
W.load(st); e.run(2); L=e.peekL8
b=S+44 if e.peek8(S+15)>61 else S
print(st,'係の枠',' '.join('%02X'%e.peek8(S+i) for i in range(0,44)),'GL',L(0x2FFC00),'倒した量',L(0x2FFC01),'傷の合計',L(0x2FFC40)<<8|L(0x2FFC41))
low8(0x2FFC00,5); low8(0x2FFC01,100); p=100; g=5; out=[]
for f in range(n):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.run(1)
    k=L(0x2FFC01); q=L(0x2FFC00)
    if k!=p or q!=g: out.append((f,'量',k,'GL',q)); p,g=k,q
print('  変わった f：',out,'段',e.peek8(S+2),'時計',L(0x2FFC44)<<8|L(0x2FFC45),'会話',hex(e.peek16(0x06018A58)))
