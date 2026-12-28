# Grieg's "In the Hall of the Mountain King" and "Morning Mood" (1875), written out for this film and played by FluidR3 GM through fluidsynth.
import mido,json,subprocess
E1,E2,E3=.178,.158,.135; T0=1.9
A=[(47,1),(49,1),(50,1),(52,1),(54,1),(50,1),(54,2),(53,1),(49,1),(53,2),(52,1),(48,1),(52,2),(47,1),(49,1),(50,1),(52,1),(54,1),(50,1),(54,1),(59,1),(57,1),(54,1),(50,1),(54,1),(57,4)]
C=[(54,1),(56,1),(58,1),(59,1),(61,1),(58,1),(61,2),(62,1),(58,1),(62,2),(61,1),(58,1),(61,2),(54,1),(56,1),(58,1),(59,1),(61,1),(58,1),(61,2),(62,1),(58,1),(62,2),(61,4)]
ev=[];hits=[]
def n(ch,p,t,d,v): ev.append((t,ch,p,v,1)); ev.append((t+d,ch,p,0,0))
def phrase(t,mel,e,up,parts,vol,chord,log=True):
    s=t
    for p,l in mel:
        if log: hits.append(round(s,4))
        for ch,o,k,leg in parts: n(ch,p+o+up,s,e*l*leg,int(min(127,vol*k)))
        s+=l*e
    for b in range(16):   # bass on the beat, chords after it
        q=t+b*2*e; root,ch3=chord(b)
        n(3,root,q,e*.9,int(vol*.95))
        for c in ch3: n(4,c,q+e,e*.7,int(vol*.62))
    return s
Bm=lambda b:((35,(59,62,66)) if b%2==0 else (42,(59,62,66))) if b//4 in(0,2) else (((37 if b%4<2 else 36),(59,61,65) if b%4<2 else (60,64,67)) if b//4==1 else (38,(57,62,66)))
Fs=lambda b:((42 if b%2==0 else 37),(61,66,70)) if b//4 in(0,2) else ((38,(62,65,70)) if b%4<2 else (42,(61,66,70)))
# channels: 0 bassoon 1 pizzicato 2 cello 3 basses pizz 4 pizz high 5 strings 6 brass 7 flute 8 timpani 10 horn/warm 11 harp 12 clarinet 13 glock 14 piccolo
t1=phrase(T0,A,E1,0,[(1,0,1,.8),(0,0,.95,.75),(1,12,.55,.8)],84,Bm)
for k in range(0,32,8): ev.append((T0+k*E1,9,37,46,1))
t2=phrase(t1,C,E2,0,[(1,0,1,.8),(0,0,.8,.75),(1,12,.85,.8),(12,12,.8,.7)],98,Fs)
for k in range(32): ev.append((t1+k*E2,9,42 if k%2 else 75,40+k,1))
Q=t2; t3=phrase(t2,A,E3,12,[(1,0,1,.8),(5,0,.92,.8),(5,12,.95,.8),(14,12,.72,.7),(6,-12,.95,.6),(12,0,.8,.7)],118,Bm)
for k in range(32):
    ev.append((Q+k*E3,9,42 if k%2 else 38,62+k,1))
    if k%2==0: n(8,[47,42][k//2%2],Q+k*E3,E3,104); ev.append((Q+k*E3,9,36,112,1))
for k in(0,16): ev.append((Q+k*E3,9,49 if k==0 else 57,96,1))
for k in range(16): n(8,42,Q+(28+k*.25)*E3,E3*.25,60+4*k)
OH=t3
for ch,ps in((5,(47,59,62,66,71,74)),(6,(35,47,54,59)),(1,(35,47,59,71)),(8,(47,))):
    for p in ps: n(ch,p,OH,.16,122)
ev.append((OH,9,49,30,1)); ev.append((OH,9,36,120,1))
# two small bassoon notes: "Oh."
n(0,54,OH+.62,.13,82); n(0,47,OH+.86,.34,84); n(1,47,OH+.86,.3,76)
M=OH+1.95; g=.262
mel=[(83,1),(80,1),(78,1),(76,1),(78,1),(80,1),(83,1),(80,1),(78,1),(76,1),(78,.5),(80,.5),(78,.5),(80,.5),(83,1),(80,1),(83,1),(85,1),(80,1),(85,1),(83,1),(80,1),(78,1),(76,5)]
s=M
for p,l in mel: n(7,p,s,g*l*1.02,96); n(12,p-12,s,g*l,52); s+=g*l
for k,(r,c) in enumerate([(40,(64,68,71)),(40,(64,68,71)),(45,(64,69,73)),(40,(64,68,71)),(40,(64,68,71))]):
    a=M+k*6*g; L=6*g if k<4 else 2.2
    n(10,r+12,a,L,60); [n(5,c1,a,L,50) for c1 in c]; [n(11,c1+12*(j//3),a+j*g,1.2,52) for j,c1 in enumerate(c+c) if k<4 or j<3]
END=M+24*g+2.2
H=M+24*g
n(1,64,H,.3,92);n(1,76,H,.3,88);n(4,52,H,.3,88);n(13,88,H,1,60)
mf=mido.MidiFile(ticks_per_beat=1000); tr=mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=1000000))
for ch,pr,vol,pan in((0,70,112,50),(1,45,120,54),(2,42,100,80),(3,45,118,78),(4,45,98,40),(5,48,112,60),(6,61,104,82),(7,73,116,58),(8,47,118,72),(10,60,96,44),(11,46,92,36),(12,71,96,68),(13,9,80,40),(14,72,96,52)):
    tr+= [mido.Message('program_change',channel=ch,program=pr),mido.Message('control_change',channel=ch,control=7,value=vol),mido.Message('control_change',channel=ch,control=10,value=pan),mido.Message('control_change',channel=ch,control=91,value=62)]
last=0
for t,ch,p,v,on in sorted(ev,key=lambda e:(e[0],e[4])):
    k=round(t*1000); tr.append(mido.Message('note_on' if on else 'note_off',channel=ch,note=p,velocity=int(max(1,min(127,v))) if on else 0,time=k-last)); last=k
mf.save('m.mid'); json.dump(dict(hits=hits,OH=OH,M=M,END=END,g=g,t1=t1,t2=t2,t3=t3),open('t.json','w'))
subprocess.run('fluidsynth -q -ni -g .55 -r 48000 -o synth.reverb.active=1 -o synth.reverb.room-size=.55 -o synth.reverb.level=.7 -o synth.chorus.active=0 -F m.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 m.mid',shell=True,check=True)
print(len(hits),t1,t2,t3,OH,M,END)
