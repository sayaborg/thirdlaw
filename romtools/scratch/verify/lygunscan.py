"""検証 343：レイノス。砲の向きを決める・回す・撃つ道具を呼ぶ所を全部拾う（ROM を読むだけ）。"""
import sys,struct; sys.path[:0]=['romtools','romtools/scratch/verify']
import emu
r=open(emu.ROM['l'] if isinstance(emu.ROM,dict) else emu.ROM,'rb').read()
T={0x70E8:'1段回す',0xD936:'16方位',0xD218:'ねらう弾',0x6A18:'ずれを足す'}
o={t:[] for t in T}
for i in range(0x200,0x20000,2):
    w=struct.unpack_from('>H',r,i)[0]
    if w in(0x4EB9,0x4EF9): t=struct.unpack_from('>I',r,i+2)[0]
    elif w in(0x4EB8,0x4EF8): t=struct.unpack_from('>H',r,i+2)[0]
    elif w in(0x4EBA,0x4EFA,0x6100,0x6000): t=i+2+struct.unpack_from('>h',r,i+2)[0]
    elif w>>8==0x61 and w&255: t=i+2+((w&255)^128)-128
    else: continue
    if t in o: o[t].append('%X'%i)
for t in T: print('%X'%t,T[t],o[t])
