# ヴァルケン場面 10：長い敵を倒した時に、倒した数の残り $19F0 と得点 $01F2:$01F4 がいくつ動くか（検証 532 章）。使い方：python3 vwormcount.py [状態 st_sc10_play] [出てから倒すまでの f 100]
import sys; sys.path[:0]=['romtools']
from emu import Emu
st=sys.argv[1] if len(sys.argv)>1 else "st_sc10_play"; LAG=int(sys.argv[2]) if len(sys.argv)>2 else 100
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); e.run(1)
def R(a):
    v=e.ram()[0x7E0000]; return int(v[a])|int(v[a+1])<<8
W=lambda a,v:e.data.memory.assign(0x7E0000+a,'<u2',v&65535)
def slots():
    r=bytes(e.ram()[0x7E0000]); return [(a,r[a]|r[a+1]<<8) for a in range(0x600,0x1A00,2) if (r[a]|r[a+1]<<8) in (0xCA2A,0xCA85) and (r[a+2]|r[a+3]<<8)==0x8283]
hd=None
for f in range(1500):
    W(0x14D4,256); e.step(['RIGHT']+(['B'] if f%60<40 else []) if hd is None else [])
    q=slots(); h=[a for a,x in q if x==0xCA2A]
    if h and hd is None: hd=(h[0],f); print('頭が出た f',f,'耐久',R(h[0]+10))
    if hd and f-hd[1]>=LAG: break
if hd:
    h=hd[0]; W(0x19F0,100); print('倒す f',f,'節の数',len(slots()),'得点 %04X%04X'%(R(0x1F2),R(0x1F4))); W(h+10,-1); last=(100,)
    for k in range(400):
        W(0x14D4,256); e.step([]); q=(R(0x19F0),R(0x1F2),R(0x1F4))
        if q!=last: print('  ＋%d f 残り %d 得点 %04X%04X 節 %d'%(k+1,*q,len(slots()))); last=q
    print('数えられた数',100-R(0x19F0))
