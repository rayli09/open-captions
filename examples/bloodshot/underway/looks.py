import json,sys,copy
def lin(h): return [round(((int(h[i:i+2],16)/255+.055)/1.055)**2.4,4) for i in (1,3,5)]
def F(c,rough=.7,**k): return dict(color=lin(c) if isinstance(c,str) else c,rough=rough,**k)
TRAINS=dict(paint_red="#f24600",paint_blue="#0a84d8",paint_green="#0a9a5c",paint_yellow="#fcc408",paint_purple="#a24cc4")
def trains(k=1.):
    o={}
    for n,c in TRAINS.items():
        o[n]=F([min(.95,v*k) for v in lin(c)],.3,coat=1.,coat_rough=.05)
        o[n.replace("paint","line")]=F([min(.95,v*.9) for v in lin(c)],.5)
    return o
A=dict(sun_way=[.86,-.45,-.22],sun=[15.5,11.6,7.2],sun_width=1.8,sky=[.17,.195,.235],zenith=[.13,.18,.28],
 cards=[],haze=[.62,.50,.38],haze_most=.45,haze_strength=.5,haze_start=1.3,exposure=.74,contrast=1.2,sat=.12,bloom=.03,bloom_from=1.6,vignette=.18,open_near=.0045,shutter_near=1.5,shutter_far=2.8,shutter_long=[[.5,3.3,2.2]],open_far=.006,
 finish=dict(plaster=F("#efeae0",.85,mottle=.10,bump=.10,scale=5.),slot=F("#c9c0b2",.9),roof=F("#dcd3c4",.85,mottle=.1,scale=4.),slab=F("#c9bda9",.9,mottle=.12,bump=.1,scale=3.),green=F("#c2bfa0",1.,mottle=.35,bump=.8,scale=14.),
  base=F("#d3b793",.55),edge=F("#cfa877",.6),table=F("#8d7a66",.75,mottle=.12,bump=.15,scale=1.5),wood=F("#cf9f68",.55),walnut=F("#6d4630",.5),timber=F("#6b5038",.7),
  water=F("#87a3a6",.12,coat=1.,coat_rough=.05),pier=F("#ece6db",.7,mottle=.06,scale=6.),deck=F("#ece6db",.7,mottle=.06,scale=6.),bed=F("#a79b8b",.95,mottle=.5,bump=.8,scale=16.),
  peg0=F("#b9854f",.45),peg1=F("#e9dcc6",.5),peg2=F("#5a3a28",.45),rail=F("#c79a55",.25,metal=1.),pin=F("#7d5a3a",.6),leaf=F("#a9ab86",.95,mottle=.3,bump=.8,scale=20.),leaf2=F("#8f9a78",.95,mottle=.3,bump=.8,scale=20.),
  cream=F("#f3ead9",.35,coat=.8),window=F("#10161c",.08,coat=1.,coat_rough=.03),dark=F("#1a1a1e",.5),steel=F("#b9b6b0",.3,metal=1.),lamp=F("#fff1d0",.3,glow=[9,7.6,5.2]),**trains(1.)))

B=copy.deepcopy(A); B.update(sun_way=[.80,-.40,.30],sun=[.42,.62,1.15],sun_width=3.,sky=[.030,.045,.085],zenith=[.02,.04,.10],haze=[.05,.075,.14],haze_most=.6,haze_strength=.6,exposure=1.25,contrast=1.12,sat=.05,bloom=.10,bloom_from=1.0,vignette=.25)
for n,c in dict(plaster="#b9bcc6",slab="#7f8390",green="#5d6c66",roof="#7a7d8a",base="#5a5248",edge="#6a5a48",table="#2a2220",deck="#b0b3bd",pier="#b0b3bd",water="#1d3444",bed="#55555c",leaf="#5d7468",leaf2="#4d6a60",wood="#8a6a4a").items(): B["finish"][n]["color"]=lin(c)
B["finish"].update(lit=F("#ffcf8a",.5,glow=[5.2,2.5,.75]),lit2=F("#ffe0b0",.5,glow=[3.2,2.2,1.1]),pane=F("#141a24",.1,coat=1.))
B["finish"]["window"]=F("#ffe2b0",.4,glow=[7.,4.6,2.2]); B["finish"]["lamp"]=F("#fff1d0",.3,glow=[30,25,16])
C=copy.deepcopy(A); C.update(sun_way=[.62,-.62,-.48],sun=[9.5,7.8,5.6],sun_width=4.,sky=[.26,.25,.24],zenith=[.2,.2,.22],haze=[.55,.36,.22],haze_most=.3,exposure=.68)
for n,c in dict(plaster="#e0b27a",wood="#b06f3c",walnut="#5a3420",slab="#c08c54",green="#56704a",roof="#b5472a",base="#8a5a34",edge="#a87444",table="#e6ddcc",water="#1f5a78",deck="#e8c793",pier="#e8c793",leaf="#4f7a3c",leaf2="#2f5f3c",pin="#5a3420",bed="#8a6238").items(): C["finish"][n]["color"]=lin(c)
for n in ("plaster","wood"): C["finish"][n].update(rough=.42,coat=.35,coat_rough=.25,mottle=0.)
C["finish"]["green"].update(rough=1.,bump=1.,mottle=.4,scale=20.); C["finish"]["water"].update(rough=.3,coat=.6)
for n in ("leaf","leaf2"): C["finish"][n]=F(C["finish"][n]["color"],.35,coat=.6)
json.dump(dict(plaster=A,dusk=B,toy=C)[sys.argv[1]],open(sys.argv[1]+'/look.json','w'))
