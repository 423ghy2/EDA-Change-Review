const fs=require('node:fs')
for(const rev of ['base','next']){
 const next=rev==='next',dir='examples/'+rev
 fs.mkdirSync(dir+'/pcb',{recursive:true})
 const uuid='1111111111111111'
 fs.writeFileSync(dir+'/demo.eprj3',JSON.stringify({name:'demo',format:'folder',profile:{pcbs:{[uuid]:{title:'Demo',uuid}}}},null,2))
 let rows=[]
 function add(type,id,data){rows.push(JSON.stringify({type,id})+'||'+JSON.stringify(data)+'|')}
 add('DOCHEAD',undefined,{docType:'DEVICE',uuid:'d'})
 add('META','META',{attributes:{Manufacturer:'Demo'}})
 add('DOCHEAD',undefined,{docType:'PCB',uuid})
 for(const ref of ['R1',next?'R3':'R2']){
 add('COMPONENT',ref,{attrs:{}})
 const change=next&&ref==='R1'
 for(const [key,value] of Object.entries({Designator:ref,Device:'d',Value:change?'22k':'10k',Note:change?'verify':'ok'}))add('ATTR',ref+key,{parentId:ref,key,value})
 add('PAD_NET',JSON.stringify(['PAD_NET',ref,'1','e1']),{padNet:change?'OUT':'IN'})
 }
 fs.writeFileSync(dir+'/pcb/Demo.epcb2',rows.join('\n'))
}
