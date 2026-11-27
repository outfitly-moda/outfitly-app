import test from 'node:test';
import assert from 'node:assert/strict';
import { products, occasions, styles, recommend } from '../dist/data.js';
import { occasionMatches, sizeFor, validateCombination } from '../dist/outfits/recomendador.js';
const answers = { occasion:'casual', style:'minimalista', clothingSize:'M', shoeSize:'38', pantsSize:'30', budget:null };
test('Every generated result satisfies all filters or explicitly reports no valid combination', () => {
  for(const occasion of Object.keys(occasions)) for(const style of Object.keys(styles)) {
    const values={...answers,occasion,style,budget:400}, result=recommend(products,values);
    if(!result.valid) {assert.deepEqual(result.items,[]);assert.ok(result.error);continue;}
    assert.ok(result.items.every(p=>occasionMatches(p,occasion)&&p.styles.includes(style)&&sizeFor(p,values)!==null));
    assert.ok(result.total<=400);
    assert.equal(result.total,Math.round(result.items.reduce((sum,p)=>sum+Math.round(p.price*100),0))/100);
    assert.ok(validateCombination(products,values,result.items.map(p=>p.id)).valid);
  }
});
test('Own closet admits a dress without marketplace stock, but rejects an incomplete top alone', () => {
  const top={...products[0],owned:true,price:0};
  assert.equal(recommend([top],{...answers,style:top.styles[0]}).valid,false);
  const dress={id:'own-dress',name:'Mi vestido',type:'dress',owned:true,price:0,styles:['minimalista'],occasions:['casual']};
  const result=recommend([dress],answers);
  assert.equal(result.valid,true);assert.deepEqual(result.items,[dress]);assert.equal(result.total,0);
  assert.equal(recommend([],answers).valid,false);
});
test('Alternatives change across distinct compatible bases', () => {
  assert.notDeepEqual(recommend(products,{...answers,style:'casual',variant:0}).items,recommend(products,{...answers,style:'casual',variant:1}).items);
});
