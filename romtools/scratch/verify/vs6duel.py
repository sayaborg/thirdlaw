# ヴァルケン場面 6 の一騎打ちの敵（＋0A＝1600。処理 $82:D3C1＝地上、$82:D381＝飛ぶ）の段の長さを記録する（検証 91）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read()); B=int(sys.argv[3],16); cur=None; t0=0; segs=[]
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]
    h=rd(r,B) if rd(r,B+2) in (0x8283,0x8483) else 0
    if h!=cur:
        if cur is not None: segs.append(('%04X'%cur,f-t0,rd(r,B+0x12),rd(r,B+0x0A)))
        cur=h; t0=f
print(segs)
# 2 回目：跳び始めの横の差と、考える処理 $84:C370 の状態 ＋28・長さ ＋38 の選ばれ方
import collections
s16=lambda v: v-65536 if v>=32768 else v
e.load(open(D+sys.argv[1],'rb').read()); prevh=None; prev28=None; dx=[]; picks=collections.Counter()
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; px=s16(rd(r0,0x14EC)); ex=s16(rd(r0,B+0x22))
    e.step([]); r=e.ram()[0x7e0000]; h=rd(r,B); s28=rd(r,B+0x28)
    if prevh==0xD3B9 and h==0xD381: dx.append(px-ex)
    if prevh in (0xD3B9,0xD3C1) and s28!=prev28: picks[(hex(s28),rd(r,B+0x38))]+=1
    prevh=h; prev28=s28
print('jump dx',dx); print('picks',picks)
