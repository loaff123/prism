"""Optional local Qt WebEngine fixture. Bind an ephemeral loopback port and serve only the build."""
from PyQt5 import QtWidgets as W, QtCore as C, QtDesigner as D
import sys, threading, json, time
from pathlib import Path as P
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
results=[];requests=[];width=int(sys.argv[1]);test=sys.argv[2]
class Server(BaseHTTPRequestHandler):
 def do_GET(self):
  requests.append(self.path)
  if self.path not in ['/lab/prism/']:
   self.send_error(404);return
  file=P('dist/prism')/'index.html'
  data=(P('dist/reference.html') if test=='reference' else file).read_text()
  assert data.count("</body>")==1
  if test=='flow':data=data.replace('</body>','<script>'+P('tests/web.js').read_text()+'</script></body>')
  self.send_response(200);self.send_header('Content-Type','text/html;charset=utf-8');self.end_headers();self.wfile.write(data.encode())
 def do_POST(self):
  if self.path!='/lab/prism/result':self.send_error(404);return
  results.append(json.loads(self.rfile.read(int(self.headers['Content-Length']))));self.send_response(204);self.end_headers()
srv=ThreadingHTTPServer(('127.0.0.1',0),Server);threading.Thread(target=srv.serve_forever,daemon=True).start()
C.QCoreApplication.setAttribute(C.Qt.AA_ShareOpenGLContexts)
a=W.QApplication(['prism-local'])
fb=D.QFormBuilder();fb.setPluginPath(['/opt/slicer/5.12.4/lib/QtPlugins/designer'])
buf=C.QBuffer();buf.setData(b'<ui version="4.0"><class>Test</class><widget class="qMRMLExpandingWebView" name="web"/></ui>');buf.open(C.QIODevice.ReadOnly)
w=fb.load(buf);assert w.inherits('QWebEngineView')
w.resize(width,144 if test=='reference' else 1024 if width>600 else 844)
url='http://127.0.0.1:%d/lab/prism/'%srv.server_port
w.setProperty('url',C.QUrl(url));w.show()
start=time.monotonic();shots=set()
def check():
 elapsed=time.monotonic()-start;title=w.property('title')
 if title.startswith('shot-') and title not in shots:
  if w.grab().save('experiments/%d-%s.png'%(width,title)):shots.add(title)
 if test=='plain' and elapsed>3:
  img=w.grab().toImage()
  if len({img.pixel(x,y) for x in range(0,width,10) for y in range(0,w.height(),10)})>10:
   results.append({'title':title,'width':width,'plain':True})
 if (results and (test!='reference' or elapsed>2)) or elapsed>40:a.quit()
t=C.QTimer();t.timeout.connect(check);t.start(100);a.exec();srv.shutdown()
print(requests,results)
assert results and len(requests)==1
r=results[0];r['requests']=requests;r['screenshots']=sorted(shots)
P('experiments/browser-%s-%s.json'%(test,width)).write_text(json.dumps(r,ensure_ascii=False,indent=2))
assert 'error' not in r
if test=='flow':assert len(shots)==3
if test=='reference':
 im=w.grab().toImage()
 expected=P('dist/reference.rgba').read_bytes()
 boxes=json.loads(P('dist/reference.json').read_text())
 count=[0,0]
 for y in range(144):
  for x in range(240):
   j=4*(y*240+x)
   if tuple(expected[j:j+4])!=im.pixelColor(x,y).getRgb():count[int(86<=y<102)]+=1
 im.save('experiments/reference.png')
 r.update(expected=boxes,nonTextDiff=count[0],textRegionDiff=count[1],font='DejaVu Sans Mono, monospace',scale=1)
 P('experiments/qt-reference.json').write_text(json.dumps(r,indent=2)+'\n')
 print('Reference differences',count)
 assert r['list']==boxes and r['dpr']==1 and r['width']==240 and r['height']==144
 assert count[0]==0 and r['colors']==['rgb(151, 66, 72)','rgb(34, 111, 103)','rgb(228, 205, 88)']
