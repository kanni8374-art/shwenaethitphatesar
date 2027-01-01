'use strict';
const $ = id => document.getElementById(id);
const PACKAGES = {standard:{name:'Live Photo Wall ပါ မင်္ဂလာဖိတ်စာ'},royal:{name:'ဗီဒီယိုနှင့် ဓာတ်ပုံဖန်တီးမှုပါ မင်္ဂလာဖိတ်စာ'}};
let selectedPkg = 'standard', booking = false, themes = [], slipDataUrl = '';
    function showToast(m) {
      const t = document.getElementById('toast');
      t.textContent = m; t.classList.remove('hidden');
      clearTimeout(t._tid); t._tid = setTimeout(() => t.classList.add('hidden'), 2800);
    }

    function selectPackage(key) {
      selectedPkg = PACKAGES[key] ? key : 'royal';
      const p = PACKAGES[selectedPkg];
      const stdCard = document.getElementById('pkgCardStandard');
      const royCard = document.getElementById('pkgCardRoyal');
      const stdBtn = document.getElementById('pkgStandardBtnText');
      const royBtn = document.getElementById('pkgRoyalBtnText');

      if (selectedPkg === 'standard') {
        stdCard.classList.add('active'); royCard.classList.remove('active');
        stdBtn.textContent = '✓ ရွေးချယ်ထားသည်';
        stdBtn.className = 'text-center py-2 rounded-full bg-gradient-to-r from-[#C89632] to-[#F3D27C] text-xs font-bold text-[#1B1105]';
        royBtn.textContent = 'ဒီ Package ရွေးမယ်';
        royBtn.className = 'text-center py-2 rounded-full border border-[#E5B85B]/45 text-xs font-bold text-[#F8DFA0]';
      } else {
        royCard.classList.add('active'); stdCard.classList.remove('active');
        royBtn.textContent = '✓ ရွေးချယ်ထားသည်';
        royBtn.className = 'text-center py-2 rounded-full bg-gradient-to-r from-[#C89632] to-[#F3D27C] text-xs font-bold text-[#1B1105]';
        stdBtn.textContent = 'ဒီ Package ရွေးမယ်';
        stdBtn.className = 'text-center py-2 rounded-full border border-[#E5B85B]/45 text-xs font-bold text-[#F8DFA0]';
      }

      stdCard.setAttribute('aria-pressed',key==='standard');
      royCard.setAttribute('aria-pressed',key==='royal');
      updateOffer();
    }
