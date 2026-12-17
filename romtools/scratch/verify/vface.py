# 自機の向き $14D8 の値：右を押したとき・左を押したとき（検証 156）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v')
for st in ('st_bot_4800.bin','st_sc06_play.bin' if False else 'st_bot_4800.bin'):
  for k in (['RIGHT'],['LEFT']):
    e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+st,'rb').read())
    for f in range(60): e.step(k)
    r=e.ram()[0x7e0000]; print(st,k,'$14D8 =',hex(rd(r,0x14D8)),'自機の画面の横',rd(r,0x14EC))
  break
