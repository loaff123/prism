self.onmessage=e=>{
 try{
  const {html,css,id,fix}=e.data
  self.postMessage({result:reduceCase(renderPage(html,css),id,fix)})
 }catch(err){self.postMessage({error:err.message})}
}
