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
# Entrance sign 1.2 x 0.8 -> 600x400
im=wood(600,400,(92,70,52),1);d=ImageDraw.Draw(im)
d.rectangle([14,14,585,385],outline=(236,228,210),width=5)
centred(d,70,'KIVA',ImageFont.truetype(B,120),(240,232,214),600)
centred(d,215,'SAUNA  &  COLD PLUNGE',ImageFont.truetype(B,34),(240,232,214),600)
centred(d,275,"Pop-up at Bennett's Patch",ImageFont.truetype(R,30),(222,212,192),600)
centred(d,318,'with Avon Wildlife Trust',ImageFont.truetype(R,26),(222,212,192),600)
im.save('tex/sign_entrance.jpg',quality=82)
# Small post sign 0.5 x 0.2 -> 500x200
im=wood(500,200,(84,62,44),2);d=ImageDraw.Draw(im)
centred(d,48,'COLD',ImageFont.truetype(B,54),(240,232,214),500)
centred(d,108,'PLUNGE',ImageFont.truetype(B,54),(240,232,214),500)
im.save('tex/sign_plunge.jpg',quality=82)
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
