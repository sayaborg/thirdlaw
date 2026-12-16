from s3obs3 import *
import bg, os
OUT='/home/claude/thirdlaw/assets/original/bg'; os.makedirs(OUT,exist_ok=True)
def hold(n):
    r=R(); X,Y=ppos(r)
    for f in range(n):
        r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); w16(0x14ec,X-cx); w16(0x14f0,Y-cy); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256); e.step([])
J=[('s1_start','st_v2.bin',0),('s1_boss','st_boss_real.bin',0),('s2_pod','st_stage2.bin',0),('s2_fly','st_stage2_fly.bin',0),('s2_inside','st_s2_inside.bin',0),('s2_boss','st_s2_bossarea.bin',400),
   ('s3_out','st_sc02_15.bin',0),('s3_in','st_s3_in.bin',0),('s3_laser','st_s3_room.bin',112),('s3_missile','st_s3_corr.bin',150),('s3_carrier','st_s3_boss.bin',0)]
for name,st,n in J:
    e.load(open(st,'rb').read())
    if n: hold(n)
    s=e.save(); R_,mode=bg.regs(bg.blocks(s)['PPU'])
    e.img().convert('RGB').save('/tmp/bgd_%s_screen.png'%name)
    info=[]
    for l,bpp in ((1,4),(2,2)):
        img,pri,r,mode,cg=bg.bgmap(s,l,bpp); a=(img[...,3]>0).mean()
        Image.fromarray(img).save('%s/%s_bg%d.png'%(OUT,name,l+1)); info.append('BG%d %s 塗り %.0f%% スクロール(%d,%d)'%(l+1,img.shape[1::-1],a*100,r['h'],r['v']))
    print(name,'mode',mode,info)
