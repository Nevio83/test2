"""Schneidet die Lampen für lichtwort.html aus den Shopfotos frei. Aufruf im Repo-Stamm: python3 Marketing/cgi/spot/lampen_frei.py"""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
O='Marketing/cgi/spot/assets/lampen/'
# 83 von Hand umrandet (Lampenfuß, Teller, Kristallkopf)
a=Image.open('produkt bilder/Akku-Pilzlampe mit Wasserwellen-Licht.jpg').convert('RGB').crop((330,40,850,1000))
k=4;m=Image.new('L',(a.width*k,a.height*k));d=ImageDraw.Draw(m)
P=lambda q:d.polygon([(x*k,y*k) for x,y in q],fill=255)
P([(91,196),(90,165),(96,125),(108,90),(124,62),(150,44),(190,38),(260,36),(330,36),(385,41),(415,55),(434,85),(444,120),(449,160),(449,196)])
P([(64,206),(90,194),(449,194),(475,206),(473,214),(450,226),(449,258),(436,264),(326,272),(306,295),(284,301),(250,301),(232,296),(214,272),(104,264),(92,256),(90,226),(66,214)])
P([(249,298),(284,298),(282,888),(248,888)])
d.ellipse([k*107,k*840,k*420,k*942],fill=255);d.ellipse([k*107,k*847,k*420,k*949],fill=255)
m=m.resize(a.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6))
a.putalpha(m);a=a.crop((56,28,484,956));a.save(O+'83.png')
def weiss(p,box,out,un=None):
    b=Image.open(p).convert('RGB').crop(box);A=np.asarray(b).astype(int);w=(A.min(2)>205)
    # nur Weiß, das mit dem Rand verbunden ist
    f=Image.fromarray((w*255).astype('uint8'));f=f.copy()
    for s in [(0,0),(b.width-1,0),(0,b.height-1),(b.width-1,b.height-1)]:
        if f.getpixel(s)==255: ImageDraw.floodfill(f,s,128)
    al=Image.fromarray(((np.asarray(f)!=128)*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    b.putalpha(al);b=b.crop(al.point(lambda v:255*(v>20)).getbbox());b.save(O+out);print(out,b.size)
weiss('produkt bilder/LED-Flaschenlampe, 2er-Set.jpg',(145,90,540,462),'87.png')
weiss('produkt bilder/LED-Partylicht mit 8 Strahlern.jpg',(100,20,450,580),'114.png')
# Farben der Pilzlampe: Shopfoto, Farbton gedreht (16 RGB-Farben laut products.json), Schleife bleibt gelb
n=Image.open('images/nacht-83.jpg').convert('RGB');H=np.asarray(n.convert('HSV')).astype(int)
g=(H[...,0]>25)&(H[...,0]<52)&(H[...,1]>110)&(H[...,2]>110)
yy,xx=np.mgrid[:n.height,:n.width];g&=(abs(xx-325)<75)&(abs(yy-265)<50)
mk=Image.fromarray((g*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
for i,dh in enumerate([0,75,115,143]):
    h=H.copy();h[...,0]=(h[...,0]+dh)%256
    if i==3: h[...,1]=h[...,1]*.85
    z=Image.fromarray(h.astype('uint8'),'HSV').convert('RGB');z.paste(n,(0,0),mk);z.save(O+f'83-farbe{i+1}.jpg',quality=92)
n=Image.open('produkt bilder/LED-Flaschenlampe, 2er-Set bilder/LED-Flaschenlampe, 2er-Set 04.jpg').convert('RGB').crop((500,340,1060,900));n.save(O+'87-foto.jpg',quality=92)
