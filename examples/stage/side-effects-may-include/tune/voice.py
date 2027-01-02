"""Measures how far each mouth opens. Run it where `page` is, after a recording changed. Needs numpy and soundfile."""
import json,re,numpy as np,soundfile as sf,sys
I=re.findall(r'\["(\w\d)", "',open('page/js/words.js').read())+['n0','f0']; o={}
for k in I:
    a,r=sf.read(f'page/assets/sounds/voice/{k}.mp3'); h=r//60; n=len(a)//h; e=np.array([np.sqrt((a[max(0,i*h-h//2):i*h+int(h*1.5)]**2).mean()) for i in range(n)]); e=e/np.percentile(e,92); e=np.clip((e-.10)*1.25,0,1)**.75
    e=np.convolve(np.pad(e,2,'edge'),[.1,.2,.4,.2,.1],'valid'); o[k]=''.join(chr(48+int(round(x*9))) for x in e)
open('page/js/voice.js','w').write('// how far each mouth opens, 60 times a second, 0 to 9: made from the recordings by tune/voice.py\nexport const VOICE = '+json.dumps(o,indent=1)+';\n'); print({k:round(len(v)/60,2) for k,v in o.items()})
