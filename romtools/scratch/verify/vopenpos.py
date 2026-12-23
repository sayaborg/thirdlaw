# ヴァルケン場面 0 の始まり：自機の処理・場所・カメラ・場面の時計を 24 f ごとに書く（検証 433 章）。使い方：python3 -W ignore romtools/scratch/verify/vopenpos.py st_s0_open.bin（リポジトリの頭で）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1],'rb').read()); g=lambda m,a: struct.unpack_from('<h',m,a)[0]; t=None
for i in range(4000):
    e.step((['START'] if i%60<3 and t is None else [])+(['Y'] if t is not None and i%20<4 else [])); m=bytes(e.ram()[0x7E0000]); h=g(m,0x14CA)&0xFFFF
    if t is None and h==0x8A92: t=i; print('始まり',i,'場面',g(m,0x19D0))
    if t is not None:
        k=i-t
        if k%24==0: print(k,'%04X'%h,'自機',g(m,0x14EC)+0,g(m,0x14F0),'カメラ',g(m,0x19CC),g(m,0x19CE),'時計',g(m,0x19C2),end=' | ')
        if k>1100: break
print('終', i, '%04X'%h)
