import json, re, base64, io, math
from PIL import Image
J = json.loads('{"mech":"suit","torso":{"com":[14,13]},"leg":{"hip":[16.5,6],"knee":[5.5,15],"ank":[13.5,21],"sole":25,"heel":1,"toe":28,"footTop":21},"body":{"hip":[2,-13]},"depth":2}')
L = J['leg']
def segd(p,a,b):
    vx,vy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/((vx*vx+vy*vy) or 1)))
    return math.hypot(p[0]-a[0]-t*vx,p[1]-a[1]-t*vy)
def cut(path):
    im=Image.open(path).convert('RGBA'); out=[Image.new('RGBA',im.size,(0,0,0,0)) for _ in range(3)]
    for y in range(im.height):
        for x in range(im.width):
            p=im.getpixel((x,y))
            if not p[3]: continue
            q=(x+.5,y+.5); k=2 if y>=L['footTop'] else (0 if segd(q,L['hip'],L['knee'])<=segd(q,L['knee'],L['ank']) else 1)
            out[k].putpixel((x,y),p)
    return out
def b64(im):
    b=io.BytesIO(); im.save(b,'PNG'); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
page=open('page_v26.html').read()
m=re.search(r'const ART = (\{.*?\});', page); ART=json.loads(m.group(1))
for sfx,f in (('n','e10_leg.png'),('f','e10_legf.png')):
    t,s,ft=cut('/home/claude/romtools/'+f); ART['e10thigh'+sfx]=b64(t); ART['e10shin'+sfx]=b64(s); ART['e10foot'+sfx]=b64(ft)
page=page[:m.start(1)]+json.dumps(ART)+page[m.end(1):]
h,k,a=L['hip'],L['knee'],L['ank']; r1=math.atan2(k[0]-h[0],k[1]-h[1]); r2=math.atan2(a[0]-k[0],a[1]-k[1])
old_ik="a1 = beta + Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));"
assert old_ik in page; page=page.replace(old_ik, old_ik.replace('beta + Math.acos','beta - Math.acos'))
old="spr(IMG['e10foot' + k], ax_ + dz, ay_, 0, 5.5, 12.5, mir); spr(IMG['e10shin' + k], kx + dz, ky, a2 + 1.1659, 16, 8, mir); spr(IMG['e10thigh' + k], hj[0] + dz, hj[1], a1 - 1.3045, 5, 5, mir);"
assert old in page
new="spr(IMG['e10foot' + k], ax_ + dz, ay_, 0, %g, %g, mir); spr(IMG['e10shin' + k], kx + dz, ky, a2 - (%.4f), %g, %g, mir); spr(IMG['e10thigh' + k], hj[0] + dz, hj[1], a1 - (%.4f), %g, %g, mir);"%(a[0],a[1],r2,k[0],k[1],r1,h[0],h[1])
page=page.replace(old,new)
page=page.replace("関節（脚の絵の中）：股関節 (5,5)、膝 (16,8)、足首 (5.5,12.5)","逆関節（膝が後ろ）。関節（脚の絵の中、調整画面で決めた値）：股関節 (16.5,6)、膝 (5.5,15)、足首 (13.5,21)")
c=J['torso']['com']; assert "spr(IMG.e10torso, em.x, em.y, em.th * f2, 14, 13, mir)" in page
open('page_v27.html','w').write(page)
px=0.15; th=math.dist(h,k)*px; sh=math.dist(k,a)*px; ank=(L['sole']-a[1])*px
print('thigh %.3f shin %.3f ankle %.3f toe %.3f heel %.3f hip %s rest hipH %.3f'%(th,sh,ank,(L['toe']-a[0])*px,(a[0]-L['heel'])*px,[J['body']['hip'][0]*px,J['body']['hip'][1]*px],(L['sole']-h[1])*px))
