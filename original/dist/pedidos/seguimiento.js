// Presentation reference only; stored IDs remain the source of identity.
export function orderCode(id) {
  let hash=14695981039346656037n;
  for(const char of String(id??'')) hash=BigInt.asUintN(64,(hash^BigInt(char.charCodeAt(0)))*1099511628211n);
  return 'OF-'+hash.toString(36).toUpperCase().padStart(13,'0').slice(-10);
}

export const orderStages = Object.freeze([
  { id:'confirmado', label:'Confirmado', description:'Recibimos tu pedido.' },
  { id:'preparando', label:'En preparación', description:'La marca está preparando tus prendas.' },
  { id:'listo_para_envio', label:'Listo para salir', description:'Tu pedido está listo para su despacho.' },
  { id:'en_camino', label:'En camino', description:'Tu pedido viaja hacia la ciudad de destino.' },
  { id:'en_destino', label:'En destino', description:'Llegó a la ciudad de destino.' },
  { id:'en_reparto', label:'En reparto', description:'Tu pedido está en la ruta de entrega.' },
  { id:'entregado', label:'Entregado', description:'La entrega de tu pedido se completó.' },
].map(Object.freeze));
const stageIndex = status => orderStages.findIndex(stage=>stage.id===status);
export const stageLabel = status => orderStages[stageIndex(status)]?.label || 'Confirmado';

export function shipmentsForOrder(order) {
  if(order.shipments) return order.shipments;
  const brands=new Map((order.items||[]).map(line=>[line.brandId,{brandId:line.brandId,ownerId:line.ownerId??null,status:'confirmado',history:[{status:'confirmado',at:order.date}]}]));
  return [...brands.values()];
}
export function orderTracking(order) {
  const shipments=shipmentsForOrder(order);
  const index=shipments.length?Math.min(...shipments.map(shipment=>stageIndex(shipment.status))):Math.max(0,stageIndex(order.status));
  const status=orderStages[index].id;
  const timeline=orderStages.map((stage,i)=>{
    const dates=shipments.length?shipments.map(shipment=>shipment.history[i]?.at).filter(Boolean):i===0?[order.date]:[];
    return {...stage,complete:i<=index,current:i===index,at:i<=index&&dates.length?dates.reduce((latest,date)=>Date.parse(date)>Date.parse(latest)?date:latest):null};
  });
  return {status,label:stageLabel(status),index,shipments,timeline};
}
export function initializeTracking(order) {
  const shipments=shipmentsForOrder(order);
  return {...order,shipments,status:orderTracking({...order,shipments}).status};
}
export function validOrderTracking(order) {
  if(order.shipments===undefined)return order.status===undefined||order.status==='confirmado';
  if(!Array.isArray(order.shipments)||!order.shipments.length)return false;
  const brands=new Map(order.items.map(line=>[line.brandId,line.ownerId]));
  if(order.shipments.length!==brands.size||new Set(order.shipments.map(s=>s?.brandId)).size!==brands.size)return false;
  for(const shipment of order.shipments) {
    if(!shipment||!brands.has(shipment.brandId)||brands.get(shipment.brandId)!==shipment.ownerId||order.items.some(line=>line.brandId===shipment.brandId&&line.ownerId!==shipment.ownerId))return false;
    const index=stageIndex(shipment.status);
    if(index<0||!Array.isArray(shipment.history)||shipment.history.length!==index+1)return false;
    for(let i=0;i<shipment.history.length;i++) {
      const event=shipment.history[i];
      if(!event||event.status!==orderStages[i].id||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||(i===0?event.at!==order.date:Date.parse(event.at)<Date.parse(shipment.history[i-1].at)||event.actorId!==shipment.ownerId))return false;
    }
  }
  return order.status===orderTracking(order).status;
}
export function advanceShipment(order, {brandId,status,expectedStatus,actorId,at=new Date().toISOString()}) {
  const shipments=shipmentsForOrder(order),shipment=shipments.find(s=>s.brandId===brandId);
  if(!shipment||!actorId||shipment.ownerId!==actorId)throw new Error('Solo puedes actualizar los envíos de tu marca.');
  if(shipment.status===status)return order;
  if(expectedStatus!==shipment.status)throw new Error('El estado cambió. Actualiza la pantalla antes de continuar.');
  if(stageIndex(status)!==stageIndex(shipment.status)+1)throw new Error('Avanza al siguiente estado del envío, sin omitir etapas ni retroceder.');
  if(typeof at!=='string'||!Number.isFinite(Date.parse(at))||Date.parse(at)<Date.parse(shipment.history[shipment.history.length-1].at))throw new Error('Revisa la fecha del equipo antes de actualizar el envío.');
  const updated={...order,shipments:shipments.map(s=>s.brandId===brandId?{...s,status,history:[...s.history,{status,at,actorId}]}:s)};
  return {...updated,status:orderTracking(updated).status};
}
