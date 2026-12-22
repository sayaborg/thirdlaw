# レイノス：前へ進んで撃つだけの遊びで、自機の耐久の減りを「爆発の点が箱の中」「敵の弾が消えた」に分けて数える（検証 322 章）。使い方：lyhurtby.py 状態 f数
import sys; sys.path.insert(0,'romtools')
from leynos_watch import emu,mem,w16,s32,D
s16=lambda v:v-65536 if v>32767 else v
e=emu(); e.load(open(D+sys.argv[1]+'.bin','rb').read()); e.run(1)
byte=lambda a,v:e.data.memory.assign(0xFF0000+a,'|u1',v&255); n={}; hp=16; byte(0xB044,16); pm=mem(e)
BOX=[]
for f in range(int(sys.argv[2])):
    k=(['RIGHT'] if f%240<150 else [])+(['A'] if f%6<3 else [])+(['B'] if f%200<30 else []); e.step(k); m=mem(e); h=int(m[0xB044])
    if h<hp:
        px,py=s16(w16(m,0xB03C)),s16(w16(m,0xB038)); c=set()
        for x in range(0xA950,0xB030,0x2C):
            if w16(m,x) in (0x7A30,0x7A24,0x7992,0x796C) and abs(s16(w16(m,x+0xC))-px)<=12 and abs(s16(w16(m,x+8))-py)<=16: c.add('爆発')
            elif x>=0xAE78 and w16(pm,x) and not w16(m,x): c.add('敵の弾が消えた')
        k='+'.join(sorted(c)) or 'ほか'; n[k]=n.get(k,0)+hp-h
    if h<hp or h<16: byte(0xB044,16)
    hp=16; pm=m
print(sys.argv[1],n)
