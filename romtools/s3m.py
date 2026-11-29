from s3fly import *
e.load(open('st_sc03_7.bin','rb').read())
e.run(4,['START']); e.run(40)
p0=ppos(R()); e.run(30,['RIGHT']); r=R(); print(p0,ppos(r),'%04X'%rd16(r,0x14ca),r[0x3ce])
e.img().save('/tmp/s3m.png')
e.load(open('st_sc03_7.bin','rb').read()); e.run(4,['START']); e.run(40); open('st_s3_in.bin','wb').write(e.save())
