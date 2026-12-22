from PIL import Image, ImageDraw, ImageFont
import random
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; R='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def wood(w,h,base,seed):
    random.seed(seed);im=Image.new('RGB',(w,h),base);d=ImageDraw.Draw(im)
    for y in range(0,h,3):
        c=tuple(max(0,min(255,v+random.randint(-14,10))) for v in base);d.line([(0,y),(w,y+random.randint(-2,2))],fill=c,width=2)
    return im
def centred(d,y,t,f,fill,w):
    tw=d.textlength(t,font=f);d.text(((w-tw)/2,y),t,font=f,fill=fill)
# The signs with the Sama name (entrance, wall, plunge, check-in, welcome board) are drawn by make-signs.cjs
random.seed(2)
# Interpretation board 0.9 x 0.6 -> 540x360
im=Image.new('RGB',(540,360),(232,236,226));d=ImageDraw.Draw(im)
d.rectangle([0,0,540,70],fill=(46,82,58))
d.text((22,14),"Bennett's Patch",font=ImageFont.truetype(B,36),fill=(245,245,238))
d.rectangle([22,90,262,250],fill=(120,160,110));d.ellipse([60,120,150,210],fill=(70,110,70));d.ellipse([140,140,240,230],fill=(90,130,80))
d.rectangle([22,90,262,250],outline=(46,82,58),width=3)
f=ImageFont.truetype(R,15)
for i in range(9):d.rectangle([282,92+i*18,282+random.randint(150,236),102+i*18],fill=(150,156,146))
for i in range(4):d.rectangle([22,268+i*18,22+random.randint(380,496),278+i*18],fill=(150,156,146))
im.save('tex/infoboard.jpg',quality=82)

# ---- Food area and check-in desk. Every name here is invented for the model.
SB='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
F=lambda p,s:ImageFont.truetype(p,s)
def bean(d,x,y,r,fill,bg):
    d.ellipse([x-r*.68,y-r,x+r*.68,y+r],fill=fill);d.line([(x+r*.18,y-r*.86),(x-r*.16,y-r*.2),(x+r*.16,y+r*.25),(x-r*.18,y+r*.86)],fill=bg,width=max(3,int(r*.16)),joint='curve')
# Coffee truck name panel 2.2 x 0.36 -> 880x144, on the truck's lower colour
bg=(38,72,66);ink=(242,232,208)
im=Image.new('RGB',(880,144),bg);d=ImageDraw.Draw(im);centred(d,20,'Heron & Bean',F(SB,72),ink,880);centred(d,106,'COFFEE  ·  HOT CHOCOLATE  ·  CAKE',F(B,20),(214,178,120),880)
bean(d,92,68,40,(214,178,120),bg);bean(d,788,68,40,(214,178,120),bg);im.save('tex/name_coffee.jpg',quality=84)
# Taco trailer name panel 2.0 x 0.36 -> 800x144
bg=(186,78,46);im=Image.new('RGB',(800,144),bg);d=ImageDraw.Draw(im);centred(d,16,'TACO OTTER',F(B,72),(252,236,200),800);centred(d,106,'FRESH TORTILLAS  ·  SLOW COOKED FILLINGS',F(B,18),(248,200,84),800)
for x in (52,748):
    d.pieslice([x-38,38,x+38,114],180,360,fill=(248,200,84));[d.ellipse([x-34+i*17-8,60,x-34+i*17+10,78],fill=c) for i,c in enumerate([(104,150,60),(214,60,44),(252,236,200),(104,150,60),(214,60,44)])];d.pieslice([x-38,46,x+38,122],180,360,fill=(240,186,70))
im.save('tex/name_taco.jpg',quality=84)
# Chalk menus
def chalk(w,h,title,rows,path,note=None,seed=5):
    random.seed(seed);im=Image.new('RGB',(w,h),(38,40,40));d=ImageDraw.Draw(im)
    for _ in range(70):
        x,y=random.randint(0,w),random.randint(0,h);v=random.randint(41,49);d.line([(x,y),(x+random.randint(30,120),y+random.randint(-14,14))],fill=(v,v+1,v+1),width=random.randint(4,14))
    k=h/600;centred(d,int(30*k),title,F(SB,int(50*k)),(240,236,224),w);d.line([(w*.2,102*k),(w*.8,102*k)],fill=(222,176,110),width=3)
    y=130*k;step=(h-y-(80*k if note else 24*k))/len(rows)
    for a,b in rows:
        f=F(R,int(30*k));d.text((w*.09,y),a,font=f,fill=(232,230,220));tw=d.textlength(b,font=f);d.text((w*.91-tw,y),b,font=f,fill=(236,196,132));y+=step
    if note:centred(d,h-int(62*k),note,F(B,int(24*k)),(160,196,160),w)
    im.save(path,quality=80)
chalk(400,600,'Today',[('Coffee',''),('Hot chocolate',''),('Chai',''),('Tacos',''),('Soup',''),('Cake','')],'tex/menu_board.jpg','after your sauna')
chalk(420,300,'Coffee',[('Flat white',''),('Latte',''),('Mocha',''),('Tea','')],'tex/menu_coffee.jpg')
chalk(420,300,'Tacos',[('Mushroom',''),('Chicken',''),('Bean',''),('Fish','')],'tex/menu_taco.jpg')
# Bin label 0.3 x 0.15
im=Image.new('RGB',(240,120),(52,92,70));d=ImageDraw.Draw(im);centred(d,20,'RECYCLING',F(B,32),(244,244,236),240);centred(d,68,'and litter',F(R,26),(222,230,220),240);im.save('tex/bin.jpg',quality=80)
# The Vision's coffee and taco stand: one name board 2.98 x 0.355 -> 1192x142, and a tall menu 0.22 x 0.58 -> 176x464 by each hatch
bg=(38,72,63);im=Image.new('RGB',(1192,142),bg);d=ImageDraw.Draw(im);d.rectangle([5,5,1186,136],outline=(214,178,120),width=3)
centred(d,14,'Otter & Bean',F(SB,66),(244,238,220),1192);centred(d,99,'COFFEE  ·  TACOS  ·  CAKE',F(B,25),(248,200,84),1192)
bean(d,300,60,34,(214,178,120),bg);bean(d,892,60,34,(214,178,120),bg);im.save('tex/name_stand.jpg',quality=86)
for k,t,l in (('coffee','Coffee',('Flat white','Latte','Mocha','Tea','Cake')),('taco','Tacos',('Mushroom','Chicken','Bean','Fish','Soup'))):
    im=Image.new('RGB',(176,464),(38,42,40));d=ImageDraw.Draw(im);d.rectangle([4,4,171,459],outline=(150,112,72),width=4);centred(d,26,t,F(SB,40),(248,214,130),176);d.line([(30,88),(146,88)],fill=(230,230,220),width=2)
    for i,x in enumerate(l):centred(d,116+i*64,x,F(R,25),(236,236,226),176)
    im.save(f'tex/menu_{k}_tall.jpg',quality=86)
