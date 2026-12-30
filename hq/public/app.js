const $=id=>document.getElementById(id)
const projects={'3bot':'الموقع الأم','rafeqi':'رفيقي','3bot-blog':'المدونة','3bot-notes':'Notes',hafizati:'حافظتي','3bot-salary':'Salary'}
let key='',snapshot
function add(p,t,s){let n=document.createElement(t);n.textContent=s;p.append(n);return n}
for(const [id,name] of Object.entries(projects))add($('repo'),'option',name).value=id
const stamp=v=>v?new Date(v).toLocaleString('ar-SA-u-ca-gregory',{timeZone:'Asia/Riyadh',dateStyle:'short',timeStyle:'short'}):'لم يجرَ بعد'
function render(s){
 snapshot=s
 $('login').hidden=true;$('panel').hidden=$('exit').hidden=false
 $('cards').replaceChildren();$('history').replaceChildren()
 let ok=0
 for(const [r,name] of Object.entries(projects)){
 const a=s.audit?.payload[r]||{},m=s.scan?.payload[r]||{},head=new Date(s.scan?.at||0)>new Date(s.audit?.at||0)?m.head||a.head:a.head
 const status=!head||!a.live?'تعذّر التحقق':head===a.live&&a.source===r&&a.state==='READY'?'متطابق':'يحتاج مراجعة'
 if(status==='متطابق')ok++
 const c=add($('cards'),'article','')
 add(c,'h3',name)
 add(c,status==='متطابق'?'small':'strong','مصدر النشر • '+status)
 add(c,'p','GitHub  '+(head?.slice(0,8)||'—')+'   /   Vercel  '+(a.live?.slice(0,8)||'—')).dir='ltr'
 add(c,'div','الموقع • '+(m.home?'استجاب':'غير متحقق')+(m.web?'  ·  '+m.web:''))
 if(r!=='3bot')add(c,m.match?'small':'strong','أندرويد '+(m.version||'')+' • '+(m.match===true?'مطابق للكتالوج والصفحة':m.match===false?'اختلاف':'تعذّر التحقق'))
 add(c,'p',m.apk||'')
 if(a.host&&/^(?:[a-z0-9-]+\.)?3bot\.dev$/.test(a.host))add(c,'a','الموقع').href='https://'+a.host
 add(c,'a','GitHub').href='https://github.com/lla8ll/'+r
 }
 $('title').textContent=ok+' من 6 مصادر نشر متطابقة'
 $('dates').textContent='تحقق Vercel • '+stamp(s.audit?.at)+' | فحص الويب وGitHub • '+stamp(s.scan?.at)+' بتوقيت الرياض'
 for(const n of s.notes){
 const c=add($('history'),'article','')
 add(c,'small',projects[n.payload.repo]+' · '+stamp(n.at))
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
 for(const [id,name] of Object.entries({...projects,'3bot-player':'مشغّل التلفزيون',markabati:'مركباتي',hq:'لوحة HQ'})){
 const x=state.projects[id],row=add($('locks'),'div','')
 const link=add(row,'a',name);link.href='https://github.com/lla8ll/3bot-memory/blob/main/projects/'+id+'.json'
 add(row,x.holder?'strong':'small',x.holder?'محجوز · '+x.holder:'متاح')
 add(row,'span','مراجعة '+x.revision)
 }
 $('locks').dataset.at=state.at
 }
 $('sync').textContent='آخر تغيير وصل للوحة • '+stamp(state.at)+' بتوقيت الرياض'
 }catch{$('sync').textContent='تعذّر تحديث الحجوزات. قد تكون البيانات المعروضة قديمة.'}
 finally{busy=false;if(!document.hidden)timer=setTimeout(refreshMemory,10000)}
}
document.addEventListener('visibilitychange',refreshMemory)
