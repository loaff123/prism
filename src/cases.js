const cases=[
 {name:'Rail ticket',zh:'车票',id:'fare',fix:182,html:`<article class="pass">
 <header>NORTH / 07   EXPRESS</header>
 <div class="route">YRK > EDI</div>
 <section class="row">
  <div class="info">SEAT 18A</div>
  <div class="price" id="fare">$128.50</div>
 </section>
 <footer>12 JUL / 08:45 / GATE C</footer>
</article>`,
 css:`.pass { margin: 12px; background: #fff0b5; }
header { padding: 14px; background: #163d43; color: #efffb9; }
.route { font-size: 40px; padding: 18px; }
.row { display: flex; padding: 14px; gap: 10px; }
.info { width: 128px; padding: 4px; }
.price { width: 182px; font-size: 32px; overflow: hidden; color: #9d3022; }
#fare { width: 89px; }
footer { padding: 14px; background: #ffc772; }
.unused { margin: 50px; }`},
 {name:'Dispatch',zh:'包裹单',id:'code',fix:228,html:`<main>
 <header>PARCEL LOG</header>
 <section><div id="code">RX-840-42</div></section>
 <p>PRIORITY</p>
</main>`,css:`main { margin: 12px; padding: 18px; background: #cbebea; }
header { font-size: 24px; }
section { padding: 12px; overflow: hidden; }
section > div { width: 85%; color: #183d78; }
#code { width: 110px; overflow: hidden; font-size: 32px; }
p { border-width: 3px; padding: 12px; }`},
 {name:'Overprint',zh:'叠印',id:'layer',fix:246,html:`<article>
 <header>PRINT LAB</header>
 <section><div id="layer">OVERPRINT</div></section>
 <aside>CYAN 50%</aside>
</article>`,css:`article { margin: 12px; background: #ffe8ee; padding: 15px; }
header { padding: 16px; background: #743661; color: #fff; }
section { height: 14px; }
article div { width: 276px; }
#layer { overflow: hidden; font-size: 32px; width: 116px; }
aside { padding: 28px; background: #00cad680; }`}
]
function byId(s,id){return s.dom.nodes.find(n=>n.attrs&&n.attrs.id===id)}
function declaration(s,node,property){
 let at=node
 while(at){
  const list=s.styles[at.id].from[property]
  if(list)return {id:at.id,list}
  if(!['color','font-size'].includes(property))break
  at=s.dom.nodes[at.parent]
 }
 return null
}
function patch(s,id,width){
 const node=byId(s,id),winner=node&&declaration(s,node,'width')
 if(!winner)throw Error('No editable width')
 const field=winner.list[0]
 return s.css.slice(0,field.at)+width+'px'+s.css.slice(field.end)
}
function miss(s,id){
 const node=byId(s,id)
 if(!node||!s.cache[node.id])return null
 const box=s.cache[node.id].content
 for(let op of s.ops){
  if(op.kind!=='glyph'||!op.chain.some(c=>c.id===node.id))continue
  for(let x=Math.max(Math.ceil(box.x+box.w-.5),Math.ceil(op.box.x-.5));x<op.box.x+op.box.w&&x<s.width;x++)
   for(let y=Math.ceil(op.box.y-.5);y<op.box.y+op.box.h&&y<s.height;y++)
    if(ink(op,x+.5,y+.5)&&!inside(op.clip,x+.5,y+.5))
     return {x,y,ch:op.ch,width:box.w}
 }
 return null
}
function compare(a,b){
 const same=JSON.stringify(a.root)===JSON.stringify(b.root)&&JSON.stringify(a.ops)===JSON.stringify(b.ops)&&
  JSON.stringify(a.styles)===JSON.stringify(b.styles)&&a.pixels.length===b.pixels.length&&a.pixels.every((x,i)=>x===b.pixels[i])
 if(!same)throw Error('Incremental mismatch')
 return true
}
function delta(a,b){
 let changes=[]
 if(a.html!==b.html)return changes
 for(const c of a.cache){
  if(!c)continue
  const d=b.cache[c.id]
  if(!d||JSON.stringify(c.border)!==JSON.stringify(d.border))changes.push({id:c.id,before:c.border,after:d?d.border:null})
 }
 return changes
}
function reduceCase(original,id,fix){
 let state=original,tries=0
 const before=miss(state,id)
 if(!before)throw Error('No clipping witness')
 function holds(s){
  const found=miss(s,id)
  if(!found||found.ch!==before.ch||found.width!==before.width)return false
  const out=renderPage(s.html,patch(s,id,fix),s.width,s.height)
  const t=trace(out,found.x,found.y)
  return out.cache[byId(out,id).id].content.w===fix&&!miss(out,id)&&
    t.visible.some(v=>v.op.ch===found.ch&&v.weight>0&&v.op.owner===byId(out,id).id)
 }
 if(!holds(state))throw Error('No width witness')
 let changed=true
 while(changed&&tries<256){
  changed=false
  const cuts=state.dom.nodes.slice(1).map(n=>['html',n.start,n.end,''])
  for(const n of state.dom.nodes.slice(1))if(n.kids&&n.kids.length){
   const body=state.html.slice(n.openEnd,state.html.lastIndexOf('</',n.end-1))
   cuts.push(['html',n.start,n.end,body])
  }
  for(let rule of state.list){
   cuts.push(['css',rule.start,rule.end])
   for(let prop of rule.decl)cuts.push(['css',prop.start,prop.end])
  }
  for(let [key,a,b,insert=""] of cuts){
   if(++tries>256)break
   const input={html:state.html,css:state.css};input[key]=input[key].slice(0,a)+insert+input[key].slice(b)
   try{
    const s=renderPage(input.html,input.css,state.width,state.height)
    if(holds(s)){state=s;changed=true;break}
   }catch{}
  }
 }
 const compact=renderPage(state.html.trim(),state.css.trim().replace(/;+\s*;+/g,';').replace(/\{\s*;+/g,'{').replace(/\n\s*\n/g,'\n'),state.width,state.height)
 if(holds(compact))state=compact
 return {html:state.html,css:state.css,fixed:patch(state,id,fix),witness:miss(state,id),tries}
}
function culprit(s,x,y){
 const t=trace(s,x,y)
 let node=t.lost.length?t.lost[0].blockers.slice(-1)[0].id:t.visible.length?t.visible[t.visible.length-1].op.owner:0
 if(!node)for(let box of s.cache)if(box&&inside(box.border,x+.5,y+.5))node=box.id
 return {t,node}
}
