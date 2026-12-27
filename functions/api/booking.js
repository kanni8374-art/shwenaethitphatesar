const endpoint = 'https://script.google.com/macros/s/AKfycbzRxQ4LMqNMqgeLp08b_fyFjclLLXKSTY1YQzOCN0f0OS9eBFhIAUC4LoeSbt6QP0nK/exec';
// Validate before forwarding the existing order contract to the studio.
export async function onRequestPost({request}) {
  const reply=(status,data={ok:false})=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
  if(request.headers.get('Origin')!==new URL(request.url).origin ||
    request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply(403);
  if(Number(request.headers.get('Content-Length'))>2300000)return reply(413);
  let body;
  try{body=await request.json();}catch{return reply(400);}
  const {customerName,phone,customerEmail,packageName,themeLabel,eventDate,totalPrice,depositAmount,notes,slipImage}=body||{};
  const valid=(value,max)=>typeof value==='string' && value.trim() && value.length<=max;
  const day=new Date(Date.now()+23400000).toISOString().slice(0,10);
  if(!valid(customerName,200)||!valid(phone,11)||!/^09\d{7,9}$/.test(phone)||
    !valid(customerEmail,254)||!/^\S+@[^@\s]+\.[^@\s]+$/.test(customerEmail)||
    !valid(packageName,150)||!valid(themeLabel,300)||!valid(eventDate,10)||
    !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)||eventDate<day||isNaN(Date.parse(eventDate))||
    new Date(eventDate).toISOString().slice(0,10)!==eventDate||
    !Number.isSafeInteger(totalPrice)||totalPrice<=0||totalPrice>999999999999||
    !Number.isSafeInteger(depositAmount)||depositAmount<0||depositAmount>totalPrice||
    typeof notes!=='string'||notes.length>3000||typeof slipImage!=='string'||slipImage.length>2200000||
    (slipImage&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(slipImage)))return reply(400);
  try{
    const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({customerName,phone,customerEmail,packageName,themeLabel,eventDate,totalPrice,depositAmount,notes,slipImage})});
    const data=await res.json();
    if(!res.ok||!data?.ok||!data.orderId)return reply(502);
    return reply(200,{ok:true,orderId:String(data.orderId)});
  }catch{return reply(502);}
}

// The static-site fallback checks for this marker before sending, never after a POST.
export function onRequestGet() {
  return Response.json({booking:1},{headers:{'Cache-Control':'no-store'}});
}
