# ヴァルケン：配置で出るはずなのに前の実測（$1286〜$1900 だけ見た）で見えなかった種類を、枠を広く見て（$0600〜$1A00、＋2 が $8283/$8483 の所）
# 状態から自然に進めて探す。物は出た瞬間の処理の番地で数え、耐久 +0A・箱 +08・位置 +22/+26 の差・命の長さを記録する。自機の耐久は毎フレーム 256 に戻す。
import sys, struct, collections, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
st=sys.argv[1]; N=int(sys.argv[2]); pat=[[x for x in k.split('+') if x] for k in sys.argv[3].split(',')]; per=int(sys.argv[4]) if len(sys.argv)>4 else 30
e=Emu('v'); e.load(open(S+st,'rb').read())
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
WANT={0xA2C4:'02',0xAD22:'24',0xAE44:'28',0xAFD9:'2A',0xB7C3:'2E',0xB27E:'30',0xC0D0:'48',0xBA6A:'54',0xC981:'58',0xCDBC:'5A',0xCC31:'5C',0xCAC4:'5E',0xD8B8:'6E',0xF7FF:'70',0xFBE4:'7E',0xFBD6:'80'}
live={}; H=collections.defaultdict(lambda:{'n':0,'birth':collections.Counter(),'v':collections.Counter(),'life':collections.Counter(),'f':[],'hs':collections.Counter(),'hpmin':1<<20,'dmg':0})
NAV=sys.argv[3]=='NAV' or sys.argv[3].startswith('GOTO'); C=[['RIGHT','UP','B'],['RIGHT','DOWN'],['RIGHT'],['RIGHT','UP']]; cur=['RIGHT']
GOTO=[int(v) for v in sys.argv[3].split(':')[1:]] if sys.argv[3].startswith('GOTO') else None
if GOTO: C=[['RIGHT'],['RIGHT','B'],['LEFT'],['LEFT','B'],['DOWN','B'],['DOWN'],['B'],['RIGHT','UP','B']]
def score():
    r=e.ram()[0x7e0000]
    if not GOTO: return s16(rd(r,0x14CA+0x22)) if rd(r,0x14CA) else -999
    return -(abs(rd(r,0x19CC)+rd(r,0x14CA+0x22)-GOTO[0])+abs(rd(r,0x19CE)+rd(r,0x14CA+0x26)-GOTO[1]))
def hpw(): e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
for f in range(N):
    if NAV and f%10==0:
        base=e.save(); best=None
        for c in C:
            e.load(base)
            for i in range(60): hpw(); e.step(c)
            sc=score()
            if best is None or sc>best[0]: best=(sc,c)
        e.load(base); cur=best[1]
    hpw()
    e.step(cur if NAV else pat[(f//per)%len(pat)]); r=e.ram()[0x7e0000]
    seen=set()
    for s in range(0x600,0x1A00,2):
        if rd(r,s+2) not in (0x8283,0x8483) or s==0x14CA: continue
        h=rd(r,s)
        if h==0: continue
        seen.add(s)
        x=s16(rd(r,s+0x22))+r[s+0x21]/256; y=s16(rd(r,s+0x26))+r[s+0x25]/256
        o=live.get(s)
        if o is None:
            o={'h':h|(r[s+3]<<16) if False else h,'age':0,'x':x,'y':y}; live[s]=o; d=H[h]; d['n']+=1; d.setdefault('bank',collections.Counter())[r[s+3]]+=1; d['birth'][(s16(rd(r,s+0x0A)),rd(r,s+8))]+=1; d['f'].append(f)
        else:
            o['age']+=1; dx,dy=x-o['x'],y-o['y']; d=H[o['h']]
            if abs(dx)<20 and abs(dy)<20: d['v'][(round(dx,4),round(dy,4))]+=1
            o['x'],o['y']=x,y; d['hs'][h]+=1; d['hpmin']=min(d['hpmin'],s16(rd(r,s+0x0A)))
    for s in list(live):
        if s not in seen: H[live[s]['h']]['life'][live[s]['age']]+=1; live.pop(s)
if any(a.startswith('--save=') for a in sys.argv): open(S+[a[7:] for a in sys.argv if a.startswith('--save=')][0],'wb').write(e.save())
print('==',st,N,sys.argv[3],'終わりのカメラ',rd(r,0x19CC),rd(r,0x1BC))
for h,d in sorted(H.items()):
    tag=WANT.get(h,'')
    if not tag and '--all' not in sys.argv: continue
    print('bank=%s'%dict(d.get('bank',{})),end=' '); print('$%04X 種類%s n=%d 出た瞬間(耐久,箱)=%s 耐久の最小=%s 出たf=%s'%(h,tag,d['n'],d['birth'].most_common(3),d['hpmin'],d['f'][:5]))
    print('    動き=%s 処理=%s 命=%s'%(d['v'].most_common(5),['$%04X'%k for k,_ in d['hs'].most_common(5)],d['life'].most_common(4)))
