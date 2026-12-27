(() => {
  const panel = document.getElementById('filters');
  const cards = [...document.querySelectorAll('#new-colors article,#weddingGrid article')];
  const controls = panel.querySelectorAll('select');
  const colors = {
    gold:'01 05 06 11 16 21 23a 23b 24a 24e', green:'02 11 13 17 20 22a 24a',
    rose:'07 09 10 14 22b 24b', red:'05 12 15 16 23b 24d', blue:'03 18 23c 24c',
    ivory:'04 19 20 23a',purple:'08 22c'
  };
  const traditional='01 05 06 11 12 15 21 23a 23b 23c 24a 24b 24c 24d 24e'.split(' ');
  const illustrations='09 10 13 14 20'.split(' ');
  function update() {
    const [color,style,portrait]=Array.from(controls,select=>select.value);
    let total=0;
    for(const card of cards) {
      const key=card.querySelector('a').href.match(/wedding-(\d+[a-z]?)-/)[1];
      const match=(!color||colors[color].split(' ').includes(key))&&
        (!style||traditional.includes(key)===(style==='classic'))&&
        (!portrait||illustrations.includes(key)===(portrait==='illustration'));
      card.hidden=!match;
      if(match)total++;
    }
    for(const group of document.querySelectorAll('.color-family,#new-colors'))
      group.hidden=!group.querySelector('article:not([hidden])');
    document.getElementById('latest').hidden=!document.querySelector('#weddingGrid article:not([hidden])');
    document.querySelector('#weddingGrid h2').hidden=Array.from(controls).some(c=>c.value);
    panel.querySelector('output').textContent=total?String(total).replace(/\d/g,d=>'၀၁၂၃၄၅၆၇၈၉'[d])+' မျိုး တွေ့ပါတယ်':'မတွေ့ပါ။ ရွေးချယ်မှု ပြောင်းကြည့်ပါ။';
  }
  panel.onchange=update;
  panel.querySelector('button').onclick=()=>{controls.forEach(c=>c.value='');update();};
  update();
})();
