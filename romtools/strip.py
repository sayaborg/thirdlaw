import sys; from emu import *; from exp import *
def strip(e,script,every,name,cols=6,scale=1):
    ims=[];k=0
    for keys,n in script:
        for _ in range(n):
            e.step(keys); k+=1
            if k%every==0: ims.append(e.img())
    sheet(ims,cols,name,scale)
if __name__=='__main__':
    e,st=setup('v'); e.load(open('st_v2.bin','rb').read())
    strip(e,[(('RIGHT',),90),((),60),(('LEFT',),90),((),30)],15,'v_walk.png',6,0.75)
