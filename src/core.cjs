const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto')
const assert=require('node:assert/strict')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const sort=o=>Object.keys(o).sort()
function read(file){
 const root=fs.realpathSync(path.dirname(file)), files={}, parts=Object.create(null), gaps=[], docs=[]
 function load(name){
  const p=fs.realpathSync(path.join(root,name))
  assert(p.startsWith(root+path.sep),'路径越界')
  const b=fs.readFileSync(p)
  files[name]=hash(b)
  return new TextDecoder('utf8',{fatal:true}).decode(b)
 }
 const index=path.basename(file), project=JSON.parse(load(index)), pr=project.profile
 assert(project.format==='folder' && pr,'仅支持 folder 工程')
 function scan(name,type,id,scope){
  docs.push([type,id,name])
  const rows=new Map(), devices=new Map()
  let doc,found=0
  for(const [i,raw] of load(name).split(/\r?\n/).entries()){
   if(!raw.trim())continue
   const j=raw.indexOf('||'), loc=name+'#L'+(i+1)
   assert(j>0,loc)
   const h=JSON.parse(raw.slice(0,j)), body=raw.slice(j+2).replace(/\|$/,'')
   const d=body?JSON.parse(body):null, ev={loc,raw}
   if(h.type==='DOCHEAD'){
    doc=d
    if(doc.docType===type){assert.equal(doc.uuid,id,loc);found++}
   }else if(doc.docType==='DEVICE'&&h.type==='META'&&d)devices.set(doc.uuid,{d,ev})
   else if(doc.docType===type && ['COMPONENT','ATTR','PAD_NET'].includes(h.type)){
    assert(h.id,loc)
    const key=JSON.stringify([h.type,h.id])
    if(rows.has(key))throw Error('重复记录 '+loc)
    if(d)rows.set(key,{h,d,ev})
   }
  }
  assert.equal(found,1,'主文档缺失或重复 '+name)
  const all=[...rows.values()], attrs=new Map(), pads=new Map()
  for(const r of all){
   if(r.h.type==='ATTR'){
    if(!attrs.has(r.d.parentId))attrs.set(r.d.parentId,[])
    attrs.get(r.d.parentId).push(r)
   }
   if(r.h.type==='PAD_NET'){
    const [tag,parent,num]=JSON.parse(r.h.id)
    assert(tag==='PAD_NET'&&parent&&num!=null,r.ev.loc)
    if(!pads.has(parent))pads.set(parent,[])
    pads.get(parent).push({...r,num:String(num)})
   }
  }
  for(const {h,d,ev} of all.filter(r=>r.h.type==='COMPONENT')){
   const fields=Object.create(null), nets=Object.create(null)
   for(const a of attrs.get(h.id)||[]){
    assert(!Object.hasOwn(fields,a.d.key),'重复属性 '+a.ev.loc)
    fields[a.d.key]={value:a.d.value??null,ev:a.ev}
   }
   const ref=fields.Designator?.value
   if(!ref||String(ref).includes('?')){
    gaps.push(ev.loc+' 无确定位号，跳过（可能为图框或网络标识）');continue
   }
   const key=[type,scope,ref].join('/')
   assert(!parts[key],'重复位号 '+key)
   const dev=devices.get(fields.Device?.value)
   if(!dev)gaps.push(key+' 缺少嵌入器件')
   for(const [k,v] of Object.entries(dev?.d.attributes||{}))fields['库.'+k]={value:v,ev:dev.ev}
   for(const [k,v] of Object.entries(d.attrs||{}))fields['实例.'+k]={value:v,ev}
   for(const p of pads.get(h.id)||[]){
    const v=p.d.padNet
    if(typeof v!=='string'||!v.trim()){gaps.push(key+' 焊盘 '+p.num+' 网络名为空');continue}
    assert(!nets[p.num]||nets[p.num].value===v,'同号焊盘网络冲突 '+key)
    nets[p.num]={value:v,ev:p.ev}
   }
   if(type==='PCB'&&!sort(nets).length)gaps.push(key+' 无可用焊盘网络')
   if(!['Supplier Part','Manufacturer Part','Value','Name'].some(k=>fields[k]?.value||fields['库.'+k]?.value))gaps.push(key+' 缺少主要物料字段')
   parts[key]={id:h.id,ref,ev,fields,nets}
  }
 }
 for(const [id,p] of Object.entries(pr.pcbs||{}))scan('pcb/'+p.title+'.epcb2','PCB',id,id)
 for(const [id,p] of Object.entries(pr.sheets||{}))scan('sch/'+pr.schematics[p.schematic_uuid].name+'/'+p.title+'.esch2','SCH_PAGE',id,p.schematic_uuid)
 assert(docs.length,'无可读文档')
 if(!sort(parts).length)gaps.push('未找到有位号的元件')
 if(!Object.keys(pr.pcbs||{}).length)gaps.push('无 PCB，连接不可判定')
 return {index,files,docs,parts,gaps}
}
function compare(a,b){
 const changes=[],unknown=[...a.gaps.map(x=>'基线 '+x),...b.gaps.map(x=>'改版 '+x)]
 const union=(x,y)=>[...new Set([...sort(x),...sort(y)])].sort()
 const scopes=x=>new Set(x.docs.map(([t,id])=>t+'/'+id))
 const A=scopes(a),B=scopes(b)
 if([...A].some(k=>!B.has(k))||[...B].some(k=>!A.has(k)))unknown.push('文档 UUID 集合变化，增删可能来自文档重建')
 for(const key of union(a.parts,b.parts)){
  const x=a.parts[key],y=b.parts[key]
  if(!x||!y){changes.push({key,kind:x?'删除':'新增',field:'位号',before:x?.fields.Designator??null,after:y?.fields.Designator??null});continue}
  for(const group of ['fields','nets'])for(const field of union(x[group],y[group])){
   const before=x[group][field]??null,after=y[group][field]??null
   if(before?.value==null||after?.value==null){
    if(before?.value!==after?.value)unknown.push(key+' '+group+' / '+field+' 一侧缺值，见快照')
    continue
   }
   if(JSON.stringify(before.value)!==JSON.stringify(after.value))
    changes.push({key,kind:group==='nets'?'网络':/Part|Manufacturer|Value|Footprint|BOM|Supplier|Device|封装|型号|阻值|容值/i.test(field)?'物料':'属性',field,before,after})
  }
 }
 return {schema:1,status:changes.length?'发现变更':unknown.length?'未发现可确认差异，证据不足':'可比范围内无变化',changes,unknown,baseline:a,revision:b}
}
module.exports={read,compare}
