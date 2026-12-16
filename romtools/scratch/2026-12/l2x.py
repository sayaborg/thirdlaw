import glob,os
files={os.path.basename(f):open(f,'rb').read() for f in sorted(glob.glob('/home/claude/work/l2/disc/DIR01/*.BIN'))}
for m in (2,3,4,5,6,7):
    r=open('/tmp/l2ram_m%d.bin'%m,'rb').read()
    for n in ('DIR01_0.BIN','DIR01_1.BIN','DIR01_2.BIN','DIR01_3.BIN','DIR01_6.BIN'):
        d=files[n]
        for off in (4,0x400,0x1000,0x4000):
            k=r.find(d[off:off+48])
            if k>=0: print('M%d %s file+%X at ram %X (base %X)'%(m,n,off,k,k-off)); break
