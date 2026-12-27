(() => {
  const one = q => document.querySelector(q);
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const cover = one('#invEnvelopeOverlay');
  const clip = one('#heroVideo');
  if (!reduced.matches && !navigator.connection?.saveData) clip.src = clip.dataset.film;
  else clip.remove();
  for(const a of document.querySelectorAll('.swatches a')) {
    const url = new URL(a.href);
    const params = new URLSearchParams(location.search);
    if (params.has('host')) url.searchParams.set('host',params.get('host'));
    const guest = params.get('to') || params.get('guest') || new URLSearchParams(location.hash.slice(1)).get('to');
    if (guest) url.hash = 'to=' + encodeURIComponent(guest);
    a.href=url.href;
  }
  function scatter(x,y,n) {
    if (reduced.matches) return;
    for (let i=0; i<n; i++) {
      const star=document.createElement('i');
      star.className='spark';
      star.textContent=i%3?'✦':'♥';
      star.style.cssText='left:'+x+'px;top:'+y+'px;--x:'+((Math.random()-.5)*Math.min(innerWidth,550))+'px;--y:-'+(80+Math.random()*innerHeight*.49)+'px;--r:'+(Math.random()*110-55)+'deg;animation-delay:'+Math.random()*.42+'s;font-size:'+(10+13*Math.random())+'px';
      document.body.append(star);
      setTimeout(()=>star.remove(),2900);
    }
  }
  cover.addEventListener('click', e=>{
    if(e.target.closest('nav')||cover.classList.contains('opened'))return;
    if(!e.target.closest('button')){one('#openSealBtn').click();return;}
    const box=one('#openSealBtn').getBoundingClientRect();
    scatter(box.x+box.width/2,box.y+box.height/2,22);
  },true);
  const present=one('.variant-giftbox');
  present.addEventListener('toggle',()=>{
    const box=one('.present').getBoundingClientRect();
    if(present.open)scatter(box.x+box.width/2,box.y,16);
  });
  if ('IntersectionObserver' in window && !reduced.matches) {
    const watch=new IntersectionObserver(entries=>{
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('seen');
        watch.unobserve(entry.target);
      }
    },{threshold:.08});
    document.querySelectorAll('[data-rise]').forEach(el=>{el.classList.add('ready');watch.observe(el)});
  }
  const roll=one('.slides'), cards=Array.from(roll.children);
  const step=()=>cards[1].offsetLeft-cards[0].offsetLeft;
  const current=()=>Math.max(0,Math.min(cards.length-1, Math.round(roll.scrollLeft/step())||0));
  function update() {
    const n=current();
    cards.forEach((c,i)=>c.classList.toggle('current',i===n));
    one('.paging output').textContent=['၁','၂','၃'][n]+' / ၃';
  }
  let cycling=false,manual=false;
  function move(d) {
    roll.scrollTo({left:((current()+d+cards.length)%cards.length)*step(),behavior:reduced.matches?'instant':'smooth'});
  }
  roll.addEventListener('scroll',update,{passive:true});
  update();
  one('#back').onclick=()=>{manual=true;move(-1)};
  one('#next').onclick=()=>{manual=true;move(1)};
  for(const ev of ['pointerdown','focusin','wheel'])roll.addEventListener(ev,()=>manual=true,{passive:true});
  roll.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}};
  if('IntersectionObserver' in window) {
    const visible=new IntersectionObserver(([e])=>{cycling=e.isIntersecting},{threshold:.4});
    visible.observe(roll);
    setInterval(()=>{if(cycling&&!manual&&!reduced.matches&&!document.hidden&&one('#lightboxModal').classList.contains('hidden'))move(1)},4200);
  }
})();
