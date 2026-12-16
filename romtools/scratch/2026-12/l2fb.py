import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_body1_b.st','rb').read()); e.run(5)
print('FB7C0:',' '.join('%02X'%e.peek8(0x060FB7C0+i) for i in range(48)))
