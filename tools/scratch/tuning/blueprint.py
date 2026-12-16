from PIL import Image, ImageDraw, ImageFont
R='/home/claude/romtools/'
S=10                      # 絵の 1 px を 10 画素に（1 px = 15 cm → 1 m = 66.7 画素）
GX,GY=34,52               # 絵の座標での重心の x と地面の y
W,H=1500,700
def px(x_m,y_m): return (GX*S + x_m/0.15*S, GY*S - y_m/0.15*S)     # 機体の m 座標（x 前が正、y 地面から） → 画素
art=Image.new('RGBA',(80,60),(0,0,0,0))
def paste(name,ax_,ay_,pvx,pvy):
    im=Image.open(R+name).convert('RGBA'); art.alpha_composite(im,(int(round(GX+ax_-pvx)),int(round(GY-ay_-pvy))))
# 位置は絵の px（地面からの高さ）：股関節 22、重心 31、肩 35
paste('part_leg_far.png', +2, 22, 7.5, 2)       # 奥の脚（+2 px）
paste('part_torso.png', 0, 31, 14, 14)
paste('part_leg.png', -2, 22, 7.5, 2)            # 手前の脚（−2 px）
paste('part_arm.png', -2, 35, 6, 7)              # 腕（−2 px）
big=art.resize((80*S,60*S),Image.NEAREST)
img=Image.new('RGB',(W,H),(24,28,36)); d=ImageDraw.Draw(img,'RGBA')
# 方眼（1 m ごと）
for i in range(-4,9):
    x=px(i,0)[0]; d.line([(x,20),(x,GY*S+10)],fill=(60,70,90,255),width=1)
for j in range(0,8):
    y=px(0,j)[1]; d.line([(40,y),(80*S+40,y)],fill=(60,70,90,255),width=1)
img.paste(big,(0,0),big); d=ImageDraw.Draw(img,'RGBA')
F=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',20,index=0); Fs=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',16,index=0); Fb=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',22,index=0)
CY=(120,220,255,255); OR=(255,150,70,255); YL=(255,225,90,255); WH=(235,240,245,255); GR=(150,160,175,255); RD=(255,90,90,255)
gy=GY*S; d.line([(40,gy),(80*S+40,gy)],fill=WH,width=3)
def dot(p,c=CY,r=7): d.ellipse([p[0]-r,p[1]-r,p[0]+r,p[1]+r],outline=c,width=3)
def seg(a,b,c=CY,w=3): d.line([a,b],fill=c,width=w)
# 物理モデル
hip=px(0,3.3); knee=px(0.610,2.066); ank=px(0,0.675); com=px(0,4.65); sho=px(0,5.244); elb=px(0,5.244-0.9); hand=px(1.5,5.244-0.9); muz=px(3.63,5.244-0.6); gun0=px(0,5.244-0.6); noz=px(-0.4125,3.2475)
d.rectangle([px(-1.32,6.30),px(1.32,3.165)],outline=(120,220,255,150),width=2)
seg(hip,knee); seg(knee,ank); seg(ank,px(0,0)); seg(px(-0.825,0.03),px(1.425,0.03),CY,5)
seg(sho,elb,YL); seg(elb,hand,YL); seg(gun0,muz,YL,2)
for p in (hip,knee,ank): dot(p)
dot(sho,YL); dot(elb,YL,6); dot(hand,YL,4); dot(muz,YL,5)
d.ellipse([com[0]-11,com[1]-11,com[0]+11,com[1]+11],outline=WH,width=3); d.line([(com[0]-16,com[1]),(com[0]+16,com[1])],fill=WH,width=2); d.line([(com[0],com[1]-16),(com[0],com[1]+16)],fill=WH,width=2)
for wx in (-1.023,1.023):
    c=px(wx,0.12); d.ellipse([c[0]-9,c[1]-9,c[0]+9,c[1]+9],outline=GR,width=2)
# 噴射
d.rectangle([noz[0]-8,noz[1]-8,noz[0]+8,noz[1]+8],outline=OR,width=3)
import math
def ray(a,L,c,w): e=(noz[0]-L*math.sin(a),noz[1]+L*math.cos(a)); d.line([noz,e],fill=c,width=w); return e
a0=math.atan2(0.4125,1.4025); e=ray(a0,110,OR,5); ray(a0-0.35,110,(255,150,70,140),1); ray(a0+0.35,110,(255,150,70,140),1)
d.polygon([e,(e[0]+14,e[1]-10),(e[0]-2,e[1]-18)],fill=OR)
d.line([com,noz],fill=(255,150,70,170),width=1)
old=px(0,5.244-0.528); d.line([(old[0]-10,old[1]-10),(old[0]+10,old[1]+10)],fill=RD,width=3); d.line([(old[0]-10,old[1]+10),(old[0]+10,old[1]-10)],fill=RD,width=3)
# 高さの目盛り
for h,t in ((6.30,'6.30 m 上端'),(5.244,'5.24 m 肩'),(4.65,'4.65 m 重心'),(3.30,'3.30 m 股関節'),(2.066,'2.07 m 膝'),(0.675,'0.68 m 足首'),(0,'0 m 地面')):
    y=px(0,h)[1]; d.line([(8,y),(34,y)],fill=WH,width=2); d.text((40,y-24 if h>0 else y+4),t,font=Fs,fill=WH)
# 右側の説明
X=860; y=24
d.text((X,y),'試作10の機体：物理モデルと原作の絵',font=Fb,fill=WH); y+=44
rows=[(CY,'水色','脚の関節と骨：股関節 → 膝 → 足首 → 足裏（かかと 0.83 m／つま先 1.43 m）'),
(CY,'水色の枠','胴体の当たりの箱 2.64 × 3.14 m（剛体、質量 5240 kg、慣性 9130 kg·m²）'),
(WH,'白の十字','重心（地面から 4.65 m）'),
(YL,'黄色','腕：肩 → 肘（上腕 0.90 m）→ 手（前腕 1.5 m）。細い線は砲身の軸（肩の 0.60 m 下、銃口まで 3.63 m）'),
(RD,'赤の×','試作09までの肘の位置（上腕 0.53 m。短すぎた）'),
(OR,'橙','噴射口（重心の後ろ 0.41 m・下 1.40 m）と炎の向き。推力 77 kN、首振り ±20°'),
(GR,'灰色の丸','車輪（ローラー時、前後 ±1.02 m）')]
for c,k,t in rows:
    d.rectangle([X,y+6,X+18,y+22],fill=c); d.text((X+28,y),k,font=F,fill=c); y+=28
    # 折り返し
    line=''
    for ch in t:
        if d.textlength(line+ch,font=Fs)>W-X-40: d.text((X+28,y),line,font=Fs,fill=WH); y+=22; line=''
        line+=ch
    d.text((X+28,y),line,font=Fs,fill=WH); y+=34
for t in ('1 px = 15 cm、方眼は 1 m。','絵は原作の姿勢のまま：胴体は重心、腕は肩、脚は股関節に合わせて置いた。','手前の脚と腕は 2 px 左、奥の脚は 2 px 右（擬似3Dの描画の規則）。'):
    d.text((X,y+6),t,font=Fs,fill=GR); y+=24
img.save('blueprint_proto10.png'); print(img.size)
