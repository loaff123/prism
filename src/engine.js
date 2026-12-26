'use strict'
const initial={display:'block',width:'auto',height:'auto',overflow:'visible','border-width':0,'border-color':'#000',padding:0,margin:0,gap:0,'flex-grow':0,background:'#00000000',color:'#192d37','font-size':16}
function order(a,b){
 for(let i=0;i<3;i++)if(a.score[i]!==b.score[i])return b.score[i]-a.score[i]
 return b.start-a.start
}
function cascade(dom,list,previous){
 let styles=[],fresh=0
 for(const node of dom.nodes){
  let parent=styles[node.parent]
  const matched=node.id&&node.kids?list.filter(r=>matches(dom,node,r)):[]
  const key=JSON.stringify([parent&&parent.v.color,parent&&parent.v['font-size'],matched])
  const old=previous&&previous.styles[node.id]
  if(old&&old.key===key){styles.push(old);continue}
  fresh++
  let v={...initial},from=Object.create(null)
  if(parent){v.color=parent.v.color;v['font-size']=parent.v['font-size']}
  if(['span','strong','b','#text'].includes(node.tag))v.display='inline'
  for(let r of matched)for(let decl of r.decl){
   if(!from[decl.prop])from[decl.prop]=[]
   from[decl.prop].push({...decl,score:r.score,selector:r.name,rule:r.start})
  }
  for(let prop in from){
   const pool=from[prop].sort(order)
   pool.forEach((x,i)=>x.why=!i?'wins':order({...x,start:0},{...pool[0],start:0})?'specificity':'later declaration')
   v[prop]=pool[0].value
  }
  styles.push({key,v,from})
 }
 return {styles,fresh}
}
const rect=(x,y,w,h)=>({x,y,w:Math.max(0,w),h:Math.max(0,h)})
function intersect(a,b){return rect(Math.max(a.x,b.x),Math.max(a.y,b.y),Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))}
function inside(box,x,y){return x>=box.x&&y>=box.y&&x<box.x+box.w&&y<box.y+box.h}
const resolve=(v,w)=>typeof v==='number'?v:v==='auto'?w:w*parseFloat(v)/100
function layout(dom,styles,width,old){
 let invalid=new Set(),cache=[],visited=0,hits=0
 for(let i=dom.nodes.length-1;i>=0;i--){
  if(!old||styles[i]!==old.styles[i])invalid.add(i)
  if(invalid.has(i))invalid.add(dom.nodes[i].parent)
 }
 const style=i=>styles[i].v,extra=v=>2*(v.padding+v['border-width']+v.margin)
 function box(i,left,top,available,assigned){
  let key=[left,top,available,assigned].join('/'),prior=old&&old.cache[i]
  if(prior&&!invalid.has(i)&&key===prior.key){
   hits++
   function reuse(t){cache[t.id]=t;t.children.forEach(reuse)}
   reuse(prior);return prior
  }
  visited++
  const node=dom.nodes[i],v=style(i),x=left+v.margin,y=top+v.margin,e=v.padding+v['border-width']
  const w=assigned!==undefined?assigned:v.width==='auto'?Math.max(0,available-extra(v)):resolve(v.width,available)
  let X=x+e,Y=y+e,children=[],glyphs=[],height=0
  const tokens=[],flush=()=>{
   let dx=0,dy=0,line=0,space=0
   for(const {word,id} of tokens){
    const size=style(id)['font-size'],advance=size*.75
    if(!word.trim()){space=advance;continue}
    const length=word.length*advance
    if(dx&&space&&dx+space+length>w){dy+=line;dx=0;line=0}
    if(dx)dx+=space
    space=0;line=Math.max(line,size)
    for(const ch of word){
     glyphs.push({id,ch,x:X+dx,y:Y+height+dy,size});dx+=advance
    }
   }
   height+=dy+line;tokens.length=0
  }
  function inline(id){
   let n=dom.nodes[id]
   if(n.text){for(let word of n.text.split(/(\s+)/))if(word)tokens.push({word,id});return}
   let s=style(id)
   if(s.display!=='inline'||s.padding||s.margin||s['border-width']||s.background!==initial.background||s.width!=='auto'||s.height!=='auto'||s.overflow==='hidden')throw Error('Inline decorations or block inside inline @ offset '+n.start)
   n.kids.forEach(inline)
  }
  if(v.display==='flex'){
   const ids=node.kids
   if(ids.some(id=>dom.nodes[id].text||style(id).width==='auto'))throw Error('Flex requires explicit child widths @ offset '+node.start)
   let base=ids.map(id=>resolve(style(id).width,w)),total=base.reduce((x,y)=>x+y,0)
   const free=w-total-ids.reduce((s,id)=>s+extra(style(id)),0)-Math.max(0,ids.length-1)*v.gap
   const grow=ids.reduce((s,id)=>s+style(id)['flex-grow'],0)
   let at=X
   ids.forEach((id,k)=>{
    const fraction=free<0?base[k]/(total||1):style(id)['flex-grow']/(grow||1)
    const child=box(id,at,Y,w,Math.max(0,base[k]+free*fraction))
    at+=child.outerW+v.gap;height=Math.max(height,child.outerH);children.push(child)
   })
  }else for(let id of node.kids){
   if(style(id).display==='inline')inline(id)
   else{flush();let child=box(id,X,Y+height,w);height+=child.outerH;children.push(child)}
  }
  flush()
  const h=v.height==='auto'?height:v.height,border=rect(x,y,w+2*e,h+2*e)
  if(border.w>16384||border.h>32768)throw Error('Layout limit')
  return cache[i]={id:i,key,children,glyphs,border,content:rect(X,Y,w,h),outerW:border.w+2*v.margin,outerH:border.h+2*v.margin,available,assigned}
 }
 const root=box(0,0,0,width)
 return {root,cache,hits,visited}
}
// Original five-column alphabet. Seven 5-bit rows per glyph.
const letters={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
 E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],
 I:[31,4,4,4,4,4,31],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
 Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],
 2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
 6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
 '$':[4,15,20,14,5,30,4],'.':[0,0,0,0,0,12,12],':':[0,12,12,0,12,12,0],'-':[0,0,0,31,0,0,0],'/':[1,1,2,4,8,16,16],
 '>':[0,8,4,2,4,8,0],'?':[14,17,1,2,4,0,4]
}
function rgba(hex){
 let s=hex.slice(1)
 if(s.length===3)s=s.replace(/./g,c=>c+c)
 if(s.length===6)s+='ff'
 return [0,2,4,6].map(j=>parseInt(s.slice(j,j+2),16))
}
function ink(op,x,y){
 if(!op.ch)return true
 const h=letters[op.ch.toUpperCase()]||letters['?'],k=op.box.h/8
 return !!(h[Math.floor((y-op.box.y)/k)]&(16>>Math.floor((x-op.box.x)/k)))
}
function paint(state){
 const {width,height,styles,root}=state,ops=[],pixels=new Uint8ClampedArray(width*height*4)
 let work=0
 function walk(node,clip,chain){
  const {id,border:b,children,glyphs}=node,v=styles[id].v,m=v['border-width']
  function draw(kind,box,color,source=id,ch){
   const tint=rgba(color)
   if(!tint[3])return
   const op={kind,box,color,source,ch,clip,chain,owner:id}
   ops.push(op)
   const area=intersect(box,clip),x0=Math.ceil(area.x-.5),x1=Math.ceil(area.x+area.w-.5),y0=Math.ceil(area.y-.5),y1=Math.ceil(area.y+area.h-.5)
   work+=(x1-x0)*(y1-y0)
   if(work>8000000)throw Error('Paint limit')
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    if(!ink(op,x+.5,y+.5))continue
    let j=(y*width+x)*4,alpha=tint[3]/255,under=pixels[j+3]/255*(1-alpha)
    for(let k=0;k<3;k++)pixels[j+k]=Math.round((tint[k]*alpha+pixels[j+k]*under)/(alpha+under))
    pixels[j+3]=Math.round(255*(alpha+under))
   }
  }
  draw('background',b,v.background)
  if(m)for(let strip of [rect(b.x,b.y,b.w,m),rect(b.x,b.y+b.h-m,b.w,m),rect(b.x,b.y+m,m,b.h-2*m),rect(b.x+b.w-m,b.y+m,m,b.h-2*m)])draw('border',strip,v['border-color'])
  if(v.overflow==='hidden'){
   const padding=rect(b.x+m,b.y+m,b.w-2*m,b.h-2*m)
   clip=intersect(clip,padding);chain=chain.concat({id,box:padding})
  }
  for(const g of glyphs)draw('glyph',rect(g.x,g.y,g.size*5/8,g.size),styles[g.id].v.color,g.id,g.ch)
  for(const child of children)walk(child,clip,chain)
 }
 walk(root,rect(0,0,width,height),[])
 return {pixels,ops,work}
}
function renderPage(html,css,width=400,height=304,prev=null){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1024||height>1024)throw Error('Viewport')
 const same=prev&&prev.html===html&&prev.width===width&&prev.height===height?prev:null
 const dom=same?same.dom:parse(html),list=rules(css),style=cascade(dom,list,same)
 const state={html,css,width,height,dom,list,...style,...layout(dom,style.styles,width,same)}
 return Object.assign(state,paint(state))
}
function trace(s,x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=s.width||y<0||y>=s.height)throw Error('Pixel')
 const j=4*(y*s.width+x),rgba=Array.from(s.pixels.slice(j,j+4)),visible=[],lost=[]
 for(let [index,op] of s.ops.entries()){
  const u=x+.5,v=y+.5
  const covered=inside(op.box,u,v)&&ink(op,u,v)
  if(covered&&inside(op.clip,u,v))visible.push({index,op})
  if(op.chain.length&&u>=op.box.x-4&&u<=op.box.x+op.box.w+4&&v>=op.box.y-4&&v<=op.box.y+op.box.h+4){
   // Include only actual ink outside the recorded clip, at most four pixels away.
   let d=5,point
   for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
    const a=u+dx,b=v+dy
    if(Math.abs(dx)+Math.abs(dy)>=d||!inside(op.box,a,b)||inside(op.clip,a,b)||!ink(op,a,b))continue
    d=Math.abs(dx)+Math.abs(dy);point=[a,b]
   }
   if(point){
    const blockers=op.chain.filter(t=>!inside(t.box,...point))
    if(blockers.length)lost.push({index,op,d,point,blockers})
   }
  }
 }
 let transmission=1
 for(let i=visible.length-1;i>=0;i--){
  const v=visible[i];v.weight=transmission*parseIntColor(v.op.color);transmission-=v.weight
 }
 function parseIntColor(c){return c.length===9?parseInt(c.slice(7),16)/255:1}
 lost.sort((a,b)=>a.d-b.d||b.index-a.index)
 return {x,y,rgba,visible,lost}
}
