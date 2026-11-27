import { shipmentsForOrder } from './seguimiento.js';
import { brandCancelled } from './solicitudes-datos.js';
export const reviewLimit=600;
export const reviewLabels=['','Muy mala','Mala','Regular','Buena','Excelente'];
export function reviewEligible(order,productId) {
 const line=order.items?.find(l=>l.productId===productId);
 return !!line&&!brandCancelled(order,line.brandId)&&shipmentsForOrder(order).some(s=>s.brandId===line.brandId&&s.status==='entregado');
}
export function validReviews(order) {
 try {return order.reviews===undefined||Array.isArray(order.reviews)&&order.reviews.length<=order.items.length&&new Set(order.reviews.map(r=>r.productId)).size===order.reviews.length&&order.reviews.every(r=>order.items.some(l=>l.productId===r.productId)&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5&&typeof r.comment==='string'&&r.comment.length<=reviewLimit&&typeof r.at==='string'&&Number.isFinite(Date.parse(r.at))&&(r.createdAt===undefined||typeof r.createdAt==='string'&&Number.isFinite(Date.parse(r.createdAt))&&Date.parse(r.createdAt)<=Date.parse(r.at))&&(r.revision===undefined||Number.isInteger(r.revision)&&r.revision>0));}catch{return false;}
}
export const reviewRevision=r=>r?JSON.stringify([r.rating,r.comment,r.at,r.revision||0]):'none';
export function latestReview(orders,buyerId,productId) {
 return orders.filter(o=>o.buyerId===buyerId).flatMap(order=>(order.reviews||[]).filter(r=>r.productId===productId).map(review=>({order,review}))).sort((a,b)=>Date.parse(b.review.at)-Date.parse(a.review.at))[0];
}
// Public projection: no buyer IDs, names, receipt IDs, addresses or payment data.
export function productReviews(orders,productId) {
 const byBuyer=new Map();
 for(const order of orders){
  if(!validReviews(order)||!reviewEligible(order,productId))continue;
  for(const r of order.reviews||[])if(r.productId===productId){
   const previous=byBuyer.get(order.buyerId);
   if(!previous||Date.parse(r.at)>Date.parse(previous.at))byBuyer.set(order.buyerId,{rating:r.rating,comment:r.comment,at:r.at,edited:r.revision>1||!!r.createdAt&&r.createdAt!==r.at});
  }
 }
 const entries=[...byBuyer.values()].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)),count=entries.length;
 return {count,average:count?entries.reduce((sum,r)=>sum+r.rating,0)/count:null,distribution:[5,4,3,2,1].map(rating=>({rating,count:entries.filter(r=>r.rating===rating).length})),entries};
}
