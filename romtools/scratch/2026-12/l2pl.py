import struct,sys,json,numpy as np,glob,os
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
MIS={1:('4','l2_m1_play.st'),2:('5','l2_try_m2.st'),3:('7','l2_go_m3.st'),4:('8','l2_try_m4.st'),5:('9','l2_try_m5.st'),6:('A','l2_try_m6.st'),7:('B','l2_go_m7.st')}
e=Sat(); e.run(2); out={}
disc={}
for f in glob.glob('/home/claude/work/l2/disc/*/*')+glob.glob('/home/claude/work/l2/disc/*.BIN'):
    if os.path.isfile(f): disc[f[len('/home/claude/work/l2/disc/'):]]=open(f,'rb').read()
for m,(n,st) in MIS.items():
    e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
    r=np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes(); H=0x100000
    open('/tmp/l2ram_m%d.bin'%m,'wb').write(r)
    p=struct.unpack('>I',r[H+0x2F95C:H+0x2F960])[0]; o=p&0xFFFFF; d=r
    for _ in range(2000):
        b=struct.unpack('>H',d[o+4:o+6])[0]
        if b==0 or b>0x2000: break
        o-=b
    G=[]; first=o
    for _ in range(2000):
        x,b,f=struct.unpack('>IHH',d[o:o+8]); recs=[]; k=o+8
        while d[k]!=0 and k<o+8+16*64:
            t=struct.unpack('>b',d[k:k+1])[0]; c=d[k+1]; pp,s0,s1=struct.unpack('>HHH',d[k+2:k+8]); xx,yy=struct.unpack('>ii',d[k+8:k+16])
            recs.append(dict(t=t,c=c,p=pp,s0=s0,s1=s1,x=xx/16,y=yy/16)); k+=16
        G.append(dict(addr='%X'%(0x00200000+o),key=x,back=b,fwd=f,recs=recs))
        if f==0 or x>=0x7FFFFFFF: break
        o+=f
    out[m]=G
    src=[k for k,v in disc.items() if v.find(r[first+8:first+56])>=0]
    hdr=struct.unpack('>24I',r[H+0xA0000:H+0xA0060])
    print('M%d ptr %X first %X groups %d recs %d src %s'%(m,p,0x200000+first,len(G),sum(len(g['recs']) for g in G),src))
    import collections
    c=collections.Counter(q['t'] for g in G for q in g['recs']); print('   types',sorted(c.items()),' keys',[g['key']//16 for g in G][:40])
    out['h%d'%m]=['%X'%x for x in hdr]
json.dump(out,open('/tmp/l2p/place.json','w'))
