import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePromotion, calculatePromotion } from '../../public/js/shared/promotions.js';
import { calculatePromotion as serverCalculate } from '../../server/src/shared/promotions.js';
const base = { code:'ALERONES15', percent:15, mode:'include', categories:['alerones'], active:true };
const items = [{ categoryId:'alerones', unitPrice:1999, quantity:2 }, { categoryId:'lip', unitPrice:3000, quantity:1 }, { categoryId:'parrillas',unitPrice:1200,quantity:1 }];
test('código sin distinguir mayúsculas y 15% sólo alerones; redondeo por unidad', () => {
  const r = calculatePromotion([base], ' alerones15 ', items);
  assert.equal(r.discount, 600); assert.equal(r.items[0].discountPerUnit, 300);
  assert.equal(r.items[1].discountPerUnit, 0); assert.deepEqual(serverCalculate([base], 'alerones15',items),r);
});
test('toda la tienda, varias categorías, y todas excepto una', () => {
  for (const [mode, categories, expected] of [['all',[],1230],['include',['alerones','lip'],1050],['exclude',['alerones'],630]]) {
    assert.equal(calculatePromotion([{...base,mode,categories}],base.code,items).discount,expected);
  }
});
test('no válido, desactivado, repetido y categoría incompatible', () => {
  for(const [list,code] of [[[],base.code],[[{...base,active:false}],base.code],[[base,base],base.code],[[base],'OTRO'],[[{...base,categories:['no-match']}],base.code]])
    assert.equal(calculatePromotion(list,code,items).ok,false);
});
test('validación del panel: límites del porcentaje y selección de categorías', () => {
  for (const p of [{...base,percent:0},{...base,percent:101},{...base,percent:15.5},{...base,categories:[]},{...base,code:'<script>'},{...base,mode:'other'}]) assert.equal(validatePromotion(p).ok,false);
  assert.equal(validatePromotion({...base,code:' verano-26 '}).promotion.code,'VERANO-26');
  assert.equal(validatePromotion({...base,percent:100}).ok,true);
});

test('checkout backend con Firestore y Stripe simulados: no reserva con descuento manipulado y cobra sólo el autorizado', async t => {
  const { db } = await import('../../server/src/lib/firebase.js');
  const { createCheckout } = await import('../../server/src/api/checkout.js');
  const { quotePromotion } = await import('../../server/src/api/promotion.js');
  const { setStripeForTests } = await import('../../server/src/stripe/client.js');
  const { GLS_MIGRATION, GLS_EXTRA_KG_MIGRATION, GLS_NO_GIRTH_MIGRATION } = await import('../../server/src/shipping/gls-tariff.js');
  const data = new Map([
    ['settings/checkout',{enabled:true,maxQtyPerLine:10,promotions:[base]}],
    ['settings/shipping',{carrier:'GLS',defaultWeight:1000,zones:[{id:'peninsula',name:'Península',active:true,countries:['ES'],rates:[{maxWeight:10000,price:500}]}]}],
    ['meta/migrations',{[GLS_MIGRATION]:true,[GLS_EXTRA_KG_MIGRATION]:true,[GLS_NO_GIRTH_MIGRATION]:true}],
    ['products/PROMO1',{active:true,stock:2,categoryId:'alerones',price:1999,name:'Alerón',weight:1000,slug:'a'}],
    ['products/PROMO2',{active:true,stock:1,categoryId:'lip',price:3000,name:'Lip',weight:1000,slug:'b'}],
  ]);
  const snapshots = refs => refs.map(ref=>({exists:data.has(ref.path),id:ref.id,data:()=>data.get(ref.path)}));
  t.mock.method(db,'getAll',async(...refs)=>snapshots(refs));
  const writes=[];
  t.mock.method(db,'runTransaction',async fn=>{
    const pending=[];
    const tx={getAll:async(...refs)=>snapshots(refs),get:async ref=>snapshots([ref])[0],set:(ref,value)=>pending.push({path:ref.path,value}),update:(ref,value)=>pending.push({path:ref.path,value})};
    const result=await fn(tx);writes.push(...pending);return result;
  });
  t.mock.method(db,'_commit',async()=>{});
  const originalCollection=db.collection.bind(db);
  t.mock.method(db,'collection',path=>{const c=originalCollection(path);if(path==='orders') { const q={where:()=>q,count:()=>({get:async()=>({data:()=>({count:0})})})};c.where=()=>q; } return c;});
  const stripe=[];setStripeForTests({checkout:{sessions:{create:async p=>{stripe.push(p);return {id:'test',url:'https://test.invalid',amount_total:p.line_items.reduce((s,i)=>s+i.price_data.unit_amount*i.quantity,0)+p.shipping_options[0].shipping_rate_data.fixed_amount.amount};}}}});
  t.after(()=>setStripeForTests(null));
  const customer={firstName:'Ana',lastName:'Pérez',email:'ana@example.test',phone:'600111222',dni:'12345678Z',line1:'Calle Mayor 1',line2:'',postalCode:'50001',city:'Zaragoza',province:'Zaragoza',country:'ES',notes:''};
  const req=body=>({body,headers:{host:'test.invalid','cf-connecting-ip':'127.0.0.1'}});
  const purchase={items:[{id:'PROMO1',qty:2},{id:'PROMO2',qty:1}],customer,acceptTerms:true,promoCode:'alerones15',expectedSubtotal:6998};
  const quote=await quotePromotion(req({code:'alerones15',items:purchase.items}));assert.equal(quote.discount,600);assert.equal(writes.length,0);
  await assert.rejects(createCheckout(req({...purchase,expectedDiscount:601})),e=>e.code==='promotion_changed');assert.equal(writes.length,0);assert.equal(stripe.length,0);
  const r=await createCheckout(req({...purchase,expectedDiscount:600}));
  const order=writes.find(w=>w.path===`orders/${r.orderId}`).value;
  assert.equal(order.subtotal,6998);assert.equal(order.total,6898);assert.equal(order.promotion.discount,600);assert.equal(stripe[0].line_items[0].price_data.unit_amount,1699);assert.equal(stripe[0].line_items[1].price_data.unit_amount,3000);
});
