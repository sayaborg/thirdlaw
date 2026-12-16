import os; os.environ['SCENE']='4'
from s3obs3 import *
e.load(open('st_s4_at_1112_1656.bin','rb').read())
ims=obs(n=420,every=60,img=30,label='種類 56（1112,1656）と大型機',god=True,shotlimit=40)
sheet(ims,'/tmp/s4f.png',cols=7,scale=1)
