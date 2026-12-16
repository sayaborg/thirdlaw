from s3n import *
P={'40':(232,1120),'42':(120,1222),'44':(432,2096),'46':(376,696),'48':(1736,936),'4A':(456,152),'4C':(1640,2888),'4E':(1664,128),'50':(48,976),'52':(200,952)}
base=open('st_s3_in.bin','rb').read(); allims=[]
for kd,(ox,oy) in P.items():
    e.load(base); print('== 種類',kd,'配置',(ox,oy)); L=Log(); ims=[]
    x=ox-90 if ox>140 else ox+90
    hold(x,oy-10,200,log=L,shots=(66,ims)); allims+=ims[:3]
sheet(allims,'/tmp/s3o.png',cols=6,scale=1)
