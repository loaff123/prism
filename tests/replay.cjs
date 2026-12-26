const {readFileSync,statSync}=require('node:fs'),assert=require('node:assert/strict')
const {renderPage,miss,trace,compare,cases}=require('../src/load.cjs')
const filename=process.argv[2]||'experiments/cases.json'
assert(statSync(filename).size<=1024*1024)
const data=JSON.parse(readFileSync(filename))
if(Array.isArray(data))assert.equal(data.length,3)
for(const b of Array.isArray(data)?data:[data]){
 const id=b.id||cases[b.caseIndex].id
 const s=renderPage(b.html,b.css),m=miss(s,id)
 if(b.point){
  const t=trace(s,...b.point)
  console.log('Pixel',b.point,t.rgba,'visible',t.visible.length,'nearby',t.lost.length)
 }
 const r=b.reduced||b.reduction
 if(!r)continue
 const a=renderPage(r.html,r.css),c=renderPage(r.html,r.fixed,400,304,a),v=miss(a,id)
 assert(m&&m.ch===v.ch&&v.ch===r.witness.ch&&v.width===r.witness.width&&!miss(c,id))
 assert(trace(c,v.x,v.y).visible.some(x=>x.weight&&x.op.ch===v.ch))
 compare(c,renderPage(r.html,r.fixed))
 console.log(id,v.ch,v.width,'px, clipping reproduced and removed')
}
