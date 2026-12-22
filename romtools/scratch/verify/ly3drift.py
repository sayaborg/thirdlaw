# レイノス 3 面目：浮いている砲台 $5A6C の動きと弾を測る（検証 314 章）。リポジトリの一番上で python3 romtools/scratch/verify/ly3drift.py
import struct,sys,math;sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('l');e.load(open('assets/original/romdata/states/leynos/st_auto3_EA56.bin','rb').read());old={};T={};sh=[];out=[]
for f in range(5000):
    e.data.memory.assign(0xFFB044,'|u1',16); e.step(['RIGHT'] if f%400<330 else [])
    b=bytearray(e.data.memory.blocks[0xFF0000]);b[0::2],b[1::2]=b[1::2],b[0::2];H=lambda a:struct.unpack_from('>H',b,a)[0];L=lambda a:struct.unpack_from('>i',b,a)[0]/65536
    now={}
    for a in range(0xB3A0,0xB558,0x2C):
        h=now[a]=H(a)
        if h==0x5A6C and old.get(a)!=h:T[a]=[f,[]]
        if a in T:
            if h==0x5A6C:T[a][1].append((L(a+12),L(a+8),b[a+0x19],H(a+0x1A)))
            else:out.append(T.pop(a))
    for a in range(0xAE78,0xB030,0x2C):
        h=now[a]=H(a)
        if h==0x6ED4 and old.get(a)!=h:
            for t in T:
                if T[t][1] and abs(L(a+12)-T[t][1][-1][0])<9 and abs(L(a+8)-T[t][1][-1][1])<9: sh.append((T[t][1][-1][3]&63,round(math.hypot(L(a+0x1E),L(a+0x22)),2)))
    old=now
import collections
for q in out[:5]+list(T.values())[:3]:
    p=q[1]; v=collections.Counter(round(math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]),2) for i in range(len(p)-1)); d=[i for i in range(1,len(p)) if p[i][2]!=p[i-1][2]]
    print('f',q[0],'生きた',len(p),'速さ',v.most_common(3),'向きが変わった数え',sorted(set(p[i][3]&15 for i in d)),len(d),'道',[tuple(round(z) for z in p[i][:2]) for i in range(0,len(p),64)][:10])
print('弾（数え&63, 速さ）',collections.Counter(sh))
