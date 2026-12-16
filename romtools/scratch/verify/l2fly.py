# レイノス2：宇宙の小さい敵（R14、動きの状態は物の ＋0 の $060A0A44・$060A0AB4、＋04 は動き $060A0234）の動きを、自機からの相対位置で記録する。自機は止めて耐久を戻す。
# 使い方：python3 l2fly.py 状態 N [動きの番地(16進)]   番地を渡すと、＋04 がその番地の物を、＋0 の値を状態として記録する
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1); N=int(sys.argv[2])
def mem():
    b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]; H=lambda m,a: struct.unpack_from('>h',m,a-0x06000000)[0]
ST={0x060A0A44:'待つ',0x060A0AB4:'寄せる'}; MV=int(sys.argv[3],16) if len(sys.argv)>3 else None; tr=collections.defaultdict(list)
for f in range(N):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([]); m=mem()
    for k in range(9,108):
        b=OT+120*k; h=L(m,b)
        if (MV and L(m,b+4)==MV) or (not MV and h in ST): tr[k].append((f,ST.get(h,'%08X'%h),(H(m,b+0x20)-16384)/16,(H(m,b+0x22)-16384)/16))
for k,t in tr.items():
    if len(t)<60: continue
    v=[(t[i+1][0],t[i][1],t[i+1][2]-t[i][2],t[i+1][3]-t[i][3]) for i in range(len(t)-1) if t[i+1][0]==t[i][0]+1]
    sp=collections.Counter(round((dx*dx+dy*dy)**.5,2) for _,_,dx,dy in v)
    runs=[]; cur=None
    for f,s,_,_ in t:
        if cur and cur[0]==s: cur[2]=f
        else: cur=[s,f,f]; runs.append(cur)
    print('物',k,'f',t[0][0],'〜',t[-1][0],'状態の続いた長さ',[(s,b-a+1) for s,a,b in runs[:12]])
    print('   相対位置（20 f ごと）',[(round(x),round(y)) for _,_,x,y in t[::20]][:20])
    print('   1 f の速さ（多い順）',sp.most_common(6),'最大',max(sp))
