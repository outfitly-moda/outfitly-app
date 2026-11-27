export const publicationStates={active:'Publicado',paused:'Pausado',archived:'Retirado'};
export const lowStockThreshold=3;
export const publicationState=product=>product.publicationStatus||'active';
export const publicProduct=product=>publicationState(product)==='active';
export function stockSummary(product) {
  if(product.variants){const variants=product.variants,units=variants.reduce((sum,v)=>sum+v.stock,0);return {units,low:variants.filter(v=>v.stock>0&&v.stock<=lowStockThreshold).map(v=>v.size+' · '+v.color),empty:variants.filter(v=>v.stock===0).map(v=>v.size+' · '+v.color),state:units===0?'empty':variants.some(v=>v.stock>0&&v.stock<=lowStockThreshold)?'low':'available'};}
  const sizes=product.sizes||[],stocks=sizes.map(size=>Number(product.stockBySize?.[size]||0));
  const units=stocks.reduce((sum,n)=>sum+n,0);
  return {units,low:sizes.filter((size,index)=>stocks[index]>0&&stocks[index]<=lowStockThreshold),empty:sizes.filter((size,index)=>stocks[index]===0),state:units===0?'empty':stocks.some(n=>n>0&&n<=lowStockThreshold)?'low':'available'};
}
