(function(){
  var saved=null; try{saved=localStorage.getItem('3bot-theme')}catch(e){}
  if(saved){document.documentElement.dataset.theme=saved}
  else if(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches){document.documentElement.dataset.theme='light'}
  var btn=document.getElementById('themeToggle');
  if(btn){btn.addEventListener('click',function(){
    var next=document.documentElement.dataset.theme==='light'?'dark':'light';
    document.documentElement.dataset.theme=next;
    try{localStorage.setItem('3bot-theme',next)}catch(e){}
  })}
  if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(function(){})}
})();
