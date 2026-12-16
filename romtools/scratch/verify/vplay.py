# Valken: independent watcher over slots $1286..$1900 (step $3A). Per handler: hp at birth, |dx| stats from positions;
# children born within 40px of a parent: handler, speed over frames 2..10, +0A (damage) at birth, spawn gaps per parent.
import sys, struct, collections, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(S+sys.argv[1],'rb').read()); N=int(sys.argv[2])
pat=[[x for x in k.split('+') if x] for k in sys.argv[3].split(',')] if len(sys.argv)>3 else [[]]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
live={}; H=collections.defaultdict(lambda:{'n':0,'hp':collections.Counter(),'v':collections.Counter(),'vy':collections.Counter(),'kids':collections.Counter(),'gap':collections.Counter()})
K=collections.defaultdict(lambda:{'sp':collections.Counter(),'dmg':collections.Counter(),'par':collections.Counter()})
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(pat[(f//30)%len(pat)]); r=e.ram()[0x7e0000]
    for s in range(0x1286,0x1900,0x3A):
        if s==0x14CA: continue
        h=rd(r,s)
        if h==0: live.pop(s,None); continue
        x=s16(rd(r,s+0x22))+r[s+0x21]/256; y=s16(rd(r,s+0x26))+r[s+0x25]/256
        o=live.get(s)
        if o is not None and o['h']!=h and o['age']<2: o=None
        if o is None:
            par=None; best=40
            for t,p in live.items():
                if t!=s and p['age']>0:
                    d=math.hypot(p['x']-x,p['y']-y)
                    if d<best: best,par=d,t
            o={'h':h,'age':0,'x':x,'y':y,'tr':[(x,y)],'par':live[par]['h'] if par is not None else None}
            live[s]=o; H[h]['n']+=1; H[h]['hp'][s16(rd(r,s+0x0A))]+=1
            if par is not None:
                P=live[par]; P.setdefault('kt',[]).append((h,f)); ks=[t for (hh,t) in P['kt'] if hh==h]
                if len(ks)>1: H[P['h']]['gap'][(h,ks[-1]-ks[-2])]+=1
                H[P['h']]['kids'][h]+=1; K[h]['dmg'][s16(rd(r,s+0x0A))]+=1; K[h]['par'][P['h']]+=1
        else:
            o['age']+=1; dx,dy=x-o['x'],y-o['y']
            if abs(dx)<20 and abs(dy)<20: H[o['h']]['v'][round(abs(dx),4)]+=1; H[o['h']]['vy'][round(dy,4)]+=1
            o['x'],o['y']=x,y; o['tr'].append((x,y))
            if o['age']==10 and o['par'] is not None:
                (ax,ay),(bx,by)=o['tr'][2],o['tr'][10]; K[o['h']]['sp'][round(math.hypot(bx-ax,by-ay)/8,3)]+=1
for h,d in sorted(H.items()):
    big=sorted([(v,c) for v,c in d['v'].items() if c>=4 and v>0.05],reverse=True)[:3]
    mv=[(v,c) for v,c in d['v'].most_common(8) if v>0.05][:3]
    print('$%04X n=%d hp=%s'%(h,d['n'],d['hp'].most_common(3)))
    print('    |dx| max(c>=4)',big,' moving modal',mv,' kids',[('$%04X'%k,c) for k,c in d['kids'].most_common(3)],' gaps',[('$%04X'%a,b,c) for (a,b),c in d['gap'].most_common(5)])
print('# children')
for h,d in sorted(K.items()):
    if sum(d['sp'].values()): print('$%04X speed8=%s dmg=%s parents=%s'%(h,d['sp'].most_common(3),d['dmg'].most_common(2),[('$%04X'%k,c) for k,c in d['par'].most_common(3)]))
