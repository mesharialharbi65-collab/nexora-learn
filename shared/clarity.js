// Microsoft Clarity: فقط في صفحات أولياء الأمور والصفحات العامة. صفحات الألعاب ما يشتغل فيها أبداً.
var NX_CLARITY_OK = /^\/(play\/?|play\/games\/?|play\/account\/?|about\/?|privacy\/?|terms\/?|contact\/?|parent-preview\/?)(index\.html)?$/.test(location.pathname);
if (NX_CLARITY_OK) (function(c,l,a,r,i,t,y){
  c[l]=c[l]||function(){(c[l].q=c[l].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "zrgupjtfhn");

// عداد درس ومرح: رقم عشوائي للجهاز + اسم الصفحة. بدون بيانات شخصية.
(function(){try{
  var k='nx_dev', d=localStorage.getItem(k);
  if(!d){ d=Array.from(crypto.getRandomValues(new Uint8Array(12)),function(b){return b.toString(16).padStart(2,'0');}).join(''); localStorage.setItem(k,d); }
  var g=location.pathname.replace(/^\/play\/?/,'').split('/')[0]||'home';
  fetch('/api/index.php?r=visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({d:d,g:g}),keepalive:true}).catch(function(){});
}catch(e){}})();

// تطبيق قابل للتثبيت (PWA)
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); });
