from PIL import Image, ImageDraw
import math
N=64; im=Image.new('RGB',(N,N)); d=ImageDraw.Draw(im)
sky=['#3a1f4e','#5a2850','#8a3450','#c24a44','#e8743a','#f79a3c','#ffc25a']
for y in range(46):
    f=y/46*(len(sky)-1); i=int(f); t=f-i
    for x in range(N):
        b=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]][y%4][x%4]/16
        im.putpixel((x,y),tuple(int(sky[min(i+(t>b),6)][k:k+2],16) for k in (1,3,5)))
d.ellipse((15,14,49,48),fill='#ffd86a'); d.ellipse((18,17,46,45),fill='#ffe9a0')
# sea
d.rectangle((0,46,63,63),fill='#145074')
for x,y,l,c in [(0,46,64,'#f7b04a'),(12,48,40,'#ffd86a'),(20,51,9,'#ffc25a'),(37,51,10,'#ffc25a'),(3,50,7,'#2a7a9a'),(53,50,8,'#2a7a9a'),(6,55,12,'#2a7a9a'),(28,56,9,'#f79a3c'),(46,55,11,'#2a7a9a'),(16,59,10,'#0e3c5c'),(36,60,14,'#2a7a9a'),(0,61,8,'#0e3c5c'),(55,59,9,'#0e3c5c')]: d.line((x,y,x+l-1,y),fill=c)
K='#140f1c'
def px(pts,c): d.polygon(pts,fill=c)
# hull
px([(12,42),(17,51),(45,51),(54,39),(49,41),(44,43),(20,43)],K); px([(14,43),(18,50),(44,50),(51,42),(45,45),(20,45)],'#6a2c26')
d.line((16,46,48,46),fill='#ffb02a'); d.rectangle((9,37,17,43),fill=K); d.rectangle((10,38,16,41),fill='#8a3a2a'); 
for x in (11,14): d.rectangle((x,39,x+1,40),fill='#ffe9a0')
for x in (22,28,34,40): d.rectangle((x,48,x+1,49),fill=K)
d.line((50,40,61,33),fill=K,width=2)
# masts and black sails
for x,t in ((23,12),(38,8)): d.rectangle((x,t,x+1,43),fill=K)
def sail(x0,x1,y0,y1):
    for y in range(y0,y1+1):
        t=(y-y0)/(y1-y0); b=round(math.sin(t*math.pi)*3)
        d.line((x0-(1-t<.2),y,x1+b,y),fill='#241c30')
        d.line((x1+b-2,y,x1+b,y),fill='#463a58'); d.point((x0-(1-t<.2),y),fill=K)
    d.line((x0-1,y0-1,x1+1,y0-1),fill='#8a5a34'); d.line((x0-1,y1,x1,y1),fill=K)
sail(15,30,15,24); sail(13,31,27,39); sail(32,46,11,20); sail(33,49,23,38)
px([(51,24),(60,34),(51,37)],'#241c30')
# white gull on the big sail
for x,y in [(35,29),(36,28),(37,28),(38,29),(39,30),(40,31),(41,31),(42,30),(43,29),(44,28),(45,28),(46,29),(39,31),(40,32),(41,32),(42,31),(38,30),(43,30),(37,29),(44,29),(40,33),(41,33)]: d.point((x,y),fill='#fff6e0')
# flag
px([(39,4),(47,4),(45,6),(47,8),(39,8)],K); d.point([(41,5),(43,5),(42,6),(42,7)],fill='#fff6e0'); d.rectangle((38,4,39,9),fill=K)
for n,s in (('icon-192',3),('icon-512',8)): im.resize((N*s,N*s),0).save(f'./{n}.png')
im.resize((1440,1440),0).resize((180,180),Image.BOX).save('./apple-touch-icon.png'); im.resize((32,32),Image.LANCZOS).save('./favicon.png')
