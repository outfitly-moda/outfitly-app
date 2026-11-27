import { requestOpen,brandCancelled } from '../pedidos/solicitudes-datos.js';
import { shipmentsForOrder,stageLabel } from '../pedidos/seguimiento.js';
import { publicProduct, publicationState, lowStockThreshold } from './estado-producto.js';
export { lowStockThreshold } from './estado-producto.js';
const cents=value=>Math.round(value*100);
const validDate=value=>Number.isFinite(Date.parse(value));
const monthKey=value=>new Date(Number(value)-5*3600000).toISOString().slice(0,7);

// A read-only projection: both the brand and every line must belong to this owner.
export function merchantDashboard({ownerId,brands=[],products=[],orders=[],now=Date.now()}) {
  if(typeof ownerId!=='string'||! /^[a-z0-9-]+$/.test(ownerId))throw new Error('Identifica la cuenta del emprendimiento.');
  const ownedBrands=brands.filter(b=>b.ownerId===ownerId),ownedIds=new Set(ownedBrands.map(b=>b.id));
  const activeIds=new Set(ownedBrands.filter(b=>!b.deletedAt).map(b=>b.id));
  const ownProducts=products.filter(p=>p.ownerId===ownerId&&ownedIds.has(p.brand));
  const activeProducts=ownProducts.filter(p=>activeIds.has(p.brand)&&publicProduct(p));
  const scoped=orders.map(order=>{
    const items=(order.items||[]).filter(line=>line.ownerId===ownerId&&ownedIds.has(line.brandId));
    const ids=new Set(items.map(line=>line.brandId));
    const payments=[...ids].map(brandId=>{
      const amount=items.filter(l=>l.brandId===brandId).reduce((sum,l)=>sum+cents(l.amount),0)/100;
      const saved=order.payments?.find(p=>p.brandId===brandId);
      const registered=saved&&['pendiente','recibido'].includes(saved.status)&&validDate(saved.at)&&Number.isFinite(saved.amount)&&cents(saved.amount)===cents(amount);
      return {brandId,brandName:items.find(l=>l.brandId===brandId)?.brandName||ownedBrands.find(b=>b.id===brandId)?.name||'No registrado',amount,cancelled:brandCancelled(order,brandId),status:registered?saved.status:'no_registrado',at:registered?saved.at:null};
    });
    const shipments=shipmentsForOrder(order).filter(s=>s.ownerId===ownerId&&ids.has(s.brandId));
    const requests=(order.requests||[]).filter(r=>ids.has(r.brandId)).map(r=>({...r,orderId:order.id,brandName:payments.find(p=>p.brandId===r.brandId)?.brandName}));
    return {id:order.id,date:order.date,items,payments,shipments,requests,paymentMethod:order.paymentMethod,subtotal:items.reduce((sum,l)=>sum+cents(l.amount),0)/100};
  }).filter(order=>order.items.length).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const amounts=scoped.reduce((sum,o)=>sum+cents(o.subtotal),0)/100;
  const payments=scoped.flatMap(o=>o.payments.map(p=>({...p,orderId:o.id,orderDate:o.date,method:o.paymentMethod})));
  const received=payments.filter(p=>p.status==='recibido'),pendingPayments=payments.filter(p=>p.status==='pendiente'&&!p.cancelled),unknownPayments=payments.filter(p=>p.status==='no_registrado'&&!p.cancelled);
  const requests=scoped.flatMap(o=>o.requests).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  const pendingRequests=requests.filter(requestOpen);
  const variants=activeProducts.flatMap(p=>(p.variants||p.sizes.map(size=>({size,stock:p.stockBySize[size]}))).map(v=>({...v,productId:p.id,name:p.name,brandId:p.brand}))),lowStock=variants.filter(v=>v.stock>0&&v.stock<=lowStockThreshold),soldOut=variants.filter(v=>v.stock===0);
  const unitsByProduct=new Map();
  for(const order of scoped)for(const line of order.items)unitsByProduct.set(line.productId,(unitsByProduct.get(line.productId)||0)+line.qty);
  const featured=[...activeProducts].sort((a,b)=>(unitsByProduct.get(b.id)||0)-(unitsByProduct.get(a.id)||0)||(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0)||a.name.localeCompare(b.name,'es')).slice(0,4).map(p=>({...p,soldUnits:unitsByProduct.get(p.id)||0,stock:p.sizes.reduce((sum,size)=>sum+p.stockBySize[size],0)}));
  const localNow=new Date(Number(now)-5*3600000),year=localNow.getUTCFullYear(),month=localNow.getUTCMonth();
  const months=Array.from({length:6},(_,index)=>{
    const date=new Date(Date.UTC(year,month-5+index,1)),key=date.toISOString().slice(0,7);
    const monthOrders=scoped.filter(o=>validDate(o.date)&&monthKey(Date.parse(o.date))===key);
    const monthReceived=received.filter(p=>validDate(p.at)&&monthKey(Date.parse(p.at))===key);
    return {key,label:date.toLocaleDateString('es-PE',{month:'short',timeZone:'UTC'}),title:date.toLocaleDateString('es-PE',{month:'long',year:'numeric',timeZone:'UTC'}),orders:monthOrders.reduce((sum,o)=>sum+cents(o.subtotal),0)/100,received:monthReceived.reduce((sum,p)=>sum+cents(p.amount),0)/100,count:monthOrders.length};
  });
  const activity=[];
  for(const order of scoped){
    activity.push({id:'order-'+order.id,kind:'order',orderId:order.id,title:'Pedido recibido',detail:order.items.map(l=>`${l.qty} × ${l.name}`).join(' · '),amount:order.subtotal,at:order.date});
    for(const p of order.payments.filter(p=>p.status==='recibido'))activity.push({id:'payment-'+order.id+p.brandId,kind:'payment',orderId:order.id,title:'Cobro registrado',detail:p.brandName,amount:p.amount,at:p.at});
    for(const r of order.requests)activity.push({id:r.id,kind:'request',requestId:r.id,orderId:order.id,title:r.status==='pendiente'?'Solicitud pendiente':'Solicitud de atención',detail:r.brandName,at:r.at});
    for(const shipment of order.shipments)for(const event of shipment.history.slice(1))activity.push({id:'shipment-'+order.id+shipment.brandId+event.status,kind:'shipment',orderId:order.id,title:stageLabel(event.status),detail:order.payments.find(p=>p.brandId===shipment.brandId)?.brandName||'Tu marca',at:event.at});
  }
  for(const p of ownProducts){
    const manageable=activeIds.has(p.brand)&&publicationState(p)!=='archived',inactiveReason=activeIds.has(p.brand)?'Producto retirado':'Marca archivada';
    if(validDate(p.createdAt))activity.push({id:'product-'+p.id,kind:'product',productId:p.id,active:manageable,inactiveReason,title:'Producto publicado',detail:p.name,at:p.createdAt});
    if(validDate(p.statusChangedAt))activity.push({id:'status-'+p.id,kind:'product',productId:p.id,active:manageable,inactiveReason,title:publicationState(p)==='paused'?'Publicación pausada':publicationState(p)==='archived'?'Producto retirado':'Publicación activada',detail:p.name,at:p.statusChangedAt});
    if(validDate(p.updatedAt)&&p.updatedAt!==p.createdAt)activity.push({id:'updated-'+p.id,kind:'product',productId:p.id,active:manageable,inactiveReason,title:'Producto actualizado',detail:p.name,at:p.updatedAt});
  }
  const shipments=scoped.flatMap(o=>o.shipments.filter(s=>!brandCancelled(o,s.brandId)).map(s=>({...s,orderId:o.id})));
  return {brand:ownedBrands.find(b=>!b.deletedAt)||null,brands:ownedBrands,products:activeProducts,orders:scoped,featured,payments,pendingRequests,activity:activity.filter(e=>validDate(e.at)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id)).slice(0,8),months,lowStock,soldOut,shipments,
    metrics:{orderAmount:amounts,orderCount:scoped.length,units:scoped.reduce((sum,o)=>sum+o.items.reduce((n,l)=>n+l.qty,0),0),receivedAmount:received.reduce((sum,p)=>sum+cents(p.amount),0)/100,receivedCount:received.length,refundedAmount:scoped.flatMap(o=>o.requests).reduce((n,r)=>n+cents(r.refund?.amount||0),0)/100,pendingAmount:pendingPayments.reduce((sum,p)=>sum+cents(p.amount),0)/100,pendingPaymentCount:pendingPayments.length,unknownPaymentCount:unknownPayments.length,pendingRequestCount:pendingRequests.length,publishedCount:activeProducts.length,preparing:shipments.filter(s=>['confirmado','preparando'].includes(s.status)).length,ready:shipments.filter(s=>s.status==='listo_para_envio').length,delivered:shipments.filter(s=>s.status==='entregado').length},updatedAt:new Date(Number(now)).toISOString()};
}
