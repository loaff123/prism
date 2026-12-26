const $=name=>document.getElementById(name),say=(id,s)=>$(id).textContent=s,L=(en,zh)=>cn?zh:en
let cn=false,which=0,page=null,probeX=0,probeY=0,lastDiff=[],editTimer,paused=false,worker=null,reduction=null,undo=null
const canvas=$('screen'),context=canvas.getContext('2d')
function label(id){
 const n=page.dom.nodes[id]
 if(n.tag==='#text')return label(n.parent)
 return n.tag+(n.attrs.id?'#'+n.attrs.id:'')+' ['+n.id+']'
}
const boxText=b=>b?[b.x,b.y,b.w,b.h].map(v=>+v.toFixed(2)).join(', '):'—'
function locate(s,i){
 const lines=s.slice(0,i).split('\n')
 return lines.length+':'+(lines[lines.length-1].length+1)
}
function choose(id,start,end){
 const area=$(id)
 if(area.value!==page[id])return
 area.focus();area.setSelectionRange(start,end);area.scrollTop=Math.max(0,(area.value.slice(0,start).split('\n').length-3)*20)
}
function point(x,y){
 probeX=Math.max(0,Math.min(399,Math.floor(x)));probeY=Math.max(0,Math.min(303,Math.floor(y)))
 const {t,node}=culprit(page,probeX,probeY),{visible,lost,rgba}=t
 const target=page.dom.nodes[node],candidate=lost[0],last=visible[visible.length-1]
 $('pin').style.left=((probeX+.5)/4)+'%';$('pin').style.top=((probeY+.5)/3.04)+'%'
 say('coord',probeX+', '+probeY)
 $('color').style.background='rgba('+rgba.slice(0,3).join(',')+','+rgba[3]/255+')'
 const box=page.cache[node],prop=$('prop').value
 let id=node
 if(['color','font-size'].includes(prop)&&(candidate||last))id=(candidate||last).op.source
 const explanation=declaration(page,page.dom.nodes[id],prop)
 say('source',label(node)+' · HTML '+locate(page.html,target.start)+'\n'+L('Content','内容框')+' ['+boxText(box.content)+']\n'+L('Available','父级可用')+' '+box.available+' px'+(box.assigned===undefined?'':' · flex '+box.assigned+' px')+
  (explanation&&explanation.id!==node?'\n'+L('From ','来源 ')+label(explanation.id):''))
 const list=$('rules')
 list.textContent=''
 if(explanation)for(const field of explanation.list){
  let b=document.createElement('button')
  b.textContent=field.selector+'  '+field.raw+'  · '+L(field.why,{wins:'胜出',specificity:'优先级较低','later declaration':'后续声明覆盖'}[field.why])+'\nCSS '+locate(page.css,field.start)+' ['+field.score.join(',')+']'
  b.onclick=()=>choose('css',field.start,field.end)
  list.append(b)
 }else list.textContent=L('Default · ','默认 · ')+page.styles[id].v[prop]
 const describe=op=>label(op.source)+' '+L(op.kind,{glyph:'字形',border:'边框',background:'背景'}[op.kind])+(op.ch?' “'+op.ch+'”':'')
 say('painted','RGBA '+rgba.join(' ')+'\n'+(visible.length?visible.map(v=>'#'+v.index+' '+describe(v.op)+' '+v.op.color+' · '+(100*v.weight).toFixed(1)+'%\n'+L('clip ','裁切 ')+boxText(v.op.clip)).join('\n'):L('Transparent','透明')))
 say('clipped',lost.length?lost.map(v=>'#'+v.index+' '+describe(v.op)+' · '+v.d+' px\n'+v.blockers.map(b=>label(b.id)+' ['+boxText(b.box)+']').join('\n')).join('\n'):L('None within 4 px.','4 像素内无候选。'))
 const ex=cases[which],m=miss(page,ex.id)
 say('why',candidate?L('Clipped by ','裁切来自 ')+label(node):last?L('Painted by ','绘制来自 ')+label(last.op.source):L('No paint at this point','此处没有绘制'))
 say('hint',candidate?L('The glyph or box reached this edge. The clip excluded its ink. Select the winning rule to locate it.','字形或盒子延伸到边缘，裁切区域排除了它。选择胜出的规则定位源码。'):L('Pick any pixel. Use the arrows to move one pixel at a time.','点击任意像素，方向键逐像素移动。'))
 const host=byId(page,ex.id)
 $('fix').disabled=!undo&&(!host||!declaration(page,host,'width'))
 say('fix',undo?L('Restore previous width','还原原宽度'):L('Set #','设置 #')+ex.id+' → '+ex.fix+' px')
 $('reduce').disabled=!worker&&!m;$('edge').disabled=!m
 save()
}
function save(){
 const a=$('download')
 if(a.href)URL.revokeObjectURL(a.href)
 const file={version:'P1',caseIndex:which,html:page.html,css:page.css,point:[probeX,probeY],diff:lastDiff,reduction}
 a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));a.download='prism-case.json'
}
function messages(){
 const words={title:L('Where did the pixels go?','像素去哪了？'),lang:L('简中','EN'),reset:L('Reset','重置'),edge:L('Find cut edge','定位裁边'),auto:paused?L('Resume edits','继续编辑'):L('Pause edits','暂停更新'),run:L('Apply','应用'),output:L('CPU bitmap','CPU 位图'),property:L('Cascade','层叠'),probe:L('Pixel history','像素历史'),visible:L('Paint at pixel','像素处绘制'),lost:L('Clipped candidates','裁掉的候选'),reduce:worker?L('Cancel','取消'):L('Reduce example','缩小例子'),download:L('Save case','下载案例'),reduceLabel:L('Reproduce the width difference','复现宽度差异')}
 for(const k in words)say(k,words[k])
 for(let k of ['example','screen','prop'])$(k).setAttribute('aria-label',L(k,{example:'案例',screen:'位图',prop:'属性'}[k]))
 $('example').innerHTML=cases.map((c,i)=>'<option value="'+i+'">'+L(c.name,c.zh)+'</option>').join('');$('example').value=which
 say('info',L('Prism P1 · Live subset renderer. Click a rule to select its source. No network, page scripts or native layout. Reduction preserves a clipped glyph and its width change. Ctrl + Enter applies edits.','Prism P1 · 现场渲染受限子集。点击规则选择源码。无网络、页面脚本或宿主排版。缩减保留被裁字形及宽度变化。Ctrl + Enter 应用。'))
 say('engine',L('Layout visits ','布局访问 ')+page.visited+L(' · reused ',' · 复用 ')+page.hits+L(' · paint ops ',' · 绘制 ')+page.ops.length)
 say('diff',lastDiff.map(x=>label(x.id)+'\n'+boxText(x.before)+' → '+boxText(x.after)).join('\n'))
 say('small',reduction?reduction.html+'\n'+reduction.css+'\n'+L('After','修改后')+'\n'+reduction.fixed:'')
 point(probeX,probeY)
}
function cancel(){if(worker)worker.terminate();worker=null;clearTimeout(editTimer)}
function apply(seek=false,keepUndo=false){
 cancel();say('status','')
 try{
  const h=$('html').value,c=$('css').value
  const s=renderPage(h,c,400,304,page)
  if(page&&page.html===h)compare(s,renderPage(h,c))
  lastDiff=page?delta(page,s):[];page=s;reduction=null
  context.putImageData(new ImageData(s.pixels,400,304),0,0)
  if(!keepUndo)undo=null
  say('diagnostic','')
  if(seek)findEdge()
  messages()
 }catch(e){say('diagnostic',L('Last valid bitmap · ','保留上一张有效位图 · ')+e.message)}
}
function findEdge(){
 const m=miss(page,cases[which].id)
 if(m){probeX=m.x;probeY=m.y;$('prop').value='width';point(m.x,m.y)}
}
function loadCase(i){
 which=i;const c=cases[i];page=null;paused=false
 $('html').value=c.html;$('css').value=c.css;apply(true)
}
$('fix').onclick=()=>{
 const c=cases[which]
 if($('html').value!==page.html||$('css').value!==page.css){say('diagnostic',L('Apply edits first.','请先应用编辑。'));return}
 if(undo){$('css').value=undo;undo=null}
 else{undo=page.css;$('css').value=patch(page,c.id,c.fix)}
 apply(false,true)
}
$('reduce').onclick=()=>{
 if(worker){cancel();say('status','');messages();return}
 const c=cases[which]
 const url=URL.createObjectURL(new Blob([workerText],{type:'text/javascript'}))
 worker=new Worker(url);URL.revokeObjectURL(url)
 worker.onmessage=e=>{cancel();reduction=e.data.result||null;say('status',reduction?L('Rechecked · ','已复核 · ')+reduction.tries:e.data.error);messages()}
 worker.onerror=()=>{cancel();say('status','Worker error');messages()}
 worker.postMessage({html:page.html,css:page.css,id:c.id,fix:c.fix});messages()
}
$('reset').onclick=()=>loadCase(which)
$('edge').onclick=findEdge
$('lang').onclick=()=>{cn=!cn;messages()}
$('example').onchange=e=>loadCase(+e.target.value)
$('prop').onchange=()=>point(probeX,probeY)
$('run').onclick=()=>apply()
$('auto').onclick=()=>{paused=!paused;clearTimeout(editTimer);if(!paused)apply();messages()}
for(let area of [$('css'),$('html')])area.oninput=()=>{cancel();if(!paused)editTimer=setTimeout(()=>apply(),220)}
canvas.onclick=e=>{const b=canvas.getBoundingClientRect();point((e.clientX-b.left)/b.width*400,(e.clientY-b.top)/b.height*304)}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey&&e.key==='Enter'){e.preventDefault();apply();return}
 if(e.target!==canvas)return
 const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(step){e.preventDefault();point(probeX+step[0],probeY+step[1])}
})
loadCase(0)
