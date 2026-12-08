const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const read = path => readFileSync(join(__dirname,'..',path),'utf8');
const page = read('products/protocol/index.html');
const ingredients = read('shopify/sections/fw-ingredients.liquid');
const drawer = read('shopify/sections/fw-cart-drawer.liquid');
const store = read('shopify/assets/fw-store.js');

test('Every formula has three individual explanations and its full label in both storefronts', () => {
  for (const source of [page,ingredients]) for (const name of ['core','vitality','omega']) {
    for (let n=1;n<=3;n++) {
      const id = name+'-'+n;
      assert.ok(source.includes('aria-controls="panel-'+id+'"'));
      assert.ok(source.includes('id="panel-'+id+'" aria-labelledby="tab-'+id+'"'));
    }
    assert.match(source,new RegExp('Full '+name+' label</summary><table>','i'));
  }
});

test('The preview drawer shows refund coverage when empty and beside the purchase action when filled', () => {
  const nodes = new Map();
  function element(selector) {
    if (!nodes.has(selector)) nodes.set(selector,{dataset:{},setAttribute(){},addEventListener(){},textContent:'',innerHTML:''});
    return nodes.get(selector);
  }
  for (const monthly of [0,1]) {
    const document = {body:{dataset:{assetPath:'/assets/'}},querySelector:element,querySelectorAll:()=>[],dispatchEvent(){}};
    vm.runInNewContext(read('preview/cart.js'),{document,URL,location:{href:'https://example.test/'},localStorage:{getItem:()=>JSON.stringify({monthly,once:0})},Event:class {}});
    const markup=element('[data-bag-body]').innerHTML;
    assert.match(markup,/30-Day Money-Back Guarantee/);
    if (monthly) {
      const footer=markup.slice(markup.indexOf('class="bag-pay"'));
      assert.match(footer,/refund-card[\s\S]+data-preview-checkout[\s\S]+arrival-ticket[\s\S]+data-delivery[\s\S]+data-dispatch/);
      assert.match(markup,/\$0 · Free/);
    } else assert.match(markup,/Your cart is empty/);
  }
  assert.match(drawer,/bag-pay[\s\S]+render 'fw-refund'[\s\S]+name="checkout"[\s\S]+render 'fw-arrival'/);
});

test('Dispatch and arrival dates are ordered and use business days across a weekend and year end', () => {
  const fn=store.slice(store.indexOf('  function deliveryWindow('),store.indexOf('  function showDelivery()'));
  const estimate=vm.runInNewContext(fn+'; deliveryWindow');
  for(const when of [new Date(2026,11,6,9),new Date(2026,11,31,15),new Date(2027,0,1,9)]) {
    const [first,last,dispatch]=estimate(when);
    assert.ok(dispatch<first && first<last);
    for(const day of [dispatch,first,last]) assert.ok(![0,6].includes(day.getUTCDay()));
  }
});

test('Action buttons acknowledge pointer and keyboard input immediately and respect reduced motion', () => {
  const start=store.indexOf('// Animate the actual control');
  const script=store.slice(start,store.indexOf("document.addEventListener('bult:plan-updated'",start));
  for (const reduced of [false,true]) {
    const handlers={},calls=[];
    const control={animate(frames,options){calls.push({frames,options});return {cancel(){}}}};
    vm.runInNewContext(script,{document:{addEventListener(name,fn){handlers[name]=fn}},matchMedia:()=>({matches:reduced})});
    const target={closest:()=>control};
    handlers.pointerdown({target});
    handlers.click({target,detail:0});
    assert.equal(calls.length,reduced?0:2);
    if (!reduced) assert.ok(calls.every(c=>c.frames.length>=3 && c.options.duration<=400));
  }
});

test('The product preview adds the chosen number of boxes at the selected plan price', () => {
  for (const [plan, price] of [['monthly',69], ['once',112]]) {
    const handlers = new Map();
    const elements = new Map();
    let saved;
    function lookup(selector) {
      if (!elements.has(selector)) elements.set(selector, {
        dataset:{}, textContent:'', innerHTML:'', setAttribute(){}, addEventListener(){}, showModal(){}
      });
      return elements.get(selector);
    }
    const form = {elements:{plan:{value:plan},quantity:{value:'3'}},querySelector:lookup,
      addEventListener(event,handler){handlers.set(event,handler)}};
    const document = {body:{dataset:{assetPath:'/assets/'}},querySelector:lookup,
      querySelectorAll:selector=>selector==='[data-preview-form]'?[form]:[],dispatchEvent(){}};
    vm.runInNewContext(read('preview/cart.js'),{document,URL,location:{href:'https://example.test/'},
      localStorage:{getItem:()=>null,setItem:(k,v)=>{saved=JSON.parse(v)}},Event:class {},CustomEvent:class {}});
    assert.equal(lookup('[data-selected-price]').textContent,'· $'+3*price);
    handlers.get('submit')({preventDefault(){}});
    assert.equal(saved[plan],3);
  }
});

test('The two purchase options precede the terms, submit button and delivery estimate', () => {
  for (const [source, terms] of [[page, 'data-plan-note'], [read('shopify/snippets/fw-buy.liquid'), 'data-purchase-terms']]) {
    const panel = source.slice(source.indexOf('<fieldset class="pack-panel">'));
    const positions = ['Buy once', 'Subscribe monthly', '</fieldset>', terms, 'type="submit"', 'class="pack-ship"'].map(token => panel.indexOf(token));
    assert.ok(positions.every((p, i) => p >= 0 && (!i || p > positions[i-1])));
    assert.doesNotMatch(panel.split('</fieldset>')[0], /data-supply|class="purchase-quantity"/);
  }
  assert.match(page, /name="plan" value="monthly" checked/);
});
