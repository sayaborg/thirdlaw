# ヴァルケン：敵が出す物（弾・爆弾）を、親（出た所から 48 px 以内でいちばん近い物、出た時の処理で呼ぶ）ごとに数える。
# 子の傷（出た時の ＋0A）、速さ（出て 2〜6 f の位置の差。カメラが止まっているフレームだけ）、同じ親が続けて出した間。自機は止めて耐久を戻す。
import sys,struct,collections,math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
st=sys.argv[1]; N=int(sys.argv[2]); keys=[k for k in (sys.argv[3] if len(sys.argv)>3 else '').split('+') if k]
e=Emu('v'); e.load(open(S+st,'rb').read()); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
live={}; K=collections.defaultdict(lambda:{'n':0,'dmg':collections.Counter(),'sp':collections.Counter(),'gap':collections.Counter(),'v':collections.Counter()}); last={}; pc=None
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step(keys); r=e.ram()[0x7e0000]
    cam=(rd(r,0x19CC),rd(r,0x19CE)); seen=set()
    for s in range(0x600,0x1A00,2):
        if rd(r,s+2) not in (0x8283,0x8483) or s==0x14CA or rd(r,s)==0: continue
        seen.add(s); x=s16(rd(r,s+0x22))+r[s+0x21]/256; y=s16(rd(r,s+0x26))+r[s+0x25]/256
        o=live.get(s)
        if o is None:
            par=None; best=48
            for t,p in live.items():
                if p['age']>2:
                    d=math.hypot(p['x']-x,p['y']-y)
                    if d<best: best,par=d,t
            o=live[s]={'h':rd(r,s),'hp':s16(rd(r,s+0x0A)),'x':x,'y':y,'age':0,'par':(live[par]['h'],live[par]['hp'],par) if par is not None else None,'tr':[]}
            if o['par']:
                k=(o['par'][0],o['par'][1],o['h']); d=K[k]; d['n']+=1; d['dmg'][o['hp']]+=1
                if (o['par'][2],o['h']) in last: d['gap'][f-last[(o['par'][2],o['h'])]]+=1
                last[(o['par'][2],o['h'])]=f
            continue
        o['age']+=1
        if cam==pc and o['par'] and o['age']<=8: K[(o['par'][0],o['par'][1],o['h'])]['v'][(round(x-o['x'],3),round(y-o['y'],3))]+=1
        o['x'],o['y']=x,y
    for s in list(live):
        if s not in seen: live.pop(s)
    pc=cam
for (ph,php,ch),d in sorted(K.items(),key=lambda z:-z[1]['n']):
    if d['n']<2: continue
    print('%s 親 $%04X(出た耐久 %d) → 子 $%04X n=%d 傷=%s 動き=%s 間=%s'%(st,ph,php,ch,d['n'],d['dmg'].most_common(2),d['v'].most_common(3),d['gap'].most_common(5)))
