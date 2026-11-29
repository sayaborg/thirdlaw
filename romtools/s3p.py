from s3obs3 import *
import sys
name=sys.argv[1]; gx,gy=int(sys.argv[2]),int(sys.argv[3]); only=set(int(x,16) for x in sys.argv[4].split(',')) if len(sys.argv)>4 and sys.argv[4]!='-' else None
n=int(sys.argv[5]) if len(sys.argv)>5 else 360
st=sys.argv[6] if len(sys.argv)>6 else 'st_s3_in.bin'
e.load(open(st,'rb').read())
goto((gx,gy))
open('st_s3_at_%s.bin'%name,'wb').write(e.save())
ims=obs(n=n,img=max(1,n//8),label=name,only=only,every=int(sys.argv[7]) if len(sys.argv)>7 else 60,shotlimit=8)
sheet(ims,'/tmp/s3_%s.png'%name,cols=4,scale=1)
