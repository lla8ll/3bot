import test from 'node:test';
import assert from 'node:assert/strict';
import { latest } from '../api/android.js';
import { apps, select } from '../public/android/releases.js';

function release(slug,tag='v2.10.0',name='new-release.apk') {
  return {draft:false,prerelease:false,tag_name:tag,assets:[{name,state:'uploaded',size:5242880,
    browser_download_url:'https://github.com/lla8ll/'+slug+'/releases/download/'+tag+'/'+name}]};
}
test('all eight repositories provide matching APK fields independently',async()=>{
  const data=await latest(async url=>{
    const slug=new URL(url).pathname.split('/')[3];
    if(slug==='hafizati') throw new Error('offline');
    return {ok:true,json:async()=>[release(slug,'v2.9.0'),release(slug)]};
  });
  assert.equal(Object.keys(data).length,7);
  assert.deepEqual([...apps].sort(),['hafizati','3bot-notes','3bot-blog','3bot-salary','3bot-card','3bot-family','3bot-goals','3bot-vehicles'].sort());
  assert.ok(!data.hafizati);
  for(const slug of apps) {
    const r=release(slug);
    const expected={tag:r.tag_name,name:'new-release.apk',bytes:5242880,url:r.assets[0].browser_download_url};
    assert.deepEqual(select(slug,[r]),expected);
    if(slug!=='hafizati') assert.deepEqual(data[slug],expected);
  }
});
test('pending, unsafe and ambiguous uploads never replace a good APK',()=>{
  const slug='3bot-salary', old=release(slug,'1.1.0'), next=release(slug), asset=next.assets[0];
  for(const r of [{...next,draft:true},{...next,prerelease:true},release(slug,'v2.10.0','debug.apk'),
    {...next,assets:[]},{...next,assets:[asset,asset]},release('rafeqi'),
    ...[{size:0},{state:'new'},{browser_download_url:'https://example.org/file.apk'}]
      .map(change=>({...next,assets:[{...asset,...change}]}))]) {
    assert.equal(select(slug,[r,old]).tag,'1.1.0');
  }
});

test('open page refresh updates four fields and total, ignores stale responses',async t=>{
  const nodes={}, total={}, slug='3bot-salary';
  const card={dataset:{app:slug,bytes:'1'},querySelector:key=>nodes[key]??={textContent:'v1.1.0'}};
  let poll, data={[slug]:select(slug,[release(slug)])};
  const globals={document:{querySelectorAll:()=>[card],getElementById:()=>total,addEventListener(){}},
    window:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},
    setInterval:(fn,ms)=>{poll=fn;assert.equal(ms,600000)},
    fetch:async()=>({ok:true,json:async()=>data})};
  for(const [key,value] of Object.entries(globals)){
    const old=globalThis[key];
    t.after(()=>{ if(old===undefined) delete globalThis[key]; else globalThis[key]=old });
    globalThis[key]=value;
  }
  await import('../public/android/update.js');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(nodes['.data bdi, small'].textContent,'v2.10.0');
  assert.equal(nodes.code.textContent,'new-release.apk');
  assert.equal(nodes['.data span, .salary-file span'].textContent,'5.00 ميجابايت');
  assert.equal(nodes.a.href,data[slug].url);
  assert.equal(total.textContent,'٥٫٠٠');
  data={[slug]:select(slug,[release(slug,'v2.9.0')])};
  await poll();
  assert.equal(nodes['.data bdi, small'].textContent,'v2.10.0');
});

test('browser keeps ambiguous/stale cached links, hides confirmed withdrawals and remembers them on revisit',async t=>{
 const slug='3bot-salary',newer=select(slug,[release(slug,'v2.0.0')]),older=select(slug,[release(slug,'v1.0.0')]);
 const names=['document','window','localStorage','setInterval','fetch'];const originals=Object.fromEntries(names.map(k=>[k,globalThis[k]]));t.after(()=>{for(const k of names){if(originals[k]===undefined)delete globalThis[k];else globalThis[k]=originals[k];}});
 let i=0;
 for(const mode of ['withdrawal','newer','stale','empty','partial','403','429','offline','revisit','revisit-empty']){
  const storage={};let data={[slug]:newer},proof={},online=true,poll;
  async function launch(base){const nodes={a:{href:base.url,removeAttribute(k){if(k==='href')delete this.href;},setAttribute(){}},'.data bdi, small':{textContent:base.tag},code:{textContent:base.name}};
   const card={dataset:{app:slug,bytes:String(base.bytes)},querySelector:k=>nodes[k]??={}};
   Object.assign(globalThis,{document:{querySelectorAll:()=>[card],getElementById:()=>({}),addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},setInterval:fn=>{poll=fn;},fetch:async url=>({ok:url.includes('?')?!['403','429'].includes(mode):online,json:async()=>url.includes('?')?proof:data})});
   await import('../public/android/update.js?case='+(++i));await new Promise(resolve=>setImmediate(resolve));return nodes;
  }
  let nodes=await launch(older);data=mode==='partial'?{}:{[slug]:mode==='newer'?newer:older};
  if(['withdrawal','revisit'].includes(mode))proof={withdrawn:newer,fallback:older};if(['empty','revisit-empty'].includes(mode))proof={withdrawn:newer,fallback:null};
  if(mode==='offline')online=false;
  await poll();if(mode.startsWith('revisit')){online=false;nodes=await launch(newer);}
  const expected=['withdrawal','revisit'].includes(mode)?older.url:['empty','revisit-empty'].includes(mode)?undefined:newer.url;assert.equal(nodes.a.href,expected,mode);
 }
});

