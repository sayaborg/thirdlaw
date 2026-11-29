# 画面に出ている物を、自機の色の組を除いて丸ごと切り出す（大きい物・光の柱など）
from s3obs3 import *
from snesgfx import parse2, render2, obj_list
import io, sys, os
from bgdump_fn import hold
OUT='/home/claude/thirdlaw/assets/original/frames/big'; os.makedirs(OUT,exist_ok=True)
def pals(region=None):
    P=parse2(e.save()); return P,[o for o in obj_list(P,3) if ((o['y']+1)&0xff)<224 and -32<o['x']<256]
def grab(name,keep,W=256):
    P=parse2(e.save()); im=render2(P,3,0x4000,sel=keep); a=im[...,3]>0
    if not a.any(): print(name,'なし'); return
    ys,xs=np.nonzero(a); c=Image.fromarray(im[ys.min():ys.max()+1,xs.min():xs.max()+1]); c.save('%s/%s.png'%(OUT,name)); print(name,c.size)
def quiet(fn,*a):
    old=sys.stdout; sys.stdout=io.StringIO()
    try: fn(*a)
    finally: sys.stdout=old
# 自機の色の組
e.load(open('st_s3_room_clear2.bin','rb').read()); hold(4); P,L=pals(); ppal=set(o['pal'] for o in L); print('自機の色の組',ppal,len(L))
# レーザー
e.load(open('st_s3_room.bin','rb').read()); hold(60)
r=R(); px=s16(rd16(r,0x14ec))
for t,n in ((60,'s3_laser_warn'),(60,'s3_laser_on')):
    hold(t); P,L=pals(); print(n,'色の組',sorted(set(o['pal'] for o in L)))
    grab(n,lambda o:o['pal'] not in ppal)
# 大型機
e.load(open('st_s3_boss.bin','rb').read()); quiet(goto,(1700,2850)); hold(3)
P,L=pals(); print('大型機の場面 色の組',sorted(set(o['pal'] for o in L)))
grab('s3_carrier',lambda o:o['pal'] not in ppal)
e.img().convert('RGB').save('/tmp/tg_scr.png')
