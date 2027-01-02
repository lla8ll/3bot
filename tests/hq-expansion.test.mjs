import test from 'node:test'
import assert from 'node:assert/strict'
import {validProjects,scan} from '../hq/api/hq.js'
import handler from '../hq/api/hq.js'
const legacy=['3bot','rafeqi','3bot-blog','3bot-notes','hafizati','3bot-salary','3bot-player','markabati','hq']
const names=[...legacy,'3bot-card','3bot-family','3bot-goals']
const state=ids=>Object.fromEntries(ids.map(n=>[n,{revision:0,holder:null}]))
test('accept exact old/new schemas, reject invalid payload',()=>{
 assert.ok(validProjects(state(legacy)));assert.ok(validProjects(state(names)))
 assert.ok(!validProjects(state(names.slice(1))));assert.ok(!validProjects({...state(names),extra:{revision:0,holder:null}}))
 for(const revision of [-1,1.2,1e12,'1'])assert.ok(!validProjects({...state(names),hq:{revision,holder:null}}))
 assert.ok(!validProjects({...state(names),hq:{revision:0,holder:'other'}}))
 assert.ok(!validProjects({...state(names),hq:{revision:0,holder:null,secret:'x'}}))
})
test('uncredentialed sync and read remain denied',async()=>{
 let status;const res={setHeader(){},status(n){status=n;return this},end(){return this}}
 await handler({method:'POST',headers:{},body:{action:'sync',projects:state(names)}},res);assert.equal(status,401)
 await handler({method:'POST',headers:{},body:{action:'read'}},res);assert.equal(status,401)
})
test('scan includes all 12 with correct repo mapping, hidden app and TV',async()=>{
 const repos=['3bot-card','3bot-family','3bot-goals','3bot-vehicles','3bot-blog','3bot-notes','hafizati','3bot-salary']
 const item=repo=>({tag:'v1.0.0',url:'https://github.com/lla8ll/'+repo+'/releases/download/v1.0.0/app.apk',bytes:123,name:'app.apk'})
 const catalog={apps:repos.map(repo=>({repoUrl:'https://github.com/lla8ll/'+repo,android:{version:'v1.0.0',apk:item(repo).url,apkBytes:123}}))}
 const live=Object.fromEntries(repos.map(r=>[r,item(r)]))
 const original=globalThis.fetch
 globalThis.fetch=async url=>{
  if(url.includes('raw.githubusercontent'))return {ok:true,json:async()=>catalog}
  if(url.endsWith('/api/android'))return {ok:true,json:async()=>live}
  if(url.endsWith('/player'))return {status:302,headers:{get:()=>item('3bot-player').url}}
  if(url.endsWith('/commits/main'))return {ok:true,json:async()=>({sha:'fake-head'})}
  if(url.endsWith('/releases/latest')){const r=url.split('/')[5];return {ok:true,json:async()=>({tag_name:'v1.0.0',assets:[{name:'app.apk',state:'uploaded',browser_download_url:item(r).url,size:123}]})}}
  return {ok:true,url,body:{cancel:async()=>{}}}
 }
 try{const rows=await scan();assert.deepEqual(Object.keys(rows),names);for(const r of ['3bot-card','3bot-family','3bot-goals','markabati','3bot-player','3bot-blog','3bot-notes','hafizati','3bot-salary'])assert.equal(rows[r].match,true,r);assert.equal(rows.rafeqi.match,null);assert.equal(rows.hq.match,null)}finally{globalThis.fetch=original}
})
