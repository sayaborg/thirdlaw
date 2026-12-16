# 自前の記録係（レイノス）：毎フレーム主記憶を自分で読み、物の枠ごとに出た瞬間の値（箱 +10・力 +13・耐久 +14・係 +15）、
# 位置（x=+C, y=+8 の 16.16）の差、親子（出た位置が 40 px 以内の物）と子を出した間を数える。前の道具の数え方は使わない。
import struct, collections, math
W=lambda r,a: struct.unpack_from('>H',r,a)[0]; Lg=lambda r,a: struct.unpack_from('>i',r,a)[0]/65536
SL=range(0xA950,0xB710,44)
def blk(e):
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
class Rec:
    def __init__(s): s.live={}; s.H=collections.defaultdict(lambda:{'n':0,'birth':collections.Counter(),'v':collections.Counter(),'vy0':collections.Counter(),'kids':collections.Counter(),'gap':collections.Counter(),'life':collections.Counter(),'hpmin':999,'birthf':[]}); s.f=0
    def __call__(s,e,m=None,f=None):
        r=blk(e); s.f+=1
        for sl in SL:
            h=W(r,sl); x,y=Lg(r,sl+0xC),Lg(r,sl+8); o=s.live.get(sl)
            if o is not None and (h!=o['h'] ):
                s.H[o['h']]['life'][o['age']]+=1; s.live.pop(sl); o=None
            if h==0: continue
            if o is None:
                par=None; best=40
                for t,p in s.live.items():
                    if p['age']>0:
                        d=math.hypot(p['x']-x,p['y']-y)
                        if d<best: best,par=d,t
                o={'h':h,'age':0,'x':x,'y':y,'par':s.live[par]['h'] if par is not None else None}
                s.live[sl]=o; d=s.H[h]; d['n']+=1; d['birth'][(r[sl+0x10],r[sl+0x13],r[sl+0x14],r[sl+0x15])]+=1; d['birthf'].append(s.f)
                d['vy0'][(round(Lg(r,sl+0x1E),4),round(Lg(r,sl+0x22),4))]+=1
                if par is not None:
                    P=s.live[par]; P.setdefault('kt',[]).append((h,s.f)); ks=[t for hh,t in P['kt'] if hh==h]
                    if len(ks)>1: s.H[P['h']]['gap'][(h,ks[-1]-ks[-2])]+=1
                    s.H[P['h']]['kids'][h]+=1
            else:
                o['age']+=1; dx,dy=x-o['x'],y-o['y']
                if abs(dx)<20 and abs(dy)<20: s.H[h]['v'][(round(dx,4),round(dy,4))]+=1
                o['x'],o['y']=x,y
                hp=r[sl+0x14]; hp=hp-256 if hp>127 else hp; s.H[h]['hpmin']=min(s.H[h]['hpmin'],hp)
    def show(s,hs,out):
        for h in hs:
            d=s.H.get(h)
            if not d or not d['n']: out('  $%04X 出ない'%h); continue
            vx=collections.Counter(); vy=collections.Counter()
            for (a,b),c in d['v'].items(): vx[round(abs(a),4)]+=c; vy[b]+=c
            out('  $%04X n=%d 出た瞬間(箱,力,耐久,係)=%s 耐久の最小=%d 出たf=%s'%(h,d['n'],d['birth'].most_common(3),d['hpmin'],d['birthf'][:6]))
            out('     |dx| 多い順=%s  dy 多い順=%s  出た瞬間の速さ(+1E,+22)=%s'%(vx.most_common(5),vy.most_common(4),d['vy0'].most_common(8)))
            out('     子=%s  子の間=%s  命=%s'%([('$%04X'%k,c) for k,c in d['kids'].most_common(4)],[('$%04X'%a,b,c) for (a,b),c in d['gap'].most_common(5)],d['life'].most_common(4)))
