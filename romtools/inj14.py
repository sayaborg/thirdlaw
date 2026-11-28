from inject import *
e.load(open('st_v2.bin','rb').read()); e.run(20); r=R(); assert rd16(r,0x1578)==0
inject(0x1578,0x9a26,128,100,{})
out=[]
for f in range(40):
    e.step([]); 
    if f in (6,12,20,30): out.append((sprites_only(),e.img().convert('RGB')))
r=R(); print('emitter',hex(rd16(r,0x1578)),rd16(r,0x1578+0x22),rd16(r,0x1578+0x26))
n=0
for s in range(0x088e,0x1008,0x3a):
    if rd16(r,s): 
        n+=1
        if n<4: print(hex(s),hex(rd16(r,s)),'x',rd16(r,s+0x22),'y',rd16(r,s+0x26),'vx',hex(rd16(r,s+0x1a)),hex(rd16(r,s+0x18)),'t',rd16(r,s+0x12))
print('particles',n)
S=Image.new('RGB',(256*4,224*2),(50,30,70))
for i,(sp,sc) in enumerate(out): S.paste(sc,(i*256,0)); S.paste(sp,(i*256,224),sp)
S=S.resize((S.width*1,S.height*1)); S.save('/tmp/inj14.png')
