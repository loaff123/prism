from pathlib import Path as P
import json,zipfile,shutil
def source(name):return P(name).read_text()
s='\n'.join(source('src/'+f+'.js') for f in ['parse','engine','cases'])
code=s+'\nconst workerText='+json.dumps(s+'\n'+source('src/reduce.js'))+';\n'+source('web/app.js')
assert '</script' not in code
p=P('dist/prism')
p.mkdir(parents=True,exist_ok=True)
(p/'index.html').write_text(source('web/template.html').replace('/*CODE*/',code))
(p/'.nojekyll').write_bytes(b'')
shutil.copyfile('NOTICE.txt',p/'NOTICE.txt')
with zipfile.ZipFile('dist/prism-pages.zip','w') as z:
 for n in ['index.html','.nojekyll','NOTICE.txt']:
  z.writestr(zipfile.ZipInfo(n,(2026,12,27,0,0,0)),(p/n).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
