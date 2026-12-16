# レイノス2：敵の弾（＋04 が $06035374/$06035380）の 1 f ごとの動き。0 の f（処理落ち）と動いた f の量を数える
import sys,collections,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
OT=0x06018824; last={}; mv=collections.Counter(); zero=0; tot=0
def mem():
    b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]; H=lambda m,a: struct.unpack_from('>h',m,a-0x06000000)[0]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([]); m=mem(); now={}
    for k in range(113,300):
        b=OT+120*k
        if L(m,b+4) in (0x06035374,0x06035380):
            # 位置は自機からの相対なので、自機を動かさない（止まったまま）
            now[k]=(H(m,b+0x20),H(m,b+0x22),L(m,b))
    for k,(x,y,r) in now.items():
        if k in last and last[k][2]==r:
            d=round(((x-last[k][0])**2+(y-last[k][1])**2)**.5/16,2); tot+=1
            if d==0: zero+=1
            else: mv[d]+=1
    last=now
print('弾の f 数',tot,'動かない f',zero,'動いた f の量（多い順）',mv.most_common(8))