const kinds = {
  w:'မင်္ဂလာဆောင်',a:'အလှူ / ရှင်ပြု',b:'မွေးနေ့ဖိတ်စာ',g:'VIP မွေးနေ့ဆုတောင်းကတ်',
  s:'မင်္ဂလာဆွမ်းကျွေး',h:'အိမ်သစ်တက် / ဆိုင်ဖွင့်',e:'စေ့စပ် / နှစ်ပတ်လည်',
  gr:'ဘွဲ့ယူ / ဂုဏ်ပြုညစာ',c:'ကုမ္ပဏီပွဲ'
};
const kind = $('eventKind'), design = $('themeSelect'), day = $('eventDateInput');
const form = $('orderForm'), send = $('submitOrderBtn');
const params = new URLSearchParams(location.search);
const prefix = key => key.match(/^[a-z]+/)[0];
const today = () => new Date(Date.now()+23400000).toISOString().slice(0,10);
const digits = v => v.replace(/[၀-၉]/g,d=>String(d.charCodeAt(0)-4160));
const mm = n => n.toLocaleString('en-US').replace(/\d/g,d=>'၀၁၂၃၄၅၆၇၈၉'[d]);
const label = () => kind.value==='w' ? PACKAGES[selectedPkg].name : kinds[kind.value];
const hideDraft = () => { $('inquiry').hidden = true; $('error').textContent=''; };
// Keep the agreed total and deposit under the studio's existing booking process.
function offerApplies() {
  return document.documentElement.classList.contains('new-year');
}
function updateOffer() {
  const offer = offerApplies();
  $('nyOrder').hidden = !offer;
  $('regularIntro').hidden = offer;
  $('choices').classList.toggle('other-year', !!day.value && !day.value.startsWith('2027-'));
  $('choices').classList.toggle('wedding-offer', offer && kind.value === 'w');
  $('nyOrderTitle').textContent = offer && kind.value === 'w' ? 'နှစ်သစ်ကူး 50% OFF · ၇၅,၀၀၀ ကျပ်' : 'အခြားဖိတ်စာများ 50% OFF';
  $('ask').textContent = offer ? 'အထူးဈေး စုံစမ်းမယ်' : 'ဈေးနှုန်းမေးမယ်';
  $('book').textContent = offer ? 'အတည်ပြုပြီး မှာမယ်' : 'ဈေးညှိပြီး မှာမယ်';
  if (!booking) send.textContent = offer ? 'စုံစမ်းစာ ပြင်ဆင်မယ်' : 'ဈေးမေးစာ ပြင်ဆင်မယ်';
  $('total').placeholder = offer && kind.value === 'w' ? '၇၅,၀၀၀ ကျပ်' : 'ဈေးနှုန်းမေးမြန်းရန်';
}
document.addEventListener('snt-offer-change', () => { updateOffer(); hideDraft(); });
day.addEventListener('input', updateOffer);
function loadDesigns(key) {
  const choices = themes.filter(t=>prefix(t.key)===kind.value);
  design.replaceChildren(...choices.map(t=>new Option(t.label,t.key)));
  if(choices.some(t=>t.key===key)) design.value=key;
  $('weddingOnly').hidden = kind.value!=='w';
  $('orderTitle').textContent=kinds[kind.value]+' အတွက်';
  send.disabled = !choices.length;
  updateOffer();
  hideDraft();
}
function mode(isBooking) {
  booking=isBooking;
  $('ask').setAttribute('aria-pressed',!booking);
  $('book').setAttribute('aria-pressed',booking);
  $('modeHelp').textContent=booking?'ဈေးနှုန်းသဘောတူပြီးမှ အော်ဒါ ပေးပို့ပါ။ အတည်ပြုချက်ကို စတူဒီယိုက ပြန်ပေးပါမယ်။':'စရန်ငွေနဲ့ Email မလိုပါ။ ပွဲရက် မသတ်မှတ်ရသေးရင် ချန်ထားနိုင်ပါတယ်။';
  for(const id of ['customerNameInput','customerEmailInput']) {
    $(id).required=booking;
    $(id).parentElement.hidden=!booking;
  }
  day.required=booking;
  $('pay').hidden=!booking;
  $('paymentAccount').hidden=!booking||!$('agreed').checked;
  if (booking) send.textContent='အော်ဒါ ပေးပို့မယ်';
  updateOffer();
  hideDraft();
}
for (const key of ['standard','royal']) {
  const card = $(key==='standard'?'pkgCardStandard':'pkgCardRoyal');
  card.tabIndex=0; card.setAttribute('role','button');
  card.onclick=()=>{selectPackage(key); hideDraft();};
  card.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();card.click();}};
}
$('ask').onclick=()=>mode(false);
$('book').onclick=()=>mode(true);
$('agreed').onchange=()=>{$('paymentAccount').hidden=!$('agreed').checked;};
kind.onchange=()=>loadDesigns();
day.min=today();
form.oninput=hideDraft;
selectPackage(params.get('pkg')==='royal'?'royal':'standard');
mode(false);
async function init() {
  try {
    const res=await fetch('themes.json?v=27');
    themes=(await res.json()).themes;
    const requested=String(params.get('theme')||'').toLowerCase();
    const chosen=themes.find(t=>t.key===requested);
    for(const [id,title] of Object.entries(kinds)) kind.add(new Option(title,id));
    kind.value=chosen?prefix(chosen.key):params.get('event')==='ahlu'?'a':'w';
    loadDesigns(requested);
  } catch {
    $('modeHelp').textContent='ဒီဇိုင်းစာရင်း မရသေးပါ။ ပြန်ဖွင့်ပါ သို့မဟုတ် ၀၉-၂၅၉၉၀၆၉၀၂ ကို ဆက်သွယ်ပါ။';
  }
}
init();
function money(input){
  const val=digits(input.value.trim()).replace(/[, ]/g,'');
  return /^\d{1,12}$/.test(val)?Number(val):NaN;
}
function amounts(){
  const total=money($('total')),deposit=money($('deposit'));
  const correct=total>0 && deposit>=0 && deposit<=total;
  $('balance').textContent=correct?'လက်ကျန် '+mm(total-deposit)+' ကျပ်':'စုစုပေါင်းနဲ့ စရန်ငွေကို မှန်ကန်စွာ ဖြည့်ပါ။ စရန်ငွေ မလိုပါက ၀ ထည့်ပါ။';
  return correct?{total,deposit}:null;
}
$('total').oninput=$('deposit').oninput=amounts;
async function copy(text,field) {
  try {await navigator.clipboard.writeText(text);showToast('ကူးယူပြီးပါပြီ။');}
  catch {if(field)field.select();showToast('စာကို ဖိထားပြီး ကူးယူပါ။');}
}
$('copyText').onclick=()=>copy($('message').value,$('message'));
const account=document.querySelector('[data-copy-kpay]');
account.onclick=()=>copy(account.dataset.copyKpay);
const file=$('slipFileInput');
let pending=false;
file.onchange=async()=>{
  const f=file.files[0]; slipDataUrl='';
  $('slipPreviewWrap').classList.add('hidden');
  $('slipPlaceholder').classList.remove('hidden');
  if(!f)return;
  pending=true;
  try {
    if(f.size>12000000)throw Error();
    const bitmap=await createImageBitmap(f);
    const scale=Math.min(1,1000/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(bitmap.width*scale); canvas.height=Math.round(bitmap.height*scale);
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    if(file.files[0]!==f)return;
    slipDataUrl=canvas.toDataURL('image/jpeg',.84);
    $('slipPreviewImg').src=slipDataUrl;
    $('slipPreviewWrap').classList.remove('hidden');
    $('slipPlaceholder').classList.add('hidden');
  } catch {file.value='';$('error').textContent='ဖြတ်ပိုင်းပုံကို ဖတ်မရပါ။ 12 MB အောက် ပုံတစ်ပုံ ထပ်ရွေးပေးပါ။';}
  finally {pending=false;}
};
function validate(){
  const phone=digits($('phoneInput').value).replace(/[\s()-]/g,'').replace(/^\+?95/,'0');
  const errors={
    customerNameInput:booking&&!$('customerNameInput').value.trim()?'အမည်ထည့်ပါ။':'',
    phoneInput:/^09\d{7,9}$/.test(phone)?'':'09 သို့မဟုတ် +959 နဲ့စတဲ့ ဖုန်းနံပါတ် ထည့်ပါ။',
    customerEmailInput:booking&&(!$('customerEmailInput').validity.valid||!/^\S+@[^@\s]+\.[^@\s]+$/.test($('customerEmailInput').value))?'အသုံးပြုနေတဲ့ Email ထည့်ပါ။':'',
    eventDateInput:(day.validity.badInput||(!day.value&&booking)||(day.value&&day.value<today()))?'ယနေ့ သို့မဟုတ် လာမယ့် ပွဲရက် ရွေးပါ။':''
  };
  let focus;
  for (const [id,error] of Object.entries(errors)) {
    $(id+'Error').textContent=error;
    $(id).setAttribute('aria-invalid',Boolean(error));
    if(error&&!focus)focus=$(id);
  }
  if(focus){focus.focus();return;}
  return phone;
}
form.onsubmit=async e=>{
  e.preventDefault();
  if(send.disabled)return;
  hideDraft();
  const phone=validate();
  if(!phone)return;
  const theme=design.selectedOptions[0].text, notes=$('notesInput').value.trim();
  if(!booking) {
    const greeting = offerApplies() && kind.value === 'w'
      ? 'မင်္ဂလာပါ ရွှေနေ့သစ်။ နှစ်သစ်ကူး promotion အတွင်း မင်္ဂလာဆောင်ဖိတ်စာ ၇၅,၀၀၀ ကျပ် package ကို ကြိုတင်အပ်နှံချင်ပါတယ်။'
      : offerApplies() ? 'မင်္ဂလာပါ ရွှေနေ့သစ်။ နှစ်သစ်ကူး 50% လျှော့ဈေးနဲ့ အခြားပွဲဖိတ်စာ ဈေးနှုန်းမေးလိုပါတယ်။' : 'မင်္ဂလာပါ ရွှေနေ့သစ်။ ဈေးနှုန်းမေးလိုပါတယ်။';
    $('message').value=[greeting, label(),theme,day.value||'ပွဲရက် မသတ်မှတ်ရသေးပါ။',phone,notes].filter(Boolean).join('\n');
    $('inquiry').hidden=false;
    $('message').focus();
    return;
  }
  const price=amounts();
  if(!price||!$('agreed').checked||pending){
    $('error').textContent=!price?'ငွေပမာဏကို စစ်ဆေးပါ။':pending?'ဖြတ်ပိုင်းပြင်ဆင်နေပါတယ်။ ခဏစောင့်ပါ။':'စတူဒီယိုနဲ့ သဘောတူထားကြောင်း အမှန်ခြစ်ပါ။';
    $('error').focus(); return;
  }
  const customerEmail=$('customerEmailInput').value.trim();
  const payload={customerName:$('customerNameInput').value.trim(), phone,customerEmail,
    packageName:label(),themeLabel:theme,eventDate:day.value,totalPrice:price.total,depositAmount:price.deposit,
    notes:['RSVP Email: '+customerEmail,offerApplies() && price.total === 75000 ? 'New Year 2027 · 50% OFF' : '',notes].filter(Boolean).join('\n'),slipImage:slipDataUrl};
  form.inert=true;$('choices').inert=true;send.disabled=true;send.textContent='ပို့နေပါတယ်…';
  try{
    // Some deployments serve only static files. Use the existing Apps Script on those hosts.
    // Choose the transport before sending to avoid duplicate orders on timeout.
    const probe = await fetch('/api/booking',{cache:'no-store',signal:AbortSignal.timeout(8000)});
    const isStatic = [404,405].includes(probe.status) ||
      (probe.ok && probe.headers.get('content-type')?.includes('text/html'));
    if (!isStatic && (!probe.ok || (await probe.json()).booking !== 1)) throw Error();
    const target = isStatic ? 'https://script.google.com/macros/s/AKfycbzRxQ4LMqNMqgeLp08b_fyFjclLLXKSTY1YQzOCN0f0OS9eBFhIAUC4LoeSbt6QP0nK/exec' : '/api/booking';
    const res=await fetch(target,{method:'POST',headers:{'Content-Type':isStatic?'text/plain;charset=utf-8':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(45000)});
    const data=await res.json();
    if(!res.ok||!data.ok||!data.orderId)throw Error();
    $('confirmedOrderId').textContent=data.orderId;
    $('viberConfirmBtn').href='viber://forward?text='+encodeURIComponent('ရွှေနေ့သစ် အော်ဒါ '+data.orderId+' ကို အတည်ပြုချင်ပါတယ်။');
    try{sessionStorage.setItem('snt-receipt',data.orderId);}catch{}
    form.hidden=true; $('choices').hidden=true;
    $('orderSuccessBox').classList.remove('hidden');
    $('orderSuccessBox').scrollIntoView();
  }catch{
    $('error').textContent='အော်ဒါလက်ခံရရှိမှု အတည်မပြုနိုင်သေးပါ။ ထပ်မပို့ခင် ၀၉-၂၅၉၉၀၆၉၀၂ ကို ဆက်သွယ်စစ်ဆေးပါ။';
  }finally{
    form.inert=false;$('choices').inert=false;send.disabled=false;send.textContent='အော်ဒါ ပေးပို့မယ်';
  }
};
