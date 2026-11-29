from s3obs3 import *
import sys
k=sys.argv[1]; hs=set(int(x,16) for x in sys.argv[2].split(',')); n=int(sys.argv[3])
e.load(open('st_s3_k%s.bin'%k,'rb').read())
ims=obs(n=n,img=n//4,label=k,only=hs,every=int(sys.argv[4]) if len(sys.argv)>4 else 0,shotlimit=6)
sheet(ims[:4],'/tmp/s3k_%s.png'%k,cols=4,scale=1)
