export const messageLimit=1000;
export const messagesPerBrand=100;
const validId=v=>typeof v==='string'&&/^[a-z0-9-]+$/.test(v);
const validDate=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const owner=(order,brandId)=>order.items.find(l=>l.brandId===brandId)?.ownerId;
export function messageParticipant(order,brandId,session) {
 const lines=order?.items?.filter(l=>l.brandId===brandId)||[],ownerId=lines[0]?.ownerId;
 if(!lines.length||!validId(session?.account?.id)||!['usuario','emprendedor'].includes(session?.role)||lines.some(l=>l.ownerId!==ownerId)||!(session.role==='usuario'?order.buyerId===session.account.id:ownerId===session.account.id))throw Error('Solo puedes consultar conversaciones de tus propios pedidos y marcas.');
 return {ownerId,role:session.role,actorId:session.account.id,canSend:validId(ownerId)};
}
export function validMessages(order) {
 try {
  if(order.messages===undefined)return true;
  const messages=order.messages;
  if(!Array.isArray(messages)||messages.length>500||new Set(messages.map(m=>m.id)).size!==messages.length)return false;
  const intents=new Set(),counts=new Map(),lastDate=new Map();
  for(const m of messages){
   const lines=order.items.filter(l=>l.brandId===m.brandId),own=owner(order,m.brandId),key=m.brandId+'|'+m.senderRole+'|'+m.senderId+'|'+m.intentId;
   if(!lines.length||!validId(own)||lines.some(l=>l.ownerId!==own)||!/^message-[a-z0-9-]+$/.test(m.id)||!/^send-[a-z0-9-]{1,80}$/.test(m.intentId)||!['usuario','emprendedor'].includes(m.senderRole)||m.senderId!==(m.senderRole==='usuario'?order.buyerId:own)||typeof m.text!=='string'||!m.text.trim()||m.text!==m.text.trim()||m.text.length>messageLimit||!validDate(m.at)||Date.parse(m.at)<Date.parse(order.date)||intents.has(key))return false;
   if(Date.parse(m.at)<(lastDate.get(m.brandId)||-Infinity))return false;
   intents.add(key);lastDate.set(m.brandId,Date.parse(m.at));counts.set(m.brandId,(counts.get(m.brandId)||0)+1);
   if(counts.get(m.brandId)>messagesPerBrand)return false;
   if(m.readAt!==undefined||m.readBy!==undefined){
    const receiverRole=m.senderRole==='usuario'?'emprendedor':'usuario',receiverId=receiverRole==='usuario'?order.buyerId:own;
    if(!validDate(m.readAt)||Date.parse(m.readAt)<Date.parse(m.at)||m.readBy?.role!==receiverRole||m.readBy?.id!==receiverId)return false;
   }
  }
  return true;
 }catch{return false;}
}
export function appendMessage(order,values,session,id,at=new Date().toISOString()) {
 const {brandId,intentId}=values,{actorId,role,canSend}=messageParticipant(order,brandId,session);
 if(!canSend)throw Error('Esta marca todavía no tiene una cuenta vinculada para responder mensajes.');
 const text=typeof values.text==='string'?values.text.trim():'';
 if(!text||text.length>messageLimit)throw Error('Escribe un mensaje de entre 1 y 1,000 caracteres.');
 if(typeof intentId!=='string'||!/^send-[a-z0-9-]{1,80}$/.test(intentId))throw Error('No pudimos identificar este envío. Vuelve a abrir la conversación.');
 const previous=order.messages?.find(m=>m.brandId===brandId&&m.senderId===actorId&&m.senderRole===role&&m.intentId===intentId);
 if(previous){if(previous.text!==text)throw Error('Este envío ya fue guardado con otro texto. Actualiza la conversación antes de volver a enviar.');return order;}
 const current=(order.messages||[]).filter(m=>m.brandId===brandId);
 if(current.length>=messagesPerBrand||(order.messages||[]).length>=500)throw Error('La conversación alcanzó el límite de mensajes de esta versión. Puedes consultar su historial.');
 const updated={...order,messages:[...(order.messages||[]),{id,brandId,senderId:actorId,senderRole:role,text,intentId,at}]};
 if(!validMessages(updated))throw Error('No pudimos validar el mensaje. Revisa la fecha del equipo y actualiza la conversación.');return updated;
}
export function readMessages(order,brandId,ids,session,at=new Date().toISOString()) {
 const {actorId,role}=messageParticipant(order,brandId,session);
 if(!Array.isArray(ids)||ids.length>messagesPerBrand||new Set(ids).size!==ids.length||ids.some(id=>!order.messages?.some(m=>m.id===id&&m.brandId===brandId&&m.senderRole!==role)))throw Error('Solo puedes marcar como leídos los mensajes recibidos en esta conversación.');
 const unread=(order.messages||[]).filter(m=>ids.includes(m.id)&&!m.readAt);
 if(!unread.length)return order;
 const updated={...order,messages:order.messages.map(m=>unread.includes(m)?{...m,readAt:at,readBy:{id:actorId,role}}:m)};
 if(!validMessages(updated))throw Error('No pudimos guardar la lectura. Revisa la fecha del equipo.');return updated;
}
export function messageThreads(orders,session,brands=[]) {
 const threads=[];
 for(const order of orders)for(const brandId of new Set(order.items.map(l=>l.brandId))){
  let actor;try{actor=messageParticipant(order,brandId,session);}catch{continue;}
  const items=order.items.filter(l=>l.brandId===brandId),messages=(order.messages||[]).filter(m=>m.brandId===brandId),last=messages.at(-1);
  threads.push({orderId:order.id,brandId,brandName:items[0].brandName||brands.find(b=>b.id===brandId)?.name||'No registrado',buyerLabel:order.delivery?.name||'Compradora del pedido',orderDate:order.date,items,messages,canSend:actor.canSend,unread:messages.filter(m=>m.senderRole!==actor.role&&!m.readAt).length,lastAt:last?.at||order.date,amount:items.reduce((n,l)=>n+Math.round(l.amount*100),0)/100});
 }
 return threads.sort((a,b)=>Date.parse(b.lastAt)-Date.parse(a.lastAt)||a.orderId.localeCompare(b.orderId)||a.brandId.localeCompare(b.brandId));
}
export function createMessageDraftStore(storage) {
 const drafts=new Map(),key=(actor,orderId,brandId)=>'outfitly-message-draft-v1:'+actor+':'+orderId+':'+brandId;
 return {
  get(actor,orderId,brandId){const k=key(actor,orderId,brandId);if(drafts.has(k))return drafts.get(k);try{const d=JSON.parse(storage?.getItem(k)||'null');if(d&&typeof d.text==='string'&&d.text.length<=messageLimit&&/^send-[a-z0-9-]{1,80}$/.test(d.intentId)){drafts.set(k,d);return d;}}catch{}return {text:'',intentId:''};},
  set(actor,orderId,brandId,value){const k=key(actor,orderId,brandId);drafts.set(k,{...value});try{storage?.setItem(k,JSON.stringify(value));return !!storage;}catch{return false;}},
  clear(actor,orderId,brandId){const k=key(actor,orderId,brandId);drafts.delete(k);try{storage?.removeItem(k);}catch{}},
  reset(){drafts.clear();}
 };
}
