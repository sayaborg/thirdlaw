# ヴァルケン：やられたあとのコンティニュー（場面・武器・CREDIT）。使い方：python3 continue_valken.py <状態ファイル名> [回数]（mission-rules-proposal.md 1.4）
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import *
ST='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); mem=e.data.memory
def R(): return e.ram()[0x7e0000]
def rd(r,a): return r[a]|(r[a+1]<<8)
def w16(a,v): mem.assign(0x7e0000+a,'<u2',int(v)&0xffff)
def foot(r): return (rd(r,0x1bc)+rd(r,0x14ec))&0xffff,(rd(r,0x1be)+rd(r,0x14f0)+22)&0xffff
def die_continue(tag):
    r0=R(); w16(0x14d4,0); 
    snaps=[]
    for f in range(3000):
        e.step(['START'] if (f>1500 and f%60<4) else []); r=R()
        if f==1400: rgo=r
        if rd(r,0x14ca)==0x8907 and f>1500: break
    r=R(); print(tag,'died at scene',r0[0x19d0],'pos',foot(r0),'-> scene',r[0x19d0],'pos',foot(r),'cam',rd(r,0x1bc),'f',f)
    return r0,rgo,r
name=sys.argv[1]; e.load(open(ST+name,'rb').read()); e.run(30)
a=[]
for i in range(int(sys.argv[2]) if len(sys.argv)>2 else 1):
    a.append(die_continue(i)); e.run(200)
    e.img().save('/tmp/work/after_%s_%d.png'%(name[:-4],i))
# diff candidate credit bytes: in continue screen across tries
if len(a)>=2:
    g=[x[1] for x in a]
    for ad in range(0,0x2000):
        vs=[x[ad] for x in g]
        if len(set(vs))==len(vs) and all(vs[i]-vs[i+1]==1 for i in range(len(vs)-1)): print('cand',hex(ad),vs)
for i,x in enumerate(a):
    pass
