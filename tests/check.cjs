const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto')
const {parse,rules,renderPage,trace,byId,declaration,patch,compare,delta,miss,reduceCase,cases}=require('../src/load.cjs')
const rows=[]
function eq(group,name,actual,expected){
 assert.deepEqual(actual,expected,group+' '+name)
 rows.push({group,name,actual,expected})
}
const draw=(h,c,w=160,t=96)=>renderPage(h,c,w,t)
const tile='<div id="x" class="unit"></div>',width=(s,id='x')=>s.cache[byId(s,id).id].content.w
for(const [label,css,w] of [
 ['id','#x{width:32px}.unit{width:80px}',32],
 ['class','.unit{width:64px}div{width:5px}',64],
 ['type','div{width:15px}*{width:7px}',15],
 ['source','div{width:12px}div{width:13px}',13],
 ['twice','div{width:3px;width:45px}',45],
 ['universal','*{width:120px}',120],
 ['compound','div.unit#x{width:44px}#x{width:20px}',44],
 ['child','section > div{width:2px}',2],
 ['not child','main > div{width:2px}',160],
 ['descendant','main div{width:31px}',31],
 ['chain','main section > .unit{width:72px}',72],
 ['list','b, #x{width:66px}',66],
 ['comment','/* #x{width:3px} */div{width:5px}',5],
 ['absent','.other{width:0}',160]
])eq('selector',label,width(draw('<main><section>'+tile+'</section></main>',css)),w)
eq('selector','ancestor fallback',width(draw('<main><section><section>'+tile+'</section></section></main>','main>section div{width:21px}')),21)
const defeat=draw(tile,'.unit{width:80px}#x{width:33px}')
eq('selector','loser',defeat.styles[1].from.width.map(v=>v.why),['wins','specificity'])
for(const [css,w] of [['',160],['margin:10px',140],['padding:9px',142],['border-width:4px',152],['padding:4px;margin:8px;border-width:2px',132],['width:40px;padding:10px',40],['width:0',0],['width:50%',80],['width:150%',240],['width:12.5%',20],['width:100%;margin:2px',160],['width:auto;margin:80px',0]])eq('width',css||'auto',width(draw(tile,'div{'+css+'}')),w)
for(let w of [0,32,96,140])eq('percentage',String(w),width(draw('<main>'+tile+'</main>','main{width:'+w+'px}#x{width:25%}')),w/4)
for(const [w,t,h] of [[60,'AB CD',16],[59,'AB CD',32],[24,'AB CD EF',48],[23,'ABC',16],[0,'A A',32],[12,'A',16],[36,'A B C',32],[80,'A   B',16],[72,'AB C D',16],[71,'AB C D',32]])eq('wrap',w+' '+t,draw('<p>'+t+'</p>','p{width:'+w+'px}').cache[1].content.h,h)
const mixed=draw('<p>A<span>BC</span></p>','p{color:#abc}span{font-size:8px}')
eq('inline','inherit',[mixed.ops[1].box.x,mixed.ops[1].color,mixed.ops[2].box.x],[12,'#abc',18])
const duo='<main>'+tile+'<div id="y"></div></main>'
for(const [w,b,c,g,h,gap,l,r] of [[120,20,20,1,1,0,60,60],[140,20,20,1,3,0,45,95],[140,25,35,0,1,0,25,115],[100,80,80,0,0,0,50,50],[75,40,60,0,0,0,30,45],[100,40,40,1,1,10,45,45],[160,10,20,0,0,5,10,20],[130,80,40,2,1,10,80,40],[90,60,60,1,1,10,40,40],[160,0,0,1,1,0,80,80]]){
 const s=draw(duo,'main{display:flex;gap:'+gap+'px}#x{width:'+b+'px;flex-grow:'+g+'}#y{width:'+c+'px;flex-grow:'+h+'}',w)
 eq('flex',[w,b,c,g,h,gap].join(','),[width(s),width(s,'y'),s.cache[3].border.x],[l,r,l+gap])
}
for(let n of [6,15,37,56,120]){
 const s=draw('<main><section>'+tile+'</section></main>','main{width:50px;overflow:hidden}section{width:'+n+'px;overflow:hidden}div{width:160px;height:16px;background:#f00}')
 const edge=Math.min(50,n)
 eq('clip','inside '+n,trace(s,edge-1,0).rgba,[255,0,0,255])
 eq('clip','outside '+n,trace(s,edge,0).rgba,[0,0,0,0])
 eq('clip','blocker '+n,trace(s,edge,0).lost[0].blockers[0].id,n<50?2:1)
}
for(const [color,expect] of [['#0000ff80',[127,0,128,255]],['#0000ff00',[255,0,0,255]],['#0000ff',[0,0,255,255]],['#00ff00c0',[63,192,0,255]]]){
 const s=draw(duo,'main{background:#f00}#x{height:3px;background:'+color+'}')
 eq('overlap',color,trace(s,0,1).rgba,expect)
}
const over=draw(duo,'main{background:#f00}#x{height:5px;background:#00ff0080}')
eq('overlap','contributors',trace(over,4,2).visible.filter(v=>v.weight>0).length,2)
eq('blank','no op',trace(draw(tile,''),20,30).visible.length,0)
eq('border','corner',trace(draw(tile,'div{border-width:4px;border-color:#f30}'),1,1).rgba,[255,51,0,255])
eq('markup','comment',parse('<!-- x -->'+tile).comments,[[0,10]])
for(let h of ['<script></script>','<div></p>','<div>','<div onclick="x"></div>','<div>'.repeat(22),tile.repeat(130),'A'.repeat(9000)])assert.throws(()=>parse(h))
for(let s of ['div{width:1em}','p:hover{}','img{position:fixed}','p{background:url(foo)}','p{font-size:9px}'])assert.throws(()=>rules(s))
let seed=701,next=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n)
let current=null,edits=[],reuse=0
const html='<article><header>LOG</header>'+duo+'<footer>END</footer></article>'
let props=[['width',()=>next(132)+'px'],['padding',()=>next(8)+'px'],['background',()=>['#fb0','#0579ff99','#0ff'][next(3)]],['height',()=>next(35)+'px'],['flex-grow',()=>String(next(4))],['border-width',()=>next(6)+'px']]
let vals=['50px','0','#fff','12px','1','0']
for(let i=0;i<=240;i++){
 const j=next(props.length);let value=props[j][1]();while(value===vals[j])value=props[j][1]()
 vals[j]=value
 const css='main{display:flex;gap:3px;overflow:hidden}div{width:55px;height:20px;background:#ff0}#x{'+props.map(([k],n)=>k+':'+vals[n]).join(';')+'}'
 const s=renderPage(html,css,180,120,current)
 if(i){
  compare(s,renderPage(html,css,180,120));assert(s.hits>0);reuse+=s.hits
  edits.push({i,css,visited:s.visited,hits:s.hits})
 }
 current=s
}
const damaged=renderPage(html,current.css,180,120)
damaged.cache[4].border.w+=1;assert.throws(()=>compare(current,damaged),/mismatch/)
const bundles=[]
for(const c of cases){
 const s=renderPage(c.html,c.css),probe=miss(s,c.id)
 if(c.id==="fare"){const edge=trace(s,probe.x-1,probe.y);assert(edge.visible.some(x=>x.op.ch==="8")&&edge.lost.some(x=>x.op.ch==="8"))}
 const fixed=renderPage(s.html,patch(s,c.id,c.fix),400,304,s)
 assert(probe&&trace(s,probe.x,probe.y).lost.length&&!miss(fixed,c.id)&&delta(s,fixed).length)
 assert(trace(fixed,probe.x,probe.y).visible.some(x=>x.weight>0&&x.op.ch===probe.ch))
 const reduced=reduceCase(s,c.id,c.fix)
 assert(reduced.html.length+reduced.css.length<c.css.length+c.html.length)
 bundles.push({...c,probe,changes:delta(s,fixed),reduced})
}
assert(rows.length>=60)
const results={version:'P1',rows,edits,bundles,reuse,seed:701,damageRejected:true,invalid:12}
fs.writeFileSync('experiments/results.json',JSON.stringify(results))
fs.writeFileSync('experiments/cases.json',JSON.stringify(bundles,null,2)+'\n')
fs.writeFileSync('experiments/matrix.json',JSON.stringify({cases:rows.length,groups:rows.reduce((a,x)=>(a[x.group]=(a[x.group]||0)+1,a),{}),edits:edits.length,seed:701,reuse,damageRejected:true,invalid:12},null,2)+'\n')
console.log(rows.length,'expected results,',edits.length,'edits, cache hits',reuse)
