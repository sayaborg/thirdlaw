# レイノス：面の中で場面が替わる時、自機の耐久が残るか（検証 363 章）。
# 使い方：python3 romtools/scratch/verify/lyhpcarry.py 状態 横 縦 [耐久 5] [フレーム 1500] [8078=1]
#   横・縦（地図の px）へ自機を運び（0 なら運ばない）、耐久 $B044・仕事 $8000・場面の入口が耐久を入れる元 $B76C・上限 $8099 の変わり目を書き出す。会話は A と START で送る。
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
from leynos_watch import emu,w16,mem,D
st,X,Y=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); H=int(sys.argv[4]) if len(sys.argv)>4 else 5; N=int(sys.argv[5]) if len(sys.argv)>5 else 1500
e=emu(); e.load(open(D+st+'.bin','rb').read())
def put(a,v): e.data.memory.assign(0xFF0000+a,'>u2',v&0xFFFF)
last=None; pc=-1
for f in range(N):
    m=mem(e); ck=w16(m,0x8076)
    if f<3:
        put(0xB044,H<<8|int(m[0xB045]))
        if len(sys.argv)>6: put(0x8078,1)
    if 2<=f<8 and X: put(0xF096,X-120); put(0xF098,Y-100); put(0xB03C,120); put(0xB038,100)
    k=[]
    if ck==pc and f%8<4: k=['A'] if f%16<8 else ['START']
    pc=ck; e.step(k); m=mem(e)
    now=(w16(m,0x8002),w16(m,0xB030),int(m[0xB044]))
    if last is None or now[1:]!=last[1:]: print('f',f,'仕事 %04X 自機 %04X 耐久 %d'%now,'$B76C',int(m[0xB76C]),'上限',int(m[0x8099]),'位置',w16(m,0xF096)+w16(m,0xB03C)&0xFFFF,w16(m,0xF098)+w16(m,0xB038)&0xFFFF)
    last=now
