import json,os,sys,subprocess
H=os.path.dirname(os.path.abspath(__file__))
def c(u,o): os.makedirs(os.path.dirname(o),exist_ok=True); subprocess.run(['curl','-sSfL','-A','asset-library/1.0','-o',o,u],check=True)
for n in sys.argv[1:]:
    d=json.loads(subprocess.run(['curl','-sS','-A','asset-library/1.0','https://api.polyhaven.com/files/'+n],capture_output=True,text=True).stdout)['gltf']['1k']['gltf']
    c(d['url'],f'{H}/m/{n}/m.gltf'); [c(v['url'],f'{H}/m/{n}/{k}') for k,v in d['include'].items()]; print(n)
