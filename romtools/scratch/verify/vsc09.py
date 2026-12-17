# 場面 9 の敵 $82:CB84 を次の f まで当てる（検証 113）。横：vx←(vx+差/32)/2（$82:E6B2）、縦：地面でなければ vy += 0x0E00/65536（$84:BDF3）、台本は ＋2A（$82:9D4D）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read()); N=int(sys.argv[2])
c=collections.Counter(); jumps=[]; air=collections.Counter(); scr=[]; spd=collections.Counter(); hps=set()
def find(r): return [b for b in range(0x600,0x1A00,2) if rd(r,b+2)==0x8283 and rd(r,b)==0xCB84]
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]; bs=find(r0); st={b:(v32(r0,b,0x18),v32(r0,b,0x1C),s16(rd(r0,b+0x22)),s16(rd(r0,b+0x26)),rd(r0,b+0x32)) for b in bs}
    e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]
    for b,(vx,vy,x,y,p) in st.items():
        if rd(r,b)!=0xCB84: continue
        hps.add(rd(r,b+0x0A))
        tx=s16(rd(r,b+0x36)); nvx,nvy=v32(r,b,0x18),v32(r,b,0x1C)
        c['n']+=1
        if abs(nvx-(vx+(tx-x)/32)/2)<1/256: c['vx']+=1
        else: c['vx_ng']+=1
        if nvy==0: c['ground']+=1
        elif abs(nvy-(vy+0x0E00/65536))<1e-6: c['g']+=1
        elif nvy<vy-1: jumps.append((f,round(vy,3),round(nvy,3)))
        else: c['vy_ng']+=1; air[(round(vy,4),round(nvy,4))]+=1
        spd[round(abs(nvx),1)]+=1
        if rd(r,b+0x32)!=p: scr.append((f,'%04X'%rd(r,b+0x32),tx))
print(dict(c)); print('jumps',jumps[:10]); print('other vy',air.most_common(5)); print('script',scr[:12]); print('hp',sorted(hps)[:5],'|vx| top',spd.most_common(8))
