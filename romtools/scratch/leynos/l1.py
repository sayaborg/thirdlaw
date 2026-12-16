from lu import *
e.load(open('st_boot_22.bin','rb').read()); e.run(30)
def words(swap):
    a=raw().astype(np.int32)
    return (a[1::2]<<8|a[0::2]) if swap else (a[0::2]<<8|a[1::2])
for swap in (0,1):
    e.load(open('st_boot_22.bin','rb').read()); e.run(30)
    S=[words(swap)]
    for k in range(6): e.run(8,['RIGHT']); S.append(words(swap))
    for k in range(6): e.run(8,['LEFT']); S.append(words(swap))
    S=np.array(S); d=np.diff(S,axis=0)
    up=(d[:6]>0).sum(0); dn=(d[6:]<0).sum(0)
    idx=np.where((up>=5)&(dn>=5))[0]
    print('swap',swap,'候補',len(idx)); 
    for i in idx[:14]: print('  $FF%04X'%(i*2), S[:,i].tolist())
e.img().save('/tmp/l1.png')
