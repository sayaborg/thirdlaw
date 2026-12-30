"""ガンハザード 面 7-2：攻撃ヘリ B6D8 の弾の出る所・速さ・砲の向きと、姿ごとの状態 /tmp/ghjet_<絵>.st（gunhazard_arms.py が使う）。先に ghrail.py"""
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')]
from ghplay import *
p=Play('/tmp/ghrail_1.st','t');p.save=lambda *a:None;got={};old=set()
for f in range(1500):
    p.step(p.talk() or (['RIGHT'] if f//200%2 else ['LEFT']));p.put(0xE24,300);w=p.w();now={b for b in range(0x800,0xE00,0x40) if u(w,b)}
    for a in range(0xE80,0x1340,0x40):
        if u(w,a) and u(w,a+0x30)==0xB6D8:
            p.put(a+0x24,500);k=u(w,a+8);x=two(w,a+0x16)
            for b in now-old:
                dx,dy=two(w,b+0x16)-x,two(w,b+0x1A)-two(w,a+0x1A)
                if abs(dx)<50 and abs(dy)<50: print(f,'弾',dx,dy,'%.2f %.2f'%(four(w,b+0xC),four(w,b+0x10)),'砲%02X'%w[a+0x37],'左' if u(w,a+0xA)&0x4000 else '右')
            if k and 60<x<196 and k not in got: got[k]=f;open('/tmp/ghjet_%04X.st'%k,'wb').write(p.e.save());print('絵 %04X'%k,x,two(w,a+0x1A))
    old=now
