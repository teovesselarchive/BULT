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
      assert.match(footer,/refund-card[\s\S]+data-preview-checkout>Checkout/);
      assert.match(markup,/\$0 · Free/);
    } else assert.match(markup,/Your cart is empty/);
  }
  assert.match(drawer,/bag-pay[\s\S]+render 'fw-refund'[\s\S]+name="checkout"/);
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

test('The product preview adds one box at the selected plan price', () => {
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
    const form = {elements:{plan:{value:plan}},querySelector:lookup,
      addEventListener(event,handler){handlers.set(event,handler)}};
    const document = {body:{dataset:{assetPath:'/assets/'}},querySelector:lookup,
      querySelectorAll:selector=>selector==='[data-preview-form]'?[form]:[],dispatchEvent(){}};
    vm.runInNewContext(read('preview/cart.js'),{document,URL,location:{href:'https://example.test/'},
      localStorage:{getItem:()=>null,setItem:(k,v)=>{saved=JSON.parse(v)}},Event:class {},CustomEvent:class {}});
    assert.equal(lookup('[data-selected-price]').textContent,'· $'+price);
    handlers.get('submit')({preventDefault(){}});
    assert.equal(saved[plan],1);
  }
});

test('Both product buy boxes lead with the monthly plan and omit a quantity picker and delivery estimates', () => {
  for (const source of [page, read('shopify/snippets/fw-buy.liquid')]) {
    const options = source.split('<fieldset class="order-options">')[1].split('</fieldset>')[0];
    assert.match(options, /checked[\s\S]*Subscribe Monthly[\s\S]*Buy Once/);
    assert.doesNotMatch(source, /Change quantity|class="arrival-ticket"|class="pack-ship"/);
  }
  assert.doesNotMatch(drawer + read('preview/cart.js'), /Inside the box|Estimated delivery|Continue to BULT.com/);
});

test('The product media uses a real recording, named creator videos, and the store’s FrontrowMD product', () => {
  assert.match(page, /fw-alex-note.m4a/);
  assert.match(page, /fw-alex.jpg/);
  assert.equal((page.match(/data-community-preview/g) || []).length, 11);
  for (const type of ['quant','qual','sticker','gpt']) assert.ok(page.includes('presentation_type='+type+'&amp;product_id=6833'));
  for (const tpl of ['product','product.protocol','product.fieldwork']) {
    const section = JSON.parse(read('shopify/templates/'+tpl+'.json')).sections.protocol;
    for (const id of section.block_order) {
      const clip = section.blocks[id].settings;
      assert.ok(clip.credit && readFileSync(join(__dirname,'../shopify/assets/fw-'+clip.clip+'.mp4')).length > 0);
    }
  }
});
