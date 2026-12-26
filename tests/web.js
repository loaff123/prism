(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),checks=[],report={checks,width:innerWidth,ua:navigator.userAgent}
 function ok(v,k){if(!v)throw Error(k);checks.push(k)}
 const shot=async k=>{await wait(230);document.title='shot-'+k;await wait(480)}
 const fits=()=>document.documentElement.scrollWidth<=innerWidth,hit=id=>$(id).click()
 try{
  ok(document.documentElement.lang==='en'&&fits(),'English fits')
  const m=miss(page,'fare'),box=canvas.getBoundingClientRect()
  canvas.dispatchEvent(new MouseEvent('click',{clientX:box.left+(m.x+.5)*box.width/400,clientY:box.top+(m.y+.5)*box.height/304}))
  report.point=[probeX,probeY,box.width,box.height,$('clipped').textContent,$('rules').textContent]
  ok($('clipped').textContent.includes('8')&&$('rules').textContent.includes('specificity'),'click and losing width')
  await shot('ticket')
  $('rules').firstChild.click()
  ok($('css').value.slice($('css').selectionStart,$('css').selectionEnd)==='width: 89px','source selection')
  hit('edge');let before=trace(page,probeX,probeY)
  hit('fix');ok(!miss(page,'fare')&&lastDiff.length&&page.hits>0,'incremental fix')
  ok(trace(page,probeX,probeY).rgba.join()!==before.rgba.join(),'changed pixel')
  window.scrollTo(0,0);await shot('fixed')
  hit('fix');hit('reduce');hit('reduce');ok(!worker,'cancel')
  hit('reduce')
  for(let i=0;i<200&&worker;i++)await wait(25)
  ok(reduction&&reduction.witness.width===89,'reduced')
  let file=await (await fetch($('download').href)).json()
  ok(file.reduction.fixed.includes('182px')&&$('download').download==='prism-case.json','download')
  hit('auto');$('css').value+='p{width:5em}';$('css').dispatchEvent(new Event('input'))
  await wait(300);ok(paused&&!$('diagnostic').textContent,'paused edit')
  hit('run');ok($('diagnostic').textContent.includes('Unsupported'),'invalid diagnosed')
  for(let i of [1,2]){
   $('example').value=i;$('example').dispatchEvent(new Event('change'));hit('fix');ok(!miss(page,cases[i].id),'case '+i)
  }
  hit('reset');canvas.focus();let x=probeX;canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));ok(probeX===x+1,'keyboard')
  hit('lang');window.scrollTo(0,0);ok(fits()&&$('title').textContent.includes('像素'),'Chinese fits')
  await shot('zh')
  ok([...document.querySelectorAll('button,input,textarea,a,select,canvas')].every(e=>e.textContent.trim()||e.getAttribute('aria-label')||e.labels&&e.labels.length),'named controls')
 }catch(e){report.error=e.message+' '+e.stack}
 await fetch('./result',{method:'POST',body:JSON.stringify(report)})
})()
