const fs=require('node:fs')
module.exports=Function(['parse','engine','cases'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+
 '\nreturn {parse,rules,renderPage,trace,byId,declaration,patch,compare,delta,miss,reduceCase,cases}')()
