# レイノス：主の回りの数え $804C が 1 f に進まない間を探す（検証 567 章）。使い方：python3 lypace.py 組の番号 組の数 [f 数]。右＋撃つ＋跳ぶを押し、自機の耐久は保つ
#  そのあと、同じ状態で、やられた時（耐久に負を書く）と、そこに居る敵を全部倒した時も見る
import sys,os,glob; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,D
e=emu(); N=int(sys.argv[3]) if len(sys.argv)>3 else 900
def run(st,mode,N):
    e.load(open(st,'rb').read()); p=None; gap=[]; 
    for f in range(N):
        if mode!='dead' or f<60: e.data.memory.assign(0xFFB044,'|u1',16)
        elif f<64: e.data.memory.assign(0xFFB044,'|u1',0xFF)
        if mode=='kill' and f%200==60:
            m=mem(e)
            for a in range(0xB3A0,0xB558,0x2C):
                if w16(m,a): e.data.memory.assign(0xFF0000+a+0x14,'|u1',0xFF)
        e.step([] if mode=='dead' and f>60 else ['RIGHT']+(['A'] if f%8<4 else [])+(['B'] if f%90<30 else [])); m=mem(e); c=w16(m,0x804C)&65535
        if p is not None and c==p: gap.append(f)
        p=c
    return gap
for st in sorted(glob.glob(D+'st_*.bin'))[int(sys.argv[1])::int(sys.argv[2])]:
    for mode,n in (('遊ぶ',N),('dead',330),('kill',500)):
        g=run(st,mode,n)
        if len(g)>3: print(os.path.basename(st)[:-4],mode,'進まない f',len(g),'／',n,'：',g[:10],'…',g[-3:],flush=True)
print('終わり')
