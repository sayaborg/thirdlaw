# ガンハザードの敵が今使っている、弾の当たる箱（枠 ＋20）を、向き・旗と一緒に数える：ghboxes.py /tmp/状態.st 定義,定義… [f]。箱は［左, 幅, 上の端, 高さ, 札］（札 3 は弾を止める板）
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'), os.path.dirname(os.path.abspath(__file__))]
from ghplay import *
from collections import Counter
from gunhazard_dis import ROM
at=lambda a:ROM[a]|ROM[a+1]<<8
s=lambda a:(at(a)^0x8000)-0x8000
def dec(b):
    b+=0x20000;n=ROM[b]>>1 if ROM[b]&1 else 1
    return [[s(b+9*i+1),at(b+9*i+3),s(b+9*i+5),at(b+9*i+7),ROM[b+9*i+9]] for i in range(min(n,6))]
defs=[int(x,16) for x in sys.argv[2].split(',')];p=Play(sys.argv[1],'t');C=Counter();N=int(sys.argv[3]) if len(sys.argv)>3 else 900
for f in range(N):
    p.step(p.talk() or (['RIGHT'] if f%200<60 else []));p.put(0xE24,300);w=p.w()
    for a in range(0xE80,0x1340,0x40):
        D=u(w,a+0x30)
        if u(w,a) and D in defs: C[(D,u(w,a+0x20),'左' if u(w,a+0xA)&0x4000 else '右',u(w,a+0x1E))]+=1
for (D,b,k,fl),n in C.most_common(14): print(sys.argv[1][5:],'%04X'%D,'箱%04X'%b,k,'旗%04X'%fl,n,dec(b) if b>0x8000 else '')
