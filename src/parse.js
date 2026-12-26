'use strict';
function problem(source,index,reason){
 const lines=source.slice(0,index).split('\n')
 throw Error(reason+' @ '+lines.length+':'+(lines[lines.length-1].length+1))
}
function parse(html){
 if(html.length>8192)problem(html,8192,'Input limit')
 let nodes=[],comments=[],stack=[]
 function add(o){
  if(nodes.length>=128||stack.length>20)problem(html,o.start,'Tree limit')
  o.parent=stack.length?stack[stack.length-1].id:-1
  o.id=nodes.length;nodes.push(o)
  if(o.parent>=0)nodes[o.parent].kids.push(o.id)
  return o
 }
 stack.push(add({tag:'root',attrs:{},kids:[],start:0,end:html.length}))
 for(let i=0;i<html.length;){
  const s=html.slice(i),bad=reason=>problem(html,i,reason)
  if(s.startsWith('<!--')){
   const k=s.indexOf('-->',4);if(k<0)bad('Unclosed comment')
   comments.push([i,i+k+3]);i+=k+3;continue
  }
  if(s[0]!=='<'){
   const v=s.split('<',1)[0]
   if(/[^\x20-\x7e\n\r\t]|&/.test(v))bad('ASCII text only, no entities')
   if(v.trim())add({tag:'#text',text:v,start:i,end:i+v.length})
   i+=v.length;continue
  }
  const close=s.match(/^<\/([a-z]+)\s*>/)
  if(close){
   if(stack.length===1||stack[stack.length-1].tag!==close[1])bad('Unmatched end tag')
   i+=close[0].length;stack.pop().end=i;continue
  }
  const open=s.match(/^<(div|section|article|header|footer|p|span|strong|b|main|aside)(?=[\s>])/)
  if(!open)bad('Unsupported tag')
  const start=i,attrs=Object.create(null)
  i+=open[0].length
  while(!/^\s*>/.test(html.slice(i))){
   const a=html.slice(i).match(/^\s+(id|title|class)\s*=\s*(?:"([^"<>]*)"|'([^'<>]*)')/)
   if(!a||a[1] in attrs)bad('Attribute')
   attrs[a[1]]=a[2]===undefined?a[3]:a[2];i+=a[0].length
  }
  i=html.indexOf('>',i)+1
  stack.push(add({start,tag:open[1],attrs,kids:[],openEnd:i}))
 }
 if(stack.length>1)problem(html,stack.pop().start,'Unclosed element')
 return {nodes,comments}
}
function selector(s,source,index){
 const parts=s.trim().replace(/\s*>\s*/g,'>').split(/(>|\s+)/)
 const score=[0,0,0],tests=[]
 if(parts.length>31)problem(source,index,'Selector limit')
 for(let i=0;i<parts.length;i+=2){
  const v=parts[i],pieces=v.match(/^[a-z]+|^\*|[.#][a-zA-Z_][\w-]*/g)
  if(!pieces||pieces.join('')!==v)problem(source,index,'Selector')
  for(let p of pieces)if(p!=='*')score[p[0]==='#'?0:p[0]==='.'?1:2]++
  tests.push({pieces,child:parts[i-1]==='>'})
 }
 return {tests,score}
}
function matches(dom,node,rule){
 let ids=new Set([node.id])
 for(let k=rule.tests.length-1;k>=0;k--){
  let next=new Set()
  for(const id of ids){
   if(id<=0)continue
   const o=dom.nodes[id]
   if(!rule.tests[k].pieces.every(x=>x==='*'||(x[0]==='#'?o.attrs.id===x.slice(1):x[0]==='.'?(o.attrs.class||'').split(/\s+/).includes(x.slice(1)):o.tag===x)))continue
   if(k===0)return true
   for(let i=o.parent;i>0;i=dom.nodes[i].parent){next.add(i);if(rule.tests[k].child)break}
  }
  ids=next
 }
 return false
}
function parseValue(prop,v,css,i){
 const fail=()=>problem(css,i,'Unsupported '+prop)
 if(['color','background','border-color'].includes(prop)){
  if(!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v))fail()
  return v
 }
 if(prop==='display'&&/^(block|inline|flex)$/.test(v)||prop==='overflow'&&/^(hidden|visible)$/.test(v))return v
 if(['height','width'].includes(prop)&&v==='auto')return v
 if(prop==='flex-grow'&&/^\d+$/.test(v)&&+v<100)return +v
 if(prop==='width'&&/^\d+(\.\d+)?%$/.test(v)&&parseFloat(v)<=200)return v
 if(!['padding','margin','border-width','gap','font-size','width','height'].includes(prop)||!/^([0-9]+px|0)$/.test(v)||parseInt(v)>2048)fail()
 const n=parseInt(v)
 if(prop==='font-size'&&(n<8||n>48||n%8))fail()
 return n
}
function rules(css){
 if(css.length>8192)problem(css,8192,'Input limit')
 if(css.replace(/\/\*[\s\S]*?\*\//g,'').includes('/*'))problem(css,css.lastIndexOf('/*'),'Unclosed comment')
 let src=css.replace(/\/\*[\s\S]*?\*\//g,m=>' '.repeat(m.length)),out=[]
 for(let i=0;i<src.length;){
  if(/\s/.test(src[i])){i++;continue}
  const a=src.indexOf('{',i),b=src.indexOf('}',i)
  if(a<0||b<a)problem(css,i,'Rule braces')
  let decl=[],j=a+1
  for(let item of src.slice(a+1,b).split(';')){
   const start=j+item.search(/\S/),end=j+item.trimEnd().length
   if(item.trim()){
    const m=item.trim().match(/^([a-z-]+)\s*:\s*(\S+)$/)
    if(!m||decl.length>=64)problem(css,j,'Declaration')
    const prop=m[1],raw=m[2],at=end-raw.length
    decl.push({prop,raw,value:parseValue(prop,raw,css,at),start,at,end})
   }
   j+=item.length+1
  }
  for(let s of src.slice(i,a).split(',')){
   if(out.length>=96)problem(css,i,'Rule limit')
   out.push({start:i,end:b+1,name:s.trim(),...selector(s,css,i),decl})
  }
  i=b+1
 }
 if(out.reduce((total,r)=>total+r.decl.length,0)>512)problem(css,0,'Expanded rule limit')
 return out
}
