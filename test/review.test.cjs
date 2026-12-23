const test=require('node:test'),assert=require('node:assert/strict')
const {read,compare}=require('../src/core.cjs')
const base=()=>read('examples/base/demo.eprj3')
test('新增删除、BOM、属性、网络和原始证据',()=>{
 const r=compare(base(),read('examples/next/demo.eprj3'))
 assert.deepEqual(r.changes.map(c=>c.kind),['属性','物料','网络','删除','新增'])
 assert.match(r.changes[2].before.ev.raw,/"padNet":"IN"/)
 assert.equal(r.changes[2].after.value,'OUT')
})
test('无变化',()=>assert.equal(compare(base(),base()).status,'可比范围内无变化'))
test('缺少映射不算断网或相同',()=>{
 const b=base();delete Object.values(b.parts)[0].nets['1']
 const r=compare(base(),b);assert.equal(r.changes.length,0);assert.match(r.status,/不足/)
})
test('文件缺失',()=>assert.throws(()=>read('examples/missing.eprj3'),/ENOENT/))
test('不接受非工程 JSON',()=>assert.throws(()=>read('package.json'),/folder/))
test('结果可重复',()=>assert.deepEqual(compare(base(),base()),compare(base(),base())))
