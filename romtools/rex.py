from extract_all import *
for nm in ('st_stage2_fly.bin','st_s2_inside.bin'):
    x=extract(open(nm,'rb').read()); im=Image.fromarray(x['img']); print(nm,im.size,im.mode,x['W'],x['H'],x['cam'])
    im.save('/tmp/map_%s.png'%nm[3:-4])
    bg=Image.new('RGB',im.size,(0,0,0)); bg.paste(im,(0,0),im)
    bg.crop((0,0,2304,480)).resize((1152,240)).save('/tmp/q_%s_a.png'%nm[3:-4]); bg.crop((2048,0,4096,480)).resize((1024,240)).save('/tmp/q_%s_b.png'%nm[3:-4]); bg.crop((3840,0,5888,480)).resize((1024,240)).save('/tmp/q_%s_c.png'%nm[3:-4])
