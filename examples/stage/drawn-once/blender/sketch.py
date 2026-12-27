# the pencil drawing: a pill with Go in it, hand drawn, as a texture
import math,random
from PIL import Image,ImageDraw,ImageFilter,ImageFont
random.seed(4); W,H=2400,1700; im=Image.new('L',(W,H),236); d=ImageDraw.Draw(im)
for y in range(140,H,96): d.line((0,y,W,y),fill=214,width=3)
g=Image.new('L',(W,H),255); p=ImageDraw.Draw(g)
def stroke(pts,w=7,dark=70):
    a=random.random()*9
    for (x,y),(u,v) in zip(pts,pts[1:]):
        n=max(1,int(math.hypot(u-x,v-y)/2))
        for i in range(n):
            t=i/n; q=x+(u-x)*t; r=y+(v-y)*t; a+=.03; k=w*(.8+.25*math.sin(a*2.1)+.12*random.random())/2; c=int(dark+34*random.random()+18*math.sin(a)); p.ellipse((q-k,r-k,q+k,r+k),fill=c)
def pill(x,y,w,h,r,j,over=.12):
    pts=[]; T=1+over; N=260; per=2*(w-2*r)+2*(h-2*r)+2*math.pi*r
    for i in range(int(N*T)):
        s=(i/N*per+140)%per; seg=[('t',w-2*r),('a',math.pi*r/2),('r',h-2*r),('b',math.pi*r/2),('l',w-2*r),('c',math.pi*r/2),('u',h-2*r),('e',math.pi*r/2)]
        for k,L in seg:
            if s<=L: break
            s-=L
        x0,y0,x1,y1=x-w/2,y-h/2,x+w/2,y+h/2; an=s/r
        q={'t':(x0+r+s,y0),'a':(x1-r+r*math.sin(an),y0+r-r*math.cos(an)),'r':(x1,y0+r+s),'b':(x1-r+r*math.cos(an),y1-r+r*math.sin(an)),'l':(x1-r-s,y1),'c':(x0+r-r*math.sin(an),y1-r+r*math.cos(an)),'u':(x0,y1-r-s),'e':(x0+r-r*math.cos(an),y0+r-r*math.sin(an))}[k]
        z=i/N*6.28; pts.append((q[0]+j*math.sin(z*1.7+j)+j*.5*math.sin(z*5),q[1]+j*math.cos(z*1.3)+j*.4*math.sin(z*4.2+1)))
    stroke(pts)
CX,CY=1200,850
pill(CX,CY,800,400,20,5); pill(CX,CY,804,404,24,8,.02)
def arc(x,y,rx,ry,a,b): return [(x+rx*math.cos(math.radians(a+(b-a)*i/60)),y+ry*math.sin(math.radians(a+(b-a)*i/60))) for i in range(61)]
for o in(0,6):
    stroke(arc(CX-108+o,CY+o*.4,104,112,-42,-330)+[(CX-8+o,CY+12),(CX-92+o,CY+12)],13,55); stroke(arc(CX+112,CY+34+o*.3,78-o,80,-80,290),13,55)
# guides and a note to oneself
stroke([(CX-470,CY-262),(CX+470,CY-268)],3,150); stroke([(CX-470,CY+262),(CX+470,CY+258)],3,150); stroke([(CX,CY-300),(CX+4,CY+310)],2,165)
im=Image.composite(im,Image.eval(g,lambda v:v),g.point(lambda v:255 if v==255 else 0)).filter(ImageFilter.GaussianBlur(1.1)); im.save('sketch.png')
