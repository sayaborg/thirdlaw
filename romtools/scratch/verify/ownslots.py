# 自機の弾の枠の数（ヴァルケン $112A〜$1285、レイノス $ACC0〜$AE77）が、撃ち続けて何個まで埋まるか（検証 366 章）
# 使い方：python3 romtools/scratch/verify/ownslots.py v|l 状態 [f の数]
import sys,struct,collections; sys.path.insert(0,'romtools')
from emu import Emu
g,st=sys.argv[1:3]; N=int(sys.argv[3]) if len(sys.argv)>3 else 900
e=Emu(g); e.load(open('assets/original/romdata/states/'+('leynos/' if g=='l' else '')+st,'rb').read())
for key in ((['Y'],['X'],['B'],['A']) if g=='v' else (['A'],['B'],['C'])):
    e.load(open('assets/original/romdata/states/'+('leynos/' if g=='l' else '')+st,'rb').read()); C=collections.Counter()
    for f in range(N):
        if g=='v': e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        else: e.data.memory.assign(0xFFB044,'|u1',16)
        e.step(key+['UP'] if f%4<2 else ['UP'])
        if g=='v': r=e.ram()[0x7E0000]; C[sum(1 for i in range(6) if struct.unpack_from('<H',r,0x112A+0x3A*i)[0])]+=1
        else:
            b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; C[sum(1 for i in range(10) if struct.unpack_from('>H',b,0xACC0+0x2C*i)[0])]+=1
    print(g,st,key,'同時の数：f',sorted(C.items()))
