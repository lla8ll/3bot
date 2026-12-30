import {createHash,timingSafeEqual} from 'node:crypto'
const sites={'3bot':'3bot.dev',rafeqi:'rafeqi.3bot.dev','3bot-blog':'blog.3bot.dev','3bot-notes':'notes.3bot.dev',hafizati:'hafizati.3bot.dev','3bot-salary':'salary.3bot.dev'}
const env=process.env
const digest=s=>createHash('sha256').update(s).digest()
async function get(url,format='json'){
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(9500),headers:{'User-Agent':'3BOT-HQ/1.0'}})
 if(!r.ok)return null
 if(format==='ok'){await r.body?.cancel();return new URL(r.url).hostname===new URL(url).hostname}
 return await r[format]()
 }catch{return null}
}
async function scan(){
 const raw='https://raw.githubusercontent.com/lla8ll/3bot/main/src/data/apps.json'
 const [catalog,page]=await Promise.all([get(raw),get('https://3bot.dev/android/','text')])
 const rows=await Promise.all(Object.entries(sites).map(async([repo,host])=>{
 const api='https://api.github.com/repos/lla8ll/'+repo
 const [home,commit,release]=await Promise.all([get('https://'+host,'ok'),get(api+'/commits/main'),repo==='3bot'?null:get(api+'/releases/latest')])
 const card=catalog?.apps?.find(a=>a.slug===repo),a=card?.android
 const apks=release?.assets?.filter(x=>x.name.endsWith('.apk'))||[]
 const apk=apks.find(x=>x.browser_download_url===a?.apk)||apks[0]
 const match=apk&&a&&page?release.tag_name.replace(/^v/,'')===a.version?.replace(/^v/,'')&&a.apk===apk.browser_download_url&&a.apkBytes===apk.size&&page.includes(a.apk):null
 return [repo,{host,home,head:commit?.sha||null,version:release?.tag_name||null,apk:apk?.name||null,bytes:apk?.size||null,match,web:card?.version||null}]
 }))
 return Object.fromEntries(rows)
}
import {createPublicKey,verify} from 'node:crypto'
const issuer='https://token.actions.githubusercontent.com'
const names=['3bot','rafeqi','3bot-blog','3bot-notes','hafizati','3bot-salary','3bot-player','markabati','hq']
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
 if(!data||Object.keys(data).length!==names.length||!names.every(n=>{
 const x=data[n];return x&&Object.keys(x).length===2&&Number.isSafeInteger(x.revision)&&x.revision>=0&&x.revision<1e12&&[null,'Muse','ChatGPT'].includes(x.holder)
 }))return res.status(400).end()
 let valid=false
 try{valid=await authorized(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1],data)}catch{}
 if(!valid)return res.status(401).end()
 try{
 await memory(data)
 const read=await memory()
 if(!names.every(n=>read.projects[n].revision===data[n].revision&&read.projects[n].holder===data[n].holder))return res.status(409).end()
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
 if(!Object.hasOwn(sites,repo)||![done,next].every(x=>typeof x==='string'&&x.trim()&&x.length<=1500))return res.status(400).end()
 data={repo,done,next}
 }else if(action==='scan')data=await scan()
 else if(action!=='read')return res.status(400).end()
 const r=await fetch(env.SB_URL+'/rest/v1/rpc/bot_hq_event',{method:'POST',headers:{apikey:env.SB_PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({token:env.HQ_DB,action,data}),signal:AbortSignal.timeout(10000)})
 if(!r.ok)return res.status(502).end()
 const result=await r.json()
 return res.status(200).json(cron?{ok:true}:result)
 }catch{return res.status(503).end()}
}
