(function(){
"use strict";
var BASE="https://3bot.dev/MyID";
var LS_KEY="myid-card-v1";
var PLATFORMS=[
 {key:"whatsapp",name:"واتساب",sub:"WhatsApp",color:"#25D366",url:function(v){return "https://wa.me/"+v;}},
 {key:"snapchat",name:"سناب شات",sub:"Snapchat",color:"#FFFC00",url:function(v){return "https://www.snapchat.com/add/"+v;}},
 {key:"instagram",name:"إنستغرام",sub:"Instagram",color:"#E1306C",url:function(v){return "https://www.instagram.com/"+v;}},
 {key:"x",name:"إكس",sub:"X",color:"#FFFFFF",url:function(v){return "https://x.com/"+v;}},
 {key:"telegram",name:"تيليغرام",sub:"Telegram",color:"#229ED9",url:function(v){return "https://t.me/"+v;}},
 {key:"tiktok",name:"تيك توك",sub:"TikTok",color:"#FE2C55",url:function(v){return "https://www.tiktok.com/@"+v;}}
];
var ICONS={
 whatsapp:'<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg>',
 snapchat:'<svg viewBox="0 0 24 24"><path d="M12 2c3.2 0 5.5 2.3 5.5 5.7 0 1-.1 1.9-.1 2.6 0 .3.1.5.4.6.3.1.6 0 .9-.2.3-.2.6-.3.8-.1.2.1.2.4 0 .7-.3.5-.9 1-1.6 1.3.2.4.6.6 1.1.7.3.1.3.4.1.6-.4.3-1 .5-1.6.5.1.3.2.7.1 1-.1.2-.3.2-.6.1-.5-.1-1-.1-1.4.2-.5.3-.9.9-1.5.9s-1-.6-1.5-.9c-.4-.3-.9-.3-1.4-.2-.3.1-.5.1-.6-.1-.1-.3 0-.7.1-1-.6 0-1.2-.2-1.6-.5-.2-.2-.2-.5.1-.6.5-.1.9-.3 1.1-.7-.7-.3-1.3-.8-1.6-1.3-.2-.3-.2-.6 0-.7.2-.2.5-.1.8.1.3.2.6.3.9.2.3-.1.4-.3.4-.6 0-.7-.1-1.6-.1-2.6C6.5 4.3 8.8 2 12 2z"/></svg>',
 instagram:'<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 4 4 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7C8.3 24 8.7 24 12 24s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.9A6.1 6.1 0 1 0 18.1 12 6.1 6.1 0 0 0 12 5.9zm0 10.1A4 4 0 1 1 16 12a4 4 0 0 1-4 4zm6.4-11.8a1.4 1.4 0 1 1-1.4 1.4 1.4 1.4 0 0 1 1.4-1.4z"/></svg>',
 x:'<svg viewBox="0 0 24 24"><path d="M18.9 2H22l-6.8 7.8L23.3 22h-6.3l-4.9-6.4L6.5 22H3.4l7.3-8.3L1 2h6.5l4.4 5.9L18.9 2zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20z"/></svg>',
 telegram:'<svg viewBox="0 0 24 24"><path d="M21.9 3.3 2.7 10.7c-.9.4-.9 1.6.1 1.9l4.6 1.4 1.8 5.6c.3.8 1.3 1 1.9.4l2.6-2.5 4.9 3.6c.7.5 1.8.1 2-.8l2.9-15.9c.2-1-.7-1.7-1.6-1.1zM8.4 13.6l9.7-6.1c.2-.1.4.2.2.3l-8.2 7.4-.3 3.2-1.4-4.8z"/></svg>',
 tiktok:'<svg viewBox="0 0 24 24"><path d="M19.6 5.8a4.8 4.8 0 0 1-3.5-4.6H12.6v13.9a2.9 2.9 0 1 1-2-2.7V8.8a6.4 6.4 0 1 0 5.5 6.3V8.6a8.3 8.3 0 0 0 4.7 1.5V6.6a4.8 4.8 0 0 1-1.2-.8z"/></svg>'
};
var FIELDS=["name","username","bio","photoUrl","whatsapp","snapchat","instagram","x","telegram","tiktok","phone","email"];
var state={}, dirty=false, visitor=false, shared=false;
var $=function(id){return document.getElementById(id);};

function toast(msg){var t=$("toast");t.textContent=msg;t.hidden=false;setTimeout(function(){t.hidden=true;},2600);}
function intlPhone(raw){
  var d=String(raw||"").replace(/\D/g,"");
  if(!d) return "";
  if(d.indexOf("00")===0) d=d.slice(2);
  if(d.indexOf("966")===0) return d;
  if(d.charAt(0)==="0") return "966"+d.slice(1);
  if(d.length===9&&d.charAt(0)==="5") return "966"+d;
  return d;
}
function normalize(key,raw){
  var v=String(raw||"").trim();
  if(!v) return "";
  if(key==="whatsapp") return intlPhone(v);
  if(/^(https?:)?\/\//i.test(v)||v.indexOf(".")>-1&&v.indexOf(" ")===-1){
    try{
      var u=new URL(v.indexOf("http")===0?v:"https://"+v);
      var parts=u.pathname.split("/").filter(function(p){return p;});
      if(parts.length){
        var last=parts[parts.length-1];
        if((last==="add"||last==="invite")&&parts.length>1) last=parts[parts.length-1];
        v=last;
      }
    }catch(e){}
  }
  return v.replace(/^@/,"").replace(/\/$/,"");
}
function collect(){
  var s={};
  FIELDS.forEach(function(f){
    var el=$("f-"+f);
    if(el) s[f]=(f==="whatsapp")?intlPhone(el.value):(PLATFORMS.some(function(p){return p.key===f;})?normalize(f,el.value):el.value.trim());
  });
  s.photo=state.photo||"";
  return s;
}
function shareUrl(){
  var s=collect(), slim={};
  Object.keys(s).forEach(function(k){if(s[k]&&k!=="photo") slim[k]=s[k];});
  var d=btoa(unescape(encodeURIComponent(JSON.stringify(slim)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  return BASE+"?d="+d;
}
function render(){
  var s=state;
  $("viewName").textContent=s.name||"اسمك هنا";
  $("viewHandle").textContent="@"+((s.username||"username").replace(/^@/,""));
  $("viewBio").textContent=s.bio||"نبذة قصيرة عنك تظهر هنا.";
  var photo=s.photo||s.photoUrl||"";
  if(photo){$("photoImg").src=photo;$("photoImg").hidden=false;$("photoHint").hidden=true;}
  else{$("photoImg").hidden=true;$("photoHint").hidden=false;$("photoImg").removeAttribute("src");}
  $("removePhotoBtn").hidden=!(s.photo||s.photoUrl);
  var grid=$("socialGrid"); grid.innerHTML="";
  var anySocial=false;
  PLATFORMS.forEach(function(p){
    var v=s[p.key]||"";
    if(v) anySocial=true;
    if(visitor&&!v) return;
    var el;
    if(v){el=document.createElement("a");el.href=p.url(v);el.target="_blank";el.rel="noopener";}
    else{el=document.createElement("button");el.type="button";}
    el.className="soc-card"+(v?"":" empty");
    el.innerHTML='<span class="soc-ring" style="'+(v?("border-color:"+p.color+";box-shadow:0 0 14px "+p.color+"66"):"")+'">'+ICONS[p.key]+'</span><span class="soc-name">'+p.name+'</span><span class="soc-sub" dir="ltr">'+p.sub+'</span><span class="soc-value'+(v?"":" empty")+'" dir="ltr">'+(v?(p.key==="whatsapp"?v:"@"+v):"لم يُضَف بعد")+"</span>";
    if(!v){el.addEventListener("click",function(){var inp=$("f-"+p.key);if(inp){inp.scrollIntoView({behavior:"smooth",block:"center"});setTimeout(function(){inp.focus();},450);}});}
    grid.appendChild(el);
  });
  $("socialSection").style.display=(visitor&&!anySocial)?"none":"";
  var ph=s.phone||"", em=s.email||"";
  setContact("phone",ph,ph?("tel:+"+intlPhone(ph)):null);
  setContact("email",em,em?("mailto:"+em):null);
  $("contactSection").style.display=(visitor&&!ph&&!em)?"none":"";
  $("vcardBtn").style.display=(visitor&&!ph&&!em&&!s.name)?"none":"";
}
function setContact(key,val,href){
  var card=document.querySelector('[data-contact="'+key+'"]');
  var span=$(key==="phone"?"viewPhone":"viewEmail");
  span.textContent=val||"لم يُضَف بعد";
  span.className="mini-value"+(val?"":" empty");
  card.style.display=(visitor&&!val)?"none":"";
  card.onclick=function(){
    if(val&&href){window.location.href=href;}
    else if(!visitor){var inp=$("f-"+key);if(inp){inp.scrollIntoView({behavior:"smooth",block:"center"});setTimeout(function(){inp.focus();},450);}}
  };
}
function markDirty(){dirty=true;$("stickyBar").hidden=false;$("stickyText").textContent="توجد تعديلات غير محفوظة";$("saveBtn").textContent="حفظ البطاقة";}
function applyState(s){
  state=s||{};
  FIELDS.forEach(function(f){var el=$("f-"+f);if(el) el.value=state[f]||"";});
  render();
}
function loadInitial(){
  var params=new URLSearchParams(window.location.search);
  var d=params.get("d");
  if(d){
    try{
      var json=decodeURIComponent(escape(atob(d.replace(/-/g,"+").replace(/_/g,"/"))));
      applyState(JSON.parse(json)); shared=true; setVisitor(true); return;
    }catch(e){}
  }
  try{applyState(JSON.parse(localStorage.getItem(LS_KEY)||"{}"));}catch(e){applyState({});}
}
function setVisitor(on){
  visitor=on;
  document.body.classList.toggle("visitor",on);
  $("visitorToggle").textContent=on?"وضع التحرير":"معاينة كزائر";
  if(shared) $("visitorToggle").style.display="none";
  render();
}
/* أحداث */
FIELDS.forEach(function(f){
  var el=$("f-"+f);
  if(!el) return;
  el.addEventListener("input",function(){
    if(PLATFORMS.some(function(p){return p.key===f;})||f==="whatsapp"){state[f]=normalize(f,el.value);}
    else state[f]=el.value;
    if(f==="photoUrl") state.photo="";
    render(); markDirty();
  });
  el.addEventListener("blur",function(){
    if(PLATFORMS.some(function(p){return p.key===f;})||f==="whatsapp"){var n=normalize(f,el.value); if(n!==el.value) el.value=n; state[f]=n; render();}
  });
});
$("saveBtn").addEventListener("click",function(){
  state=collect();
  try{localStorage.setItem(LS_KEY,JSON.stringify(state));}catch(e){}
  dirty=false;
  $("stickyText").textContent="تم الحفظ ✓"; $("saveBtn").textContent="تم الحفظ ✓";
  toast("تم حفظ بطاقتك بنجاح");
  setTimeout(function(){if(!dirty)$("stickyBar").hidden=true;},2200);
  render();
});
$("shareBtn").addEventListener("click",function(){
  var url=shareUrl();
  if(navigator.share){navigator.share({title:"بطاقة",url:url}).catch(function(){});}
  else if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){toast("تم نسخ رابط بطاقتك");});}
});
$("qrBtn").addEventListener("click",function(){
  var url=shareUrl();
  try {
    const qr = qrcode(0, "M");
    qr.addData(url);
    qr.make();
    $("qrImg").src = qr.createDataURL(5, 20);
  } catch {
    toast("الرابط طويل جدًا للرمز. استخدم زر المشاركة.");
    return;
  }
  $("qrLink").textContent=url;
  $("qrModal").hidden=false;
});
$("qrClose").addEventListener("click",function(){$("qrModal").hidden=true;});
$("qrModal").addEventListener("click",function(e){if(e.target===$("qrModal"))$("qrModal").hidden=true;});
$("copyLinkBtn").addEventListener("click",function(){
  if(navigator.clipboard) navigator.clipboard.writeText(shareUrl()).then(function(){toast("تم نسخ الرابط");});
});
$("visitorToggle").addEventListener("click",function(){setVisitor(!visitor);window.scrollTo({top:0,behavior:"smooth"});});
$("vcardBtn").addEventListener("click",function(){
  var s=collect();
  var lines=["BEGIN:VCARD","VERSION:3.0","FN:"+(s.name||"بطاقة")];
  if(s.phone) lines.push("TEL;TYPE=CELL:+"+intlPhone(s.phone));
  if(s.email) lines.push("EMAIL:"+s.email);
  PLATFORMS.forEach(function(p){if(s[p.key]) lines.push("URL:"+p.url(s[p.key]));});
  lines.push("END:VCARD");
  var blob=new Blob([lines.join("\r\n")],{type:"text/vcard"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="contact.vcf";document.body.appendChild(a);a.click();a.remove();
  toast("تم تنزيل ملف جهة الاتصال (.vcf)");
});
function pickPhoto(){if(!visitor)$("photoFile").click();}
$("photoFrame").addEventListener("click",pickPhoto);
$("uploadBtn").addEventListener("click",pickPhoto);
$("photoFile").addEventListener("change",function(){
  var file=this.files&&this.files[0]; if(!file) return;
  var img=new Image();
  img.onload=function(){
    var c=document.createElement("canvas");var max=512;var r=Math.min(1,max/Math.max(img.width,img.height));
    c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    state.photo=c.toDataURL("image/jpeg",0.85); state.photoUrl=""; $("f-photoUrl").value="";
    URL.revokeObjectURL(img.src); render(); markDirty();
  };
  img.src=URL.createObjectURL(file);
});
$("removePhotoBtn").addEventListener("click",function(){
  state.photo=""; state.photoUrl=""; $("f-photoUrl").value=""; render(); markDirty();
});
loadInitial();
})();
