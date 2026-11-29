from s3e import *
e.load(open('st_v2.bin','rb').read()); e.run(30); r=R(); print('stage1 grav %04X handler %04X'%(rd16(r,0x1958),rd16(r,0x14ca)))
b3=open('st_s3_in.bin','rb').read()
def clr(): pass
import s3e; s3e.clr=clr
e.load(b3); r=R(); print('s3 scene3 grav %04X'%rd16(r,0x1958), ppos(r) if 0 else (rd16(r,0x1bc)+rd16(r,0x14ec),rd16(r,0x1be)+rd16(r,0x14f0)))
run([([],30),(['RIGHT'],80),([],40)],'歩く',base=b3)
run([([],30),(['B'],3),([],90)],'B 短押し',base=b3)
run([([],30),(['B'],100),([],60)],'B 長押し',base=b3)
run([([],30),(['RIGHT','A'],80),([],40)],'ダッシュ',base=b3)
print('--- stage1 同じ操作'); b1=open('st_v2.bin','rb').read()
run([([],30),(['RIGHT'],80),([],40)],'歩く',base=b1)
run([([],30),(['B'],3),([],90)],'B 短押し',base=b1)
run([([],30),(['B'],100),([],60)],'B 長押し',base=b1)
run([([],30),(['RIGHT','A'],80),([],40)],'ダッシュ',base=b1)
