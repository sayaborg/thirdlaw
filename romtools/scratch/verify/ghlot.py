"""ガンハザード：湧く敵が出る間を測る：ghlot.py 1-3 700 AF46,AECA（面・画面の左端を止める所・数える敵の定義）。出た敵は 6 f 後に耐久を 0 にする。結果 [f, 定義, 横, 縦, 前の敵が消えてからの f]"""
import sys; sys.path[:0]=[__file__.rsplit('/', 3)[0]]
import gunhazard as H
g=H.Game(); st=sys.argv[1]; want=int(sys.argv[2]); foes=[int(q,16) for q in sys.argv[3].split(',')]
g.start(1,st); e=g.e
u=lambda w,a:int(w[a])|int(w[a+1])<<8
f=0; free=None; old=set(); age={}; seen=0; out=[]
while f<9000 and seen<14:
    w=e.ram()[0x7E0000]; cam=u(w,0x89)
    e.step(['RIGHT','Y'] if cam<want and f%40<34 else (['RIGHT','B'] if cam<want else [])); f+=1
    w=e.ram()[0x7E0000]
    e_hp=0
    al=[a for a in range(0xE80,0x1340,0x40) if u(w,a) and u(w,a+0x30) in foes]
    if f%500==0: print(f,'cam',cam,[hex(u(w,a+0x30)) for a in range(0xE00,0x1340,0x40) if u(w,a)], 'spawner', w[0x1300:0x1340].hex(' ') if f%2000==0 else '',flush=True)
    ids={a for a in al}
    if cam>=want:
        new=ids-old
        for a in new:
            x=u(w,a+0x16); out.append((f,'%X'%u(w,a+0x30),x if x<32768 else x-65536,u(w,a+0x1A),None if free is None else f-free)); seen+=1
        if old-ids: free=f
        for a in ids:
            if new: age[a]=f
            if f-age.get(a,f)>=6 and u(w,a+0x24)<9000: e.data.memory.assign(0x7E0000+a+0x24,'<u2',0)
            age.setdefault(a,f)
        old=ids
        for a in list(age):
            if a not in ids: del age[a]
    e.data.memory.assign(0x7E0E24,'<u2',200)
print(sys.argv[1:],out)
