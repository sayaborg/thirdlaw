# レイノス2：敵の弾の傷を実機で。自機の耐久（$060189A8）を毎 f 700 に戻し、減った f に消えた敵の弾（＋04＝$06035374/$06035380）の記録と、出てからの f 数を並べる。
import sys,struct,collections,re; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
N=int(sys.argv[2]); keys=[k for k in (sys.argv[3] if len(sys.argv)>3 else '').split('+') if k]
def mem():
    b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]
src=open('/home/user/thirdlaw/src/vscene.js').read(); L2B={k:eval(v) for k,v in re.findall(r"'(0603[0-9A-F]{4})': (\[\d+, \d+, \[\d+, \d+, \d+\]\])",src[src.index('const L2B'):src.index('const L2COL')])}
born={}; prev={}; R=collections.Counter()
for f in range(N):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); st14=e.peek8(0x060189A8-64+14); e.step(keys); m=mem()
    cur={}
    for k in range(113,300):
        b=OT+120*k
        if L(m,b+4) in (0x06035374,0x06035380):
            rec=L(m,b); cur[k]=rec
            if prev.get(k)!=rec: born[k]=f
    hp=struct.unpack_from('>h',m,0x060189A8-0x06000000)[0]
    if hp<700:
        gone=[(prev[k],f-born.get(k,f)) for k in prev if k not in cur or cur[k]!=prev[k]]
        if len(gone)==1:
            rec,age=gone[0]; t=L2B.get('%08X'%rec)
            want=None
            if t: want=t[2][0] if age<=t[0] else t[2][1] if age<=t[1] else t[2][2]
            R[('%08X'%rec,700-hp,want, 'near' if t and age<=t[0] else 'mid' if t and age<=t[1] else 'far',st14)]+=1
    prev=cur
for k,n in R.most_common(): print(sys.argv[1],sys.argv[3] if len(sys.argv)>3 else '止まる','記録 %s 傷 %d 試作の表 %s（%s） 自機の状態 %d 回 %d'%(k[0],k[1],k[2],k[3],k[4],n))
