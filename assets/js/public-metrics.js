// Run only on clean public landing pages. Never forward guest links or referrers.
(() => {
  const canonical = document.querySelector('link[rel=canonical]').href;
  if (location.hostname !== 'www.shwenaethit.com' || location.search ||
      !['','#main','#designs','#experience','#packages','#contact','#filters','#new-colors','#faq'].includes(location.hash) ||
      /[?#]/.test(document.referrer)) return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){window.dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-L2BLDWN81N', {page_location:canonical, page_referrer:'', allow_google_signals:false});
  const script = document.createElement('script');
  script.async=true; script.referrerPolicy='no-referrer';
  script.src='https://www.googletagmanager.com/gtag/js?id=G-L2BLDWN81N';
  document.head.append(script);
  document.addEventListener('click', event=>{
    const a=event.target.closest('a[href]');
    if(!a || a.origin!==location.origin)return;
    if(/\/order(\.html)?$/.test(a.pathname))gtag('event','open_booking');
    if(/\/(wedding|ahlu)-\d/.test(a.pathname))gtag('event','open_sample');
  });
})();
