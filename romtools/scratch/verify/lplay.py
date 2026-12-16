# Leynos: independent watcher. For each handler (+0): spawn values, speeds from position deltas (16.16 at +8/+C),
# children (new objects born within 40 px of a parent): child handler, speed over frames 2..10, spawn intervals per parent, power.
import sys, struct, collections, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l'); e.load(open(S+sys.argv[1],'rb').read()); N=int(sys.argv[2])
pat=[[x for x in k.split('+') if x] for k in sys.argv[3].split(',')] if len(sys.argv)>3 else [[]]
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
W=lambda r,a: struct.unpack_from('>H',r,a)[0]; Lg=lambda r,a: struct.unpack_from('>i',r,a)[0]/65536
SL=range(0xA950,0xB710,44)
live={}  # slot -> dict
H=collections.defaultdict(lambda:{'n':0,'birth':collections.Counter(),'v':collections.Counter(),'kids':collections.Counter(),'gap':collections.Counter(),'hp':collections.Counter()})
K=collections.defaultdict(lambda:{'sp':collections.Counter(),'pow':collections.Counter(),'par':collections.Counter()})
for f in range(N):
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
    e.step(pat[(f//30)%len(pat)]); r=blk()
    for s in SL:
        h=W(r,s); x,y=Lg(r,s+0xC),Lg(r,s+8)   # +C = x (横), +8 = y (縦)
        o=live.get(s)
        if h==0: live.pop(s,None); continue
        if o is None or o['h0']!=h and o['age']==0 or (o is not None and o['born_h']!=W(r,s) and False):
            pass
        if o is None:
            # new object: find parent
            par=None; best=40
            for t,p in live.items():
                if t!=s and p['age']>0:
                    d=math.hypot(p['x']-x,p['y']-y)
                    if d<best: best,par=d,t
            o={'h0':h,'born_h':h,'age':0,'x':x,'y':y,'x0':x,'y0':y,'par':live[par]['h0'] if par is not None else None,'pslot':par,'track':[(x,y)]}
            live[s]=o; d=H[h]; d['n']+=1; d['birth'][(r[s+0x10],r[s+0x13],r[s+0x14],r[s+0x15])]+=1
            if par is not None:
                P=live[par]; P.setdefault('kt',[]).append((h,f))
                ks=[t for (hh,t) in P['kt'] if hh==h]
                if len(ks)>1: H[P['h0']]['gap'][(h,ks[-1]-ks[-2])]+=1
                H[P['h0']]['kids'][h]+=1; K[h]['pow'][r[s+0x13]]+=1; K[h]['par'][P['h0']]+=1
        else:
            o['age']+=1; dx,dy=x-o['x'],y-o['y']
            if abs(dx)<20 and abs(dy)<20: H[o['h0']]['v'][(round(dx,4),round(dy,4))]+=1
            o['x'],o['y']=x,y; o['track'].append((x,y))
            if o['age']==10 and o['par'] is not None:
                (ax,ay),(bx,by)=o['track'][2],o['track'][10]; K[o['h0']]['sp'][round(math.hypot(bx-ax,by-ay)/8,3)]+=1
for h,d in sorted(H.items()):
    print('$%04X n=%d birth(box,pow,hp,ctl)=%s'%(h,d['n'],d['birth'].most_common(3)))
    vx=collections.Counter(); vy=collections.Counter()
    for (a,b),c in d['v'].items(): vx[abs(a)]+=c; vy[b]+=c
    big=sorted([(v,c) for v,c in vx.items() if c>=4 and v>0.05],reverse=True)[:3]
    mv=[(v,c) for v,c in vx.most_common(8) if v>0.05][:3]
    jy=sorted([(v,c) for v,c in vy.items() if c>=1 and v<-0.3])[:3]
    print('    |dx| max(c>=4)',big,' moving modal',mv,' up',jy,' kids',[('$%04X'%k,c) for k,c in d['kids'].most_common(4)],' gaps',[('$%04X'%a,b,c) for (a,b),c in d['gap'].most_common(5)])
print('# children')
for h,d in sorted(K.items()):
    if sum(d['sp'].values()): print('$%04X speed8=%s pow=%s parents=%s'%(h,d['sp'].most_common(3),d['pow'].most_common(2),[('$%04X'%k,c) for k,c in d['par'].most_common(3)]))
