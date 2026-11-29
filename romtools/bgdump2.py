from s3obs3 import *
import bg, io, sys
from bgdump import hold, OUT
def dump(name):
    s=e.save(); img,pri,r,mode,cg=bg.bgmap(s,1,4); a=(img[...,3]>0).mean(); return img,a
best=None
e.load(open('st_s3_corr.bin','rb').read()); hold(120)
for t in range(16):
    hold(8); img,a=dump('m')
    if best is None or a>best[1]: best=(img,a,t)
Image.fromarray(best[0]).save(OUT+'/s3_missile_bg2.png'); print('ミサイル 塗り %.1f%% t=%d'%(best[1]*100,best[2]))
e.load(open('st_s3_boss.bin','rb').read())
old=sys.stdout; sys.stdout=io.StringIO(); goto((1690,2850)); sys.stdout=old
best=None
for t in range(20):
    hold(6); img,a=dump('c')
    if best is None or a>best[1]: best=(img,a,t); scr=e.img().convert('RGB')
Image.fromarray(best[0]).save(OUT+'/s3_carrier_bg2.png'); scr.save('/tmp/carrier_scr.png'); print('大型機 塗り %.1f%% t=%d'%(best[1]*100,best[2]))
