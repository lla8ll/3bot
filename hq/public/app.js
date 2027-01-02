const $=id=>document.getElementById(id)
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
let key='',snapshot
function add(p,t,s){let n=document.createElement(t);n.textContent=s;p.append(n);return n}
for(const [id,p] of Object.entries(projects))add($('repo'),'option',p.name).value=id
const stamp=v=>v?new Date(v).toLocaleString('ar-SA-u-ca-gregory',{timeZone:'Asia/Riyadh',dateStyle:'short',timeStyle:'short'}):'لم يجرَ بعد'
function render(s){
 snapshot=s
 $('login').hidden=true;$('panel').hidden=$('exit').hidden=false
 $('cards').replaceChildren();$('history').replaceChildren()
 let ok=0,total=0
 for(const [r,p] of Object.entries(projects)){
 const m=s.scan?.payload[r]||{},a=s.audit?.payload[r]||(p.source&&r!=='hq'?s.audit?.payload[p.source]:null)||{}
 const head=p.repo===p.source&&r!=='hq'&&new Date(s.scan?.at||0)>new Date(s.audit?.at||0)?m.head||a.head:a.head, status=!p.source?'Android TV':!head||!a.live?'تعذّر التحقق':head===a.live&&a.source===p.source&&a.state==='READY'?'متطابق':'يحتاج مراجعة'
 if(p.source){total++;if(status==='متطابق')ok++}
 const c=add($('cards'),'article','')
 add(c,'h3',p.name)
 add(c,status==='متطابق'?'small':'strong',(p.source?'مصدر النشر • ':'المنصة • ')+status)
 if(p.source)add(c,'p','GitHub  '+(head?.slice(0,8)||'—')+'   /   Vercel  '+(a.live?.slice(0,8)||'—')).dir='ltr'
 if(m.head&&p.repo!==p.source)add(c,'p','App GitHub '+m.head.slice(0,8)).dir='ltr'
 add(c,'div','الموقع • '+(m.home===true?'استجاب':m.home===false?'يحتاج مراجعة':'غير متحقق')+(m.web?'  ·  '+m.web:''))
 if(r!=='3bot'&&r!=='hq')add(c,m.match===true?'small':'strong','أندرويد '+(m.version||'')+' • '+(p.hidden?'مخفي من الكتالوج عمدًا':m.match===true?'مطابق':m.match===false?'اختلاف':'تعذّر التحقق'))
 add(c,'p',m.apk||'')
 add(c,'a','الموقع').href=p.url
 add(c,'a','GitHub').href='https://github.com/lla8ll/'+p.repo
 }
 $('title').textContent=ok+' من '+total+' بطاقات نشر ويب متطابقة'
 $('dates').textContent='تحقق Vercel • '+stamp(s.audit?.at)+' | فحص الويب وGitHub • '+stamp(s.scan?.at)+' بتوقيت الرياض'
 for(const n of s.notes||[]){
 const c=add($('history'),'article','')
 add(c,'small',(projects[n.payload.repo]?.name||n.payload.repo)+' · '+stamp(n.at))
 add(c,'p',n.payload.done)
 add(c,'strong','التالي — '+n.payload.next)
 }
}
async function request(action){
 $('msg').textContent='جارٍ الاتصال…'
 const buttons=document.querySelectorAll('button:not(#exit)')
 buttons.forEach(b=>b.disabled=true)
 try{
 let res=await fetch('/api/hq',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({action,repo:$('repo').value,done:$('done').value,next:$('next').value})})
 if(!res.ok)throw Error(res.status===401?'تحقق من مفتاح الدخول.':'تعذّر إتمام الطلب. لم يُؤكد الحفظ.')
 render(await res.json());refreshMemory();$('key').value='';$('msg').textContent=action==='note'?'حُفظت نقطة المتابعة':''
 if(action==='note')$('note').reset()
 }catch(e){$('msg').textContent=e.message}finally{buttons.forEach(b=>b.disabled=false)}
}
$('login').onsubmit=e=>{e.preventDefault();key=$('key').value.trim();request('read')}
$('note').onsubmit=e=>{e.preventDefault();request('note')}
$('refresh').onclick=()=>request('scan')
$('exit').onclick=()=>location.reload()
$('export').onclick=()=>{const a=document.createElement('a');a.download='3BOT-STATE.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}

let timer,busy=false
async function refreshMemory(){
 clearTimeout(timer)
 if(!key||document.hidden||busy||$('panel').hidden)return
 busy=true
 try{
 const r=await fetch('/api/hq',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({action:'memory'}),signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error()
 const state=await r.json()
 if(!state){$('sync').textContent='بانتظار أول تحديث من GitHub';return}
 snapshot.memory=state
 if($('locks').dataset.at!==state.at){
 $('locks').replaceChildren()
 for(const [id,p] of Object.entries(projects)){
 const x=state.projects?.[id],row=add($('locks'),'div','')
 const link=add(row,'a',p.name);link.href='https://github.com/lla8ll/3bot-memory/blob/main/projects/'+id+'.json'
 add(row,x?.holder?'strong':'small',!x?'بانتظار المزامنة':x.holder?'محجوز · '+x.holder:'متاح')
 add(row,'span','مراجعة '+(x?.revision??'—'))
 }
 $('locks').dataset.at=state.at
 }
 $('sync').textContent='آخر تغيير وصل للوحة • '+stamp(state.at)+' بتوقيت الرياض'
 }catch{$('sync').textContent='تعذّر تحديث الحجوزات. قد تكون البيانات المعروضة قديمة.'}
 finally{busy=false;if(!document.hidden)timer=setTimeout(refreshMemory,10000)}
}
document.addEventListener('visibilitychange',refreshMemory)
