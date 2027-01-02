import {createHash,timingSafeEqual} from 'node:crypto'
const projects={
  "3bot": {
    "name": "الموقع الأم",
    "repo": "3bot",
    "url": "https://3bot.dev",
    "source": "3bot"
  },
  "rafeqi": {
    "name": "رفيقي",
    "repo": "rafeqi",
    "url": "https://rafeqi.3bot.dev",
    "source": "rafeqi",
    "hidden": true
  },
  "3bot-blog": {
    "name": "مدونة",
    "repo": "3bot-blog",
    "url": "https://blog.3bot.dev",
    "source": "3bot-blog"
  },
  "3bot-notes": {
    "name": "ملاحظة",
    "repo": "3bot-notes",
    "url": "https://notes.3bot.dev",
    "source": "3bot-notes"
  },
  "hafizati": {
    "name": "حافظة",
    "repo": "hafizati",
    "url": "https://hafizati.3bot.dev",
    "source": "hafizati"
  },
  "3bot-salary": {
    "name": "ميزانية",
    "repo": "3bot-salary",
    "url": "https://salary.3bot.dev",
    "source": "3bot-salary"
  },
  "3bot-player": {
    "name": "مشغّل التلفزيون",
    "repo": "3bot-player",
    "url": "https://3bot.dev/player",
    "tv": true
  },
  "markabati": {
    "name": "مركبات",
    "repo": "3bot-vehicles",
    "url": "https://markabati.3bot.dev/",
    "source": "3bot"
  },
  "hq": {
    "name": "لوحة HQ",
    "repo": "3bot",
    "url": "https://hq.3bot.dev",
    "source": "3bot"
  },
  "3bot-card": {
    "name": "بطاقة",
    "repo": "3bot-card",
    "url": "https://mycard.3bot.dev/",
    "source": "3bot"
  },
  "3bot-family": {
    "name": "عائلة",
    "repo": "3bot-family",
    "url": "https://family.3bot.dev/",
    "source": "3bot"
  },
  "3bot-goals": {
    "name": "أهداف",
    "repo": "3bot-goals",
    "url": "https://objectives.3bot.dev/",
    "source": "3bot"
  }
}
const env=process.env
const digest=s=>createHash('sha256').update(s).digest()
async function get(url,format='json'){
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(9500),redirect:format==='redirect'?'manual':'follow',headers:{'User-Agent':'3BOT-HQ/1.0'}})
 if(format==='redirect')return [301,302,303,307,308].includes(r.status)?r.headers.get('location'):null
 if(!r.ok)return null
 if(format==='ok'){await r.body?.cancel();return new URL(r.url).hostname===new URL(url).hostname}
 return await r[format]()
 }catch{return null}
}
export async function scan(){
 const raw='https://raw.githubusercontent.com/lla8ll/3bot/main/src/data/apps.json'
 const [catalog,live]=await Promise.all([get(raw),get('https://3bot.dev/api/android')])
 const rows=await Promise.all(Object.entries(projects).map(async([id,p])=>{
 const api='https://api.github.com/repos/lla8ll/'+p.repo
 const app=id!=='3bot'&&id!=='hq'
 const [home,commit,release]=await Promise.all([p.tv?get(p.url,'redirect'):get(p.url,'ok'),get(api+'/commits/main'),app?get(api+'/releases/latest'):null])
 const card=catalog?.apps?.find(a=>a.repoUrl==='https://github.com/lla8ll/'+p.repo),a=card?.android
 const apks=release?.assets?.filter(x=>x.name.endsWith('.apk')&&x.state==='uploaded'&&!/debug|unsigned/i.test(x.name))||[]
 const apk=apks.find(x=>x.browser_download_url===a?.apk)||apks.find(x=>x.browser_download_url===live?.[p.repo]?.url)||apks[0]
 const item=live?.[p.repo]
 const match=app&&!p.tv&&!p.hidden&&apk&&item&&a?item.tag?.replace(/^v/,'')===release.tag_name.replace(/^v/,'')&&item.url===apk.browser_download_url&&item.bytes===apk.size&&a.version?.replace(/^v/,'')===release.tag_name.replace(/^v/,'')&&a.apk===apk.browser_download_url&&a.apkBytes===apk.size:null
 const tvMatch=p.tv&&apk&&typeof home==='string'?home===apk.browser_download_url:null
 return [id,{host:new URL(p.url).hostname,home:p.tv?(typeof home==='string'?tvMatch:null):home,head:commit?.sha||null,version:release?.tag_name||null,apk:apk?.name||null,bytes:apk?.size||null,match:p.tv?tvMatch:match,web:card?.version||null}]
 }))
 return Object.fromEntries(rows)
}
import {createPublicKey,verify} from 'node:crypto'
const issuer='https://token.actions.githubusercontent.com'
const names=["3bot","rafeqi","3bot-blog","3bot-notes","hafizati","3bot-salary","3bot-player","markabati","hq","3bot-card","3bot-family","3bot-goals"]
const legacy=["3bot","rafeqi","3bot-blog","3bot-notes","hafizati","3bot-salary","3bot-player","markabati","hq"]
export function validProjects(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return false
 const keys=Object.keys(data)
 const expected=keys.length===names.length?names:keys.length===legacy.length?legacy:null
 return !!expected&&expected.every(n=>Object.hasOwn(data,n)&&data[n]&&Object.keys(data[n]).length===2&&Object.hasOwn(data[n],'revision')&&Object.hasOwn(data[n],'holder')&&Number.isSafeInteger(data[n].revision)&&data[n].revision>=0&&data[n].revision<1e12&&[null,'Muse','ChatGPT'].includes(data[n].holder))
}
async function authorized(jwt,data){
 if(!jwt||jwt.length>16000)return false
 const [h,p,s,...rest]=jwt.split('.')
 const decode=v=>JSON.parse(Buffer.from(v,'base64url'))
 const {alg,kid}=decode(h),c=decode(p),now=Date.now()/1000
 let jwks=issuer+'/.well-known/jwks'
 if(c.iss==='https://oidc.vercel.com/3bot-ai'){
 if(rest.length||!s||alg!=='RS256'||!kid||c.aud!=='https://vercel.com/3bot-ai'||c.sub!=='owner:3bot-ai:project:3bot-memory-relay:environment:production'||
 c.project_id!=='prj_59pImogE96OhWfyCEMGeBDiFyUr8'||c.owner_id!=='team_xsgLsODmVin30bwwCwsg5XAW'||c.environment!=='production'||!c.deployment_id||
 !(c.exp>now&&c.iat>now-600&&c.iat<=now+15)||c.nbf>now+15)return false
 const config=await fetch('https://oidc.vercel.com/3bot-ai/.well-known/openid-configuration',{signal:AbortSignal.timeout(4500),redirect:'error'})
 if(!config.ok)return false
 const info=await config.json()
 if(info.issuer!==c.iss||new URL(info.jwks_uri).origin!=='https://oidc.vercel.com')return false
 jwks=info.jwks_uri
 }else if(rest.length||!s||alg!=='RS256'||!kid||c.iss!==issuer||c.repository_id!=='1517177373'||c.repository!=='lla8ll/3bot-memory'||
 c.repository_visibility!=='private'||c.ref!=='refs/heads/main'||c.workflow_ref!=='lla8ll/3bot-memory/.github/workflows/hq-sync.yml@refs/heads/main'||
 !['push','workflow_dispatch','schedule'].includes(c.event_name)||!(c.exp>now&&c.nbf<=now+15&&c.iat>now-600&&c.iat<=now+15)||
 c.aud!=='3bot-hq-'+digest(JSON.stringify(data)).toString('hex'))return false
 const r=await fetch(jwks,{signal:AbortSignal.timeout(6000),redirect:'error'})
 if(!r.ok)throw Error()
 const key=(await r.json()).keys.find(k=>k.kid===kid&&k.kty==='RSA')
 return !!key&&verify('RSA-SHA256',Buffer.from(h+'.'+p),createPublicKey({key,format:'jwk'}),Buffer.from(s,'base64url'))
}
async function memory(data=null){
 const r=await fetch(env.SB_URL+'/rest/v1/rpc/bot_hq_memory',{method:'POST',headers:{apikey:env.SB_PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({token:env.HQ_DB,data}),signal:AbortSignal.timeout(7000)})
 if(!r.ok)throw Error()
 return r.json()
}
async function receive(req,res){
 const data=req.body?.projects
 if(!validProjects(data))return res.status(400).end()
 let valid=false
 try{valid=await authorized(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1],data)}catch{}
 if(!valid)return res.status(401).end()
 try{
 await memory(data)
 const read=await memory()
 if(!Object.keys(data).every(n=>read?.projects?.[n]?.revision===data[n].revision&&read.projects[n].holder===data[n].holder))return res.status(409).end()
 return res.status(200).json({verified:true})
 }catch{return res.status(503).end()}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method==='POST'&&req.body?.action==='sync')return receive(req,res)
 const cron=req.method==='GET'&&env.CRON_SECRET&&req.headers.authorization==='Bearer '+env.CRON_SECRET
 const token=req.headers.authorization?.slice(7)||''
 if(!cron&&!(req.method==='POST'&&req.headers.authorization?.startsWith('Bearer ')&&env.HQ_HASH?.length===64&&timingSafeEqual(digest(token),Buffer.from(env.HQ_HASH,'hex'))))return res.status(401).end()
 try{
 const action=cron?'scan':req.body?.action
 if(action==='memory')return res.status(200).json(await memory())
 let data={}
 if(action==='note'){
 const {repo,done,next}=req.body
 if(!Object.hasOwn(projects,repo)||![done,next].every(x=>typeof x==='string'&&x.trim()&&x.length<=1500))return res.status(400).end()
 data={repo,done,next}
 }else if(action==='scan')data=await scan()
 else if(action!=='read')return res.status(400).end()
 const r=await fetch(env.SB_URL+'/rest/v1/rpc/bot_hq_event',{method:'POST',headers:{apikey:env.SB_PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({token:env.HQ_DB,action,data}),signal:AbortSignal.timeout(10000)})
 if(!r.ok)return res.status(502).end()
 const result=await r.json()
 return res.status(200).json(cron?{ok:true}:result)
 }catch{return res.status(503).end()}
}
