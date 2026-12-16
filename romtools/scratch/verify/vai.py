# ヴァルケン：組（＋2A）で選んだ機体の動きを、自機との位置の差で記録する。自機は 押し方の列（10 f 単位の「キー:長さ」）で動かす。耐久は戻す。
# 使い方：python3 vai.py 状態 組(16進) N 押し方   例：python3 vai.py st_sc12_play.bin C342 1500 ':300,LEFT:20,:300,RIGHT:20,:300'
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
st,SET,N=sys.argv[1],int(sys.argv[2],16),int(sys.argv[3]); seq=[]
for it in sys.argv[4].split(','):
    k,n=it.split(':'); seq+= [[x for x in k.split('+') if x]]*int(n)
e=Emu('v'); e.load(open(S+st,'rb').read()); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def hpw(): e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
tr=collections.defaultdict(list)
for f in range(N):
    hpw(); e.step(seq[f] if f<len(seq) else []); r=e.ram()[0x7e0000]
    P=rd(r,0x19CC)+s16(rd(r,0x14CA+0x22)); PY=rd(r,0x19CE)+s16(rd(r,0x14CA+0x26)); face=rd(r,0x14D8)
    for s in range(0x600,0x1A00,2):
        if rd(r,s+2) in (0x8283,0x8483) and s!=0x14CA and rd(r,s) and rd(r,s+0x2A)==SET:
            X=rd(r,0x19CC)+s16(rd(r,s+0x22))+r[s+0x21]/256; Y=rd(r,0x19CE)+s16(rd(r,s+0x26))
            tr[s].append((f,round(X-P,1),round(Y-PY),face,round(X,2),s16(rd(r,s+0x22))))
for s,t in tr.items():
    print(hex(s),'f',t[0][0],'〜',t[-1][0])
    print('  ',' '.join('%d:dx%+.0f dy%+d 向%d 画%d'%(f,dx,dy,fc,sx) for f,dx,dy,fc,X,sx in t[::20]))
    if '--v' in sys.argv: d=collections.Counter(round(t[i+1][4]-t[i][4],3) for i in range(len(t)-1)); print('   1 f の横の差（地図）',d.most_common(8))
