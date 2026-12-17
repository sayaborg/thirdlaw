# 歩く機体の跳ぶ速さ（組の ＋16）と空中の縦の加速を、組（＋2A）ごとに全状態で測る（検証 115）
import sys, os, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
G={0x93D1:'0x10',0xA0C5:'0x12',0x94F2:'0x1A',0xA2AD:'0x32',0xA093:'0x36',0xA21B:'0x38',0xAC9A:'0x52',0xC342:'0x66',0xC3B2:'0x68',0xC1E9:'0x6C',0xA510:'0x30',0xF4C6:'0x76/78'}
e=Emu('v'); N=int(sys.argv[1]); jumps=collections.defaultdict(collections.Counter); acc=collections.defaultdict(collections.Counter); where=collections.defaultdict(set); frames=collections.Counter()
for st in sorted(x for x in os.listdir(D) if x.startswith('st_') and (len(sys.argv)<3 or any(x.startswith(p) for p in sys.argv[2:]))):
    e.load(open(D+st,'rb').read())
    for f in range(N):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; bs={b:(rd(r0,b),v32(r0,b,0x1C)) for b in range(0x600,0x1A00,2) if rd(r0,b+2)==0x8283 and rd(r0,b+0x2A) in G and rd(r0,b)>=0x8000}
        e.step(['A'] if f%20<2 else (os.environ.get('HOLD','').split(',') if os.environ.get('HOLD') else [])); r=e.ram()[0x7e0000]
        for b,(h,vy) in bs.items():
            g=rd(r,b+0x2A)
            if g not in G or rd(r,b+2)!=0x8283: continue
            k=G[g]; frames[k]+=1; ny=v32(r,b,0x1C)
            if ny<vy-0.5: jumps[k][round(ny,3)]+=1; where[k].add(st[3:-4])
            elif ny!=0 and ny!=vy: acc[k][round(ny-vy,5)]+=1
for k in sorted(frames): print(k,'f',frames[k],'jump vy',jumps[k].most_common(4),'acc',acc[k].most_common(3),sorted(where[k])[:4])
