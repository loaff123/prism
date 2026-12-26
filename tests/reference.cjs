// Independent reference fixture. Inputs are constant test strings, never visitor content.
const {renderPage}=require('../src/load.cjs'),fs=require('node:fs')
let html='<main><section><div></div><aside></aside></section><header><article></article></header><p>FARE 82</p></main>'
let css='main{width:240px;height:144px;background:#ffffff}section{display:flex;width:200px;padding:8px}div{width:25%;height:44px;background:#974248}aside{width:50px;flex-grow:1;height:44px;background:#226f67}header{width:88px;overflow:hidden;border-width:2px;border-color:#192d37}article{width:150px;height:22px;background:#e4cd58}p{font-size:16px;color:#192d37}'
const r=renderPage(html,css,240,144)
fs.writeFileSync('dist/reference.rgba',r.pixels)
fs.writeFileSync('dist/reference.json',JSON.stringify(r.cache.filter(v=>v&&v.id).map(v=>v.border)))
const page='<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>Reference</title><style>*{margin:0;padding:0;border:0 solid #000;box-sizing:content-box;min-width:0;font-family:"DejaVu Sans Mono",monospace;line-height:16px}'+css+'</style></head><body>'+html+
 '<script>onload=()=>{const list=[...document.querySelectorAll("main,main *")].map(x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});fetch("./result",{method:"POST",body:JSON.stringify({list,dpr:devicePixelRatio,width:innerWidth,height:innerHeight,colors:["div","aside","article"].map(q=>getComputedStyle(document.querySelector(q)).backgroundColor)})})}</script></body></html>'
fs.writeFileSync('dist/reference.html',page)
