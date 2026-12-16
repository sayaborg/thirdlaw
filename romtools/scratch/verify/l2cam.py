# レイノス2：カメラの物 $06018A04 の倍率（r11+8）・自機を置く所（r11+10・12）・目標（$060202F0〜）を状態ごとに読む。検証 28 章。
# 使い方：python3 romtools/scratch/verify/l2cam.py 状態名 ...（/home/claude/rom/saturn_save/ の .st）
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2)
S=lambda a:(lambda v:v-65536 if v>32767 else v)(e.peek16(a))
C=0x06018A04+8
for st in sys.argv[1:]:
  e.load(open('/home/claude/rom/saturn_save/'+st+'.st','rb').read()); e.run(2)
  print(st,'z',S(C+8),'lx',S(C+10)/16,'ly',S(C+12)/16,'r3',S(C+14),'zt',S(0x060202F8),'xt',S(0x060202F0)/16,'step',S(0x060202F2))
  e.img().save('/tmp/zoom_'+st+'.png')
