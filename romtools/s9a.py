from sv import *
ims=[]; e.load(open('st_sc09_idle.bin','rb').read())
survey(6000,'場面 9：何もしない',ims,'a',stopsc=False,every=500); sheet(ims,'/tmp/s9a.png',cols=10,scale=0.5); open('st_sc09_late.bin','wb').write(e.save())