test('withdrawal verification requires fresh exact evidence and live fallback',async()=>{
 const {verify}=await import('../api/android.js');
 const slug='3bot-salary',old=release(slug,'v2.0.0'),fallback=release(slug,'v1.0.0'),item=old.assets[0];
 for(const mode of ['withdrawal','no-fallback','403-list','429-exact','partial','still-present','unsafe','missing-asset','asset-pagination','404-no-proof']){
  const result=await verify(slug,old.tag_name,item.name,async url=>{
   if(url.includes('?per_page=15'))return {ok:mode!=='403-list',json:async()=>mode==='partial'?[{}]:mode==='no-fallback'?[]:[fallback]};
   if(url.includes('/tags/'))return mode==='429-exact'?{ok:false,status:429}:['missing-asset','asset-pagination','still-present'].includes(mode)?{ok:true,status:200,json:async()=>({...old,id:4})}:{ok:false,status:404};
   if(url.includes('/assets?'))return {ok:true,headers:{get:()=>mode==='asset-pagination'?'<next>; rel="next"':null},json:async()=>mode==='still-present'?[{name:item.name,state:'uploaded'}]:[]};
   if(url===item.browser_download_url)return {status:mode==='404-no-proof'?302:404};
   if(url===fallback.assets[0].browser_download_url)return {status:mode==='unsafe'?403:302};throw Error(url);
  });
  assert.equal(!!result,['withdrawal','no-fallback','unsafe','missing-asset'].includes(mode),mode);
  if(result){assert.equal(result.withdrawn.url,item.browser_download_url);assert.equal(result.fallback?.url,['withdrawal','missing-asset'].includes(mode)?fallback.assets[0].browser_download_url:undefined,mode);}
 }
 assert.equal(await verify('not-a-repo','v1.0.0','file.apk',()=>{throw new Error('must not fetch')}),null);
});

test('detail and home cards update only their APK link and preserve other cached app evidence',async t=>{
  const slug='3bot-card',other='3bot-goals';
  const old=select(slug,[release(slug,'v1.0.0')]),next=select(slug,[release(slug,'v1.1.0')]);
  const otherOld=select(other,[release(other,'v1.0.0')]);
  const external={href:'https://3bot.dev/MyID/'};
  const apk={href:old.url,removeAttribute(){},setAttribute(){}};
  const nodes={'a':external,'a[data-apk]':apk,'.data bdi, small':{textContent:old.tag},code:{textContent:old.name},'.data span, .salary-file span':{textContent:'old'}};
  const store={'3bot.android.withdrawn.v1':JSON.stringify({[other]:[otherOld.url]}),'3bot.android.downloads.v1':JSON.stringify({[other]:null})};
  const globals={document:{querySelectorAll:selector=>{assert.equal(selector,'[data-release-app]');return [{dataset:{app:'card',releaseApp:slug,bytes:String(old.bytes)},querySelector:k=>nodes[k]}]},getElementById:()=>null,addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},setInterval:()=>{},fetch:async()=>({ok:true,json:async()=>({[slug]:next})})};
  for(const [key,value] of Object.entries(globals)){const previous=globalThis[key];t.after(()=>{if(previous===undefined)delete globalThis[key];else globalThis[key]=previous});globalThis[key]=value;}
  await import('../public/android/update.js?detail-page'); await new Promise(resolve=>setImmediate(resolve));
  assert.equal(external.href,'https://3bot.dev/MyID/');assert.equal(apk.href,next.url);
  assert.equal(nodes['.data bdi, small'].textContent,'v1.1.0');assert.deepEqual(JSON.parse(store['3bot.android.withdrawn.v1'])[other],[otherOld.url]);assert.equal(JSON.parse(store['3bot.android.downloads.v1'])[other],null);
});
