import test from 'node:test';
import assert from 'node:assert/strict';
import {selectApk, resolvePlayer} from '../api/player.js';
const root = 'https://github.com/lla8ll/3bot-player/releases/';
function release(tag) {
  const name = '3bot-player-'+tag+'.apk';
  return {tag_name:tag,assets:[{name,state:'uploaded',size:123,browser_download_url:root+'download/'+tag+'/'+name}]};
}
test('stable link follows official releases without editing the site',async()=>{
  for(const tag of ['v0.1.3','v0.1.4','v2.0.0']){
    assert.equal(await resolvePlayer(async()=>Response.json(release(tag))),root+'download/'+tag+'/3bot-player-'+tag+'.apk');
  }
});
test('reject draft, beta, missing, spoofed and incomplete APKs',()=>{
  const r=release('v1.0.0');
  for(const v of [{...r,draft:true},{...r,prerelease:true},release('v1.0.0-beta'),{...r,assets:[]}]) assert.equal(selectApk(v),null);
  for(const patch of [{size:0},{state:'new'},{browser_download_url:'https://example.org/file.apk'}])
    assert.equal(selectApk({...r,assets:[{...r.assets[0],...patch}]}),null);
});
test('API rate limit uses latest tag and confirms asset availability',async()=>{
  for(const status of [302,404]){
    const url=root+'download/v1.2.3/3bot-player-v1.2.3.apk';
    const request=async u=>u===root+'latest'?Response.redirect(root+'tag/v1.2.3'):new Response(null,{status:u===url?status:403});
    assert.equal(await resolvePlayer(request),status===302?url:null);
  }
  assert.equal(await resolvePlayer(async()=>{throw Error()}),null);
});
