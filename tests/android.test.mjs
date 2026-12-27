import test from 'node:test';
import assert from 'node:assert/strict';
import { latest } from '../api/android.js';
import { apps, select } from '../public/android/releases.js';

function release(slug,tag='v2.10.0',name='new-release.apk') {
  return {draft:false,prerelease:false,tag_name:tag,assets:[{name,state:'uploaded',size:5242880,
    browser_download_url:'https://github.com/lla8ll/'+slug+'/releases/download/'+tag+'/'+name}]};
}
test('all five repositories provide matching APK fields independently',async()=>{
  const data=await latest(async url=>{
    const slug=new URL(url).pathname.split('/')[3];
    if(slug==='hafizati') throw new Error('offline');
    return {ok:true,json:async()=>[release(slug,'v2.9.0'),release(slug)]};
  });
  assert.equal(Object.keys(data).length,4);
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
