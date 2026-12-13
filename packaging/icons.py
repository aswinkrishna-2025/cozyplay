from PIL import Image, ImageDraw
from pathlib import Path
def icon(size,mask=False):
 s=1024
 im=Image.new('RGB',(s,s))
 d=ImageDraw.Draw(im)
 for y in range(s):
  k=y/s
  d.line((0,y,s,y),fill=(int(55-36*k),int(37-21*k),int(86-52*k)))
 u=16 if mask else 20
 x=(s-36*u)//2
 y=(s-32*u)//2+u
 shape=[(4,4),(8,4),(8,1),(15,1),(15,4),(21,4),(21,1),(28,1),(28,4),(32,4),(32,8),(36,8),(36,16),(32,16),(32,20),(28,20),(28,24),(24,24),(24,28),(20,28),(20,32),(16,32),(16,28),(12,28),(12,24),(8,24),(8,20),(4,20),(4,16),(0,16),(0,8),(4,8)]
 def poly(points,color,shift=0):d.polygon([(x+i*u,y+(j+shift)*u) for i,j in points],fill=color)
 poly(shape,'#a34578',1.5)
 poly(shape,'#ff91b7')
 poly([(14,8),(25,14.5),(14,21)],'#281831')
 poly([(7,6),(11,6),(11,8),(7,8)],'#ffdaea')
 return im.resize((size,size),Image.Resampling.LANCZOS)
for n in (192,512):icon(n).save('docs/icon-%s.png'%n)
icon(512,True).save('docs/maskable.png')
icon(192,True).save('packaging/android/res/drawable/icon.png')
icon(256).save('packaging/windows/Cozyplay.ico',sizes=[(i,i) for i in [16,24,32,48,64,128,256]])
