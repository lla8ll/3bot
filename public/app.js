(function(){
  var saved=null; try{saved=localStorage.getItem('3bot-theme')}catch(e){}
  var preferred=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
  var btn=document.getElementById('themeToggle');
  var themeMeta=document.querySelector('meta[name="theme-color"]');
  function apply(theme){
    document.documentElement.dataset.theme=theme;
    if(themeMeta){themeMeta.setAttribute('content',theme==='light'?'#F5F7FF':'#07112E')}
    if(btn){btn.setAttribute('aria-pressed',theme==='light'?'true':'false')}
  }
  apply(saved==='light'||saved==='dark'?saved:preferred);
  if(btn){btn.addEventListener('click',function(){
    var next=document.documentElement.dataset.theme==='light'?'dark':'light';
    apply(next);
    try{localStorage.setItem('3bot-theme',next)}catch(e){}
  })}
  if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(function(){})}
})();
