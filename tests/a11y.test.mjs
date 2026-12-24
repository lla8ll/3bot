import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const css = readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
const js = readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const values = block => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})/gi)].map(m=>[m[1],m[2]]));
const luminance = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  .map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4)
  .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
const contrast = (a,b) => {const [low,high]=[luminance(a),luminance(b)].sort((x,y)=>x-y);return (high+.05)/(low+.05);};

test('primary text, focus ring and large hero title meet contrast in both themes', () => {
  const dark = values(css.match(/:root\{([^}]+)\}/)[1]);
  const light = {...dark,...values(css.match(/html\[data-theme="light"\]\{([^}]+)\}/)[1])};
  for(const theme of [dark,light]) {
    for(const key of ['primary-start','primary-mid','primary-end','hero-start','hero-mid','hero-end','focus']) assert.ok(theme[key],key);
    for(const key of ['primary-start','primary-mid','primary-end']) assert.ok(contrast('#ffffff',theme[key])>=4.5,key);
    for(const key of ['hero-start','hero-mid','hero-end']) assert.ok(contrast(theme.bg,theme[key])>=3,key);
    for(const key of ['bg','surface']) {
      assert.ok(contrast(theme[key],theme.focus)>=3,key);
      for(const ink of ['text','muted']) assert.ok(contrast(theme[key],theme[ink])>=4.5,key+' '+ink);
    }
  }
  assert.match(css,/\.btn\.primary\{[^}]*var\(--primary-start\)[^}]*var\(--primary-mid\)[^}]*var\(--primary-end\)/);
  assert.match(css,/:focus-visible\{[^}]*var\(--focus\)/);
  assert.match(css,/forced-colors:\s*active/);
});

function themeApp({saved=null,prefersLight=false}={}) {
  const root={dataset:{}}, attrs={}, handlers={}, writes=[], meta={};
  const button={setAttribute(name,value){attrs[name]=value;},addEventListener(name,fn){handlers[name]=fn;}};
  const document={documentElement:root,getElementById:id=>id==='themeToggle'?button:null,querySelector:query=>query==='meta[name="theme-color"]'?{setAttribute(name,value){meta[name]=value;}}:null};
  const localStorage={getItem:()=>saved,setItem:(key,value)=>writes.push([key,value])};
  const matchMedia=()=>({matches:prefersLight});
  runInNewContext(js,{document,localStorage,window:{matchMedia},matchMedia,navigator:{}});
  return {root,attrs,handlers,writes,meta};
}

test('theme toggle announces initial and updated state, persists explicit preference, ignores invalid saved values', () => {
  const a=themeApp({saved:'invalid',prefersLight:true});
  assert.equal(a.root.dataset.theme,'light');
  assert.equal(a.attrs['aria-pressed'],'true');
  assert.equal(a.meta.content,'#F5F7FF');
  a.handlers.click();
  assert.equal(a.root.dataset.theme,'dark');
  assert.equal(a.attrs['aria-pressed'],'false');
  assert.equal(a.meta.content,'#07112E');
  assert.deepEqual(a.writes,[['3bot-theme','dark']]);
  const b=themeApp({saved:'dark',prefersLight:true});
  assert.equal(b.root.dataset.theme,'dark');
  assert.equal(b.attrs['aria-pressed'],'false');
});
