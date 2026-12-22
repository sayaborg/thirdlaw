"""検証 359：レイノスの自機が、段（地上 $1DDE・踏み切り $1F9C・空中 $1BEE・強い着地 $1FF6）ごとに撃った弾を数える。 python3 lymeshots.py 状態 撃つボタン 跳ぶボタン"""
import sys,collections; sys.path[:0]=['romtools','romtools/scratch/verify']
from leynos_watch import watch,s32
from leynos_stages import w16
old={}; C=collections.Counter(); H=collections.Counter()
def rec(e,m,f):
    e.data.memory.assign(0xFF0000+0xB044,'>u2',0x1000)
    h='%X'%w16(m,0xB030); H[h]+=1; n=0
    for a in range(0xACC0,0xAE78,0x2C):
        k=w16(m,a); x=s32(m,a+12); y=s32(m,a+8); p=old.get(a); old[a]=(k,x,y)
        if k and (not p or p[0]==0 or abs(x-p[1])+abs(y-p[2])>20): n+=1
    if n: C[h,n]+=1
def bot(f,m): 
    b=[sys.argv[2]]; 
    if f%200>90 and f%200<120: b.append(sys.argv[3])
    return b
watch(sys.argv[1]+'.bin',frames=1200,bot=bot,hold=False,hook=rec)
print(sys.argv[2:],'段の f',dict(H)); print('  弾',sorted(C.items()))
