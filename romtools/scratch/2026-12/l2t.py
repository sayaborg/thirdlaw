import sys,struct
n=sys.argv[1]; d=open('/home/claude/work/l2/disc/DIR01/DIR01_%s.BIN'%n,'rb').read()[4:]
B=0x060A0000
hdr=struct.unpack('>24I',d[:96]); print([hex(x) for x in hdr[8:]])
found=[]
for rs in range(4,34,2):
    for off in range(0,len(d)-rs*6,2):
        vals=[]; k=off
        while k+2<=len(d):
            v=struct.unpack('>H',d[k:k+2])[0]
            if vals and (v<vals[-1] or v-vals[-1]>3000): break
            if not (64<=v<=30000): break
            vals.append(v); k+=rs
        if len(vals)>=6 and vals[-1]-vals[0]>600 and len(set(vals))>=5:
            found.append((off,rs,len(vals),vals[:10]))
seen=set()
for off,rs,c,v in sorted(found,key=lambda t:-t[2]):
    key=(off%rs,rs,off//(rs*4))
    if any(abs(off-o)<rs*c and rs==r2 for o,r2 in seen): continue
    seen.add((off,rs)); print(hex(B+off),'rec',rs,'n',c,v)
    if len(seen)>25: break
