# 自機の弾（$112A〜$1286 の枠、処理 $82:9660）は敵の弾の枠の爆弾（$82:B8E3／B8F0）・ミサイル（$82:B8B4／B8C6）に当たるか：自機に撃たせ（Y）、毎 f 爆弾を自機の弾と同じ位置に置いて、爆弾の耐久と自機の弾の残りを見る。
# 比べとして、同じことを飛ぶ敵（$82:B7E3、敵の枠）にもする（検証 116）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v')
def run(target,st='st_sc07_23.bin'):
    e.load(open(D+st,'rb').read()); log=collections.Counter(); hp=[]
    for f in range(1400):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r=e.ram()[0x7e0000]
        bul=[b for b in range(0x112A,0x1286,0x3A) if rd(r,b)==0x9660]
        tg=[b for b in range(0x600,0x1A00,2) if rd(r,b+2)==0x8283 and rd(r,b) in target]
        if bul and tg:
            b,t=bul[0],tg[0]
            for o in (0x22,0x26): e.data.memory.assign(0x7E0000+t+o,'<u2',rd(r,b+o))
            log['重ねた f']+=1; hp.append(rd(r,t+0x0A))
        e.step(['Y'] if f%8<4 else [])
        r=e.ram()[0x7e0000]
        if bul and tg:
            if rd(r,bul[0])!=0x9660: log['自機の弾が消えた']+=1
            if rd(r,tg[0]) not in target: log['相手が消えた']+=1
    return dict(log), sorted(set(hp))[:6]
if len(sys.argv)>2:
    print(sys.argv[1], run(tuple(int(x,16) for x in sys.argv[2].split(',')), sys.argv[1])); sys.exit()
print('爆弾', run((0xB8E3,0xB8F0)))
print('ミサイル', run((0xB8B4,0xB8C6)))
print('飛ぶ敵', run((0xB7E3,)))
