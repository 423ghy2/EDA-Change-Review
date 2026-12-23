const fs=require('node:fs'),path=require('node:path')
const {read,compare}=require('./src/core.cjs')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function html(r){
 const evidence=t=>t?'<details><summary>'+esc(JSON.stringify(t.value))+'</summary><pre>'+esc(t.ev.loc+'\n'+t.ev.raw)+'</pre></details>':'—'
 const desc=x=>esc(x.index)+' · '+Object.keys(x.parts).length+' 条位号记录 · '+Object.values(x.parts).reduce((n,p)=>n+Object.keys(p.nets).length,0)+' 个网络映射'
 return `<!doctype html><html lang=zh-CN><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>工程变更审查</title><style>
 body{font:15px/1.65 "Microsoft YaHei",sans-serif;color:#183449;background:#f2f6f8;margin:4% auto;padding:0 4%;max-width:1150px}header{background:#10374a;color:white;padding:28px;border-radius:12px}small{color:#73e5cd;letter-spacing:2px}h1{font-size:26px;margin:8px 0}table{width:100%;background:white;border-collapse:collapse;table-layout:fixed}td,th{padding:12px;text-align:left;border-bottom:1px solid #dae6eb;vertical-align:top;overflow-wrap:anywhere}summary{cursor:pointer;color:#00685f}pre{white-space:pre-wrap;font-size:12px}button,input{padding:8px;border:1px solid #aac4cb;background:white;border-radius:5px}button{cursor:pointer}section{margin:22px 0}aside{color:#864311} @media print{button,input{display:none}}
 </style><header><small>嘉立创EDA工程变更审查助手 / ECO</small><h1>${r.status} · ${r.changes.length} 项</h1>基线　${desc(r.baseline)}<br>改版　${desc(r.revision)}</header>
 <section>按文档和位号对齐。原理图与 PCB 分列，数量不可相加。网络仅比较有名焊盘映射，改名不代表实际改线。点击值查看原始行。</section>
 <input placeholder="搜索位号、字段或网络" oninput="for(let row of document.querySelectorAll('tbody tr'))row.hidden=!row.textContent.toLowerCase().includes(this.value.toLowerCase())">
 <button onclick="window.print()">打印 / PDF</button>
 <table><thead><tr><th style="width:13%">类别</th><th>对象 / 字段</th><th>基线</th><th>改版</th></tr></thead><tbody>${r.changes.map((c,i)=>`<tr><td><label><input type=checkbox> ${i+1} ${c.kind}</label></td><td>${esc(c.key)}<br><b>${esc(c.field)}</b></td><td>${evidence(c.before)}</td><td>${evidence(c.after)}</td></tr>`).join('')}</tbody></table>
 <aside><h3>待核实 · ${r.unknown.length}</h3>${r.unknown.map(x=>'<div>'+esc(x)+'</div>').join('')}</aside>
 <p>建议核对替代料与封装、复查受影响网络和图板同步。复核勾选仅本页有效。完整快照及文件 SHA-256 见 <a href="diff.json">diff.json</a>。</p></html>`
}
try{
 const [a,b,out]=process.argv.slice(2)
 if(!out)throw Error('node review.cjs 基线.eprj3 改版.eprj3 新输出目录')
 const r=compare(read(a),read(b))
 fs.mkdirSync(path.dirname(out),{recursive:true})
 fs.mkdirSync(out)
 fs.writeFileSync(path.join(out,'diff.json'),JSON.stringify(r,null,2))
 fs.writeFileSync(path.join(out,'report.html'),html(r))
 console.log(r.status,r.changes.length,'待核实',r.unknown.length,out)
}catch(e){console.error('审查失败',e.message);process.exitCode=1}

