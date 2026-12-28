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
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const cron=req.method==='GET'&&env.CRON_SECRET&&req.headers.authorization==='Bearer '+env.CRON_SECRET
 const token=req.headers.authorization?.slice(7)||''
 if(!cron&&!(req.method==='POST'&&req.headers.authorization?.startsWith('Bearer ')&&env.HQ_HASH?.length===64&&timingSafeEqual(digest(token),Buffer.from(env.HQ_HASH,'hex'))))return res.status(401).end()
 try{
 const action=cron?'scan':req.body?.action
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
