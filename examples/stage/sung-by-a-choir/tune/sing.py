"""Makes ordinary spoken voices sing: Kokoro says the words and tells how long each sound lasts, WORLD stretches the vowels onto the notes."""
import sys,os,hashlib,numpy as np
import pyworld as pw
sys.path.append("/tmp/work/ob/tts/v/lib/python3.13/site-packages")
import onnxruntime as ort
from kokoro_onnx.tokenizer import Tokenizer
SR=24000; HOP=5.0; T=Tokenizer(); _s=None
VO=np.load("/tmp/work/ob/tts/voices-v1.0.bin")
V=set("aeiouæɑɔəɛɜɪʊʌɒᵻɐɚɝyøœ"); SKIP=set("ˈˌː ̩,.!?'’")
def say(text,voice,speed=1.0,ph=None):
    global _s
    h=hashlib.md5(f"{text}|{voice}|{speed}|{ph}".encode()).hexdigest()[:12]; p=f"v/{h}.npz"
    if os.path.exists(p): d=np.load(p,allow_pickle=True); return d['a'],d['d'],str(d['p'])
    if _s is None:
        o=ort.SessionOptions(); o.intra_op_num_threads=3; _s=ort.InferenceSession('kdur.onnx',o,providers=['CPUExecutionProvider'])
    p_=ph or T.phonemize(text,"en-gb" if voice[0]=='b' else "en-us"); tok=T.tokenize(p_); p_=''.join(c for c in p_ if c in T.vocab)
    st=VO[voice][len(tok)].reshape(1,-1).astype(np.float32); ii=[i.name for i in _s.get_inputs()]
    a,d=_s.run(None,{'tokens':[[0,*tok,0]],'style':st,'speed':np.array([speed],np.float32)}); a=np.ravel(a); d=np.ravel(d)
    np.savez(p,a=a,d=d,p=p_); return a,d,p_
def parts(d,p):
    """nuclei as (start,end) seconds, in the order they are spoken"""
    e=np.concatenate([[0],np.cumsum(d)])*600/SR; out=[]; 
    for i,c in enumerate(p):
        a,b=e[i+1],e[i+2]
        if c in V: 
            if out and out[-1][2]: out[-1][1]=b
            else: out.append([a,b,True])
        elif c=='ː' and out and out[-1][2]: out[-1][1]=b
        elif c in 'ˈˌ':
            if out: out[-1][2]=False
        elif out: out[-1][2]=False
    return [(a,b) for a,b,_ in out], e[1], e[-2]
def sing(text,voice,notes,ph=None,shift=1.0,vib=1.0,slide=.045,speed=1.0,detune=0.,seed=0,breath=0.,cons=1.):
    """notes: [(start s, length s, midi)], one for each vowel. Returns audio and the moment in it where the first note begins."""
    a,d,p=say(text,voice,speed,ph); nu,s0,s1=parts(d,p)
    if len(nu)!=len(notes): raise SystemExit(f"{text}: {len(nu)} vowels {p} for {len(notes)} notes")
    x=a.astype(np.float64); f0,t=pw.harvest(x,SR,f0_floor=60,f0_ceil=520,frame_period=HOP); f0=pw.stonemask(x,f0,t,SR); sp=pw.cheaptrick(x,f0,t,SR); ap=pw.d4c(x,f0,t,SR)
    R=np.random.default_rng(seed); t0=notes[0][0]; src=[];dst=[]
    onset=nu[0][0]-s0; lead=min(onset*cons,.22); pt=[(nu[0][0]-onset,-lead)]
    for i,((va,vb),(ns,nl,_)) in enumerate(zip(nu,notes)):
        A=ns-t0; last=i==len(nu)-1
        gap=(s1-vb) if last else nu[i+1][0]-vb
        E=(A+nl) if last else min(A+nl,notes[i+1][0]-t0)
        tail=min(gap*cons,.45*nl,.2); nxt=notes[i+1][0]-t0 if not last else None
        rest=(not last) and nxt-(A+nl)>.03
        B=E-(tail if not last and not rest else min(tail,.25*nl)) if not rest else E
        L=vb-va; W=max(.03,B-A); h=min(L*.35,W*.35); pt+=[(va,A),(va+h*.9,A+h),(vb-min(L*.3,W*.25),B-min(L*.3,W*.25)),(vb,B)]
        if last: pt+=[(s1,B+min(gap,.25)),(s1+.05,B+min(gap,.25)+.05)]
    S=np.array([q[0] for q in pt]);D=np.array([q[1] for q in pt]); D=np.maximum.accumulate(D+np.arange(len(D))*1e-6)
    tt=np.arange(D[0],D[-1],HOP/1000); u=np.interp(tt,D,S)/(HOP/1000); i0=np.clip(u.astype(int),0,len(f0)-2); w=np.clip(u-i0,0,1)[:,None]
    sp2=np.exp(np.log(sp[i0]+1e-16)*(1-w)+np.log(sp[i0+1]+1e-16)*w); ap2=ap[i0]*(1-w)+ap[i0+1]*w; vo=f0[np.clip(np.round(u).astype(int),0,len(f0)-1)]>0
    if shift!=1:
        k=np.arange(sp.shape[1]); sp2=np.stack([np.interp(k/shift,k,r) for r in sp2]); 
    ap2=np.clip(ap2+breath,1e-6,1-1e-6)
    m=np.full(len(tt),float(notes[0][2]))
    for (ns,nl,mi) in notes[1:]:
        q=np.clip((tt-(ns-t0)+slide*.7)/slide,0,1); q=q*q*(3-2*q); m=m*(1-q)+mi*q
    q=np.clip((tt+.02)/.07,0,1); m-= .7*(1-q)            # comes up to the first note from just below
    age=np.zeros(len(tt))
    for ns,nl,mi in notes: age=np.where(tt>=ns-t0,tt-(ns-t0),age)
    rate=5.3+R.random()*.7; m+= vib*.32*np.sin(2*np.pi*rate*tt+R.random()*6)*np.clip((age-.18)/.25,0,1); m+=np.interp(tt,np.arange(D[0],D[-1]+.2,.08),R.normal(0,.05,len(np.arange(D[0],D[-1]+.2,.08)))); m+=detune
    voiced=vo.copy()
    for ns,nl,_ in notes:   # the inside of a vowel is always sung
        voiced|=(tt>ns-t0+.01)&(tt<ns-t0+nl*.55)
    f=np.where(voiced,440*2**((m-69)/12),0.)
    y=pw.synthesize(f,np.ascontiguousarray(sp2),np.ascontiguousarray(ap2),SR,HOP); return y,-D[0]
