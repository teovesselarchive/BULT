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

test('Three illustrated formulas precede a collapsed ingredient list', () => {
  for (const source of [page, ingredients]) {
    assert.equal((source.match(/class="formula-tile"/g) || []).length, 3);
    assert.match(source, /<details class="packet-full"><summary>(?:<span>)?Full ingredient list/);
    const list=source.split('Full ingredient list')[1].split('</details>')[0];
    for (const name of ['core','vitality','omega']) assert.ok(list.includes('id="facts-'+name+'"'));
    assert.match(list,/Other ingredients/);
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
    const form = {elements:{selling_plan:{value:plan === 'monthly' ? '2306146460' : ''}},querySelector:lookup,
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

test('Both product buy boxes lead with the monthly subscription and show an estimated delivery time', () => {
  const liquid = read('shopify/snippets/fw-buy.liquid');
  const liquidOptions = liquid.split('<fieldset class="protocol-offer">')[1].split('</fieldset>')[0];
  assert.match(liquidOptions, /value="\{\{ monthly\.selling_plan\.id \}\}"[\s\S]*checked[\s\S]*Subscribe monthly[\s\S]*Buy once[\s\S]*protocol-purchase-actions/);
  assert.match(liquidOptions, /monthly\.price \| money/);
  assert.match(liquidOptions, /recurring_price \| money/);
  assert.match(liquidOptions, /chosen_variant\.price \| money/);
  assert.match(liquid, /Delivery estimate at checkout/);
  assert.match(liquid, /name="selling_plan" value=""/);
  assert.match(liquid, /formData\.delete\('selling_plan'\)/);
  assert.match(liquid, /2306146460/);
  assert.match(liquidOptions, /data-sticky-terms/);

  const options = page.split('<fieldset class="protocol-offer">')[1].split('</fieldset>')[0];
  assert.match(options, /checked[\s\S]*Subscribe monthly[\s\S]*Buy once[\s\S]*protocol-purchase-actions/);
  assert.match(options, /\$69[\s\S]*\$112[\s\S]*\$89/);
  assert.match(options, /data-sticky-terms/);
  assert.match(page, /Delivery estimate at checkout/);
  assert.match(page, /Prefer to buy once\?/);
  assert.match(page, /Shipping calculated at checkout/);
  assert.match(page, /Save \$43 on your first box<\/strong>/);
  for (const source of [page, liquid]) {
    assert.doesNotMatch(source, /Change quantity|class="arrival-ticket"|class="pack-ship"/);
  }
  assert.doesNotMatch(drawer + read('preview/cart.js'), /Inside the box|Estimated delivery|Continue to BULT.com/);
});

test('The product media uses a real recording, named creator videos, and the store’s FrontrowMD product', () => {
  assert.match(page, /fw-alex-note.m4a/);
  assert.doesNotMatch(page, /class="founder-avatar"/);
  assert.equal(new Set([...page.matchAll(/data-stream="(https:[^"]+\/iframe)"/g)].map(match => match[1])).size, 11);
  assert.ok(page.includes('presentation_type=quant&amp;product_id=6833'));
  assert.doesNotMatch(page, /More clinician evaluations|Read the full reviews|clinical-library/);
  for (const tpl of ['product','product.protocol','product.fieldwork']) {
    const section = JSON.parse(read('shopify/templates/'+tpl+'.json')).sections.protocol;
    const clips = section.block_order.filter(id => section.blocks[id].type === 'creator');
    assert.equal(clips.length, 11);
    for (const id of clips) {
      const clip = section.blocks[id].settings;
      assert.ok(clip.credit && readFileSync(join(__dirname,'../shopify/assets/fw-'+clip.clip+'.mp4')).length > 0);
    }
  }
});

test('Trust badges are static and advisor quotes require confirmed permission', () => {
  for (const source of [page, read('shopify/snippets/fw-buy.liquid')]) {
    const badges = source.split(/class="purchase-badges"[^>]*>/)[1].split(/<\/(?:div|ul)>/)[0];
    assert.doesNotMatch(badges, /details|button|summary/);
    for (const label of ['30-day money-back guarantee','Third-party tested','Made in the USA']) assert.ok(badges.includes(label));
  }
  for (const source of [page, read('shopify/sections/fw-advisors.liquid')]) {
    assert.match(source, /Who reviewed the formula\??/);
    assert.doesNotMatch(source, /VA Medical Center|At baseline/);
  }
});

test('The product journey presents all thirteen sections in order', () => {
  const sections = ['start-here', 'compare', 'ingredients', 'routine', 'expectations', 'reviews',
    'advisors', 'alternatives', 'fit', 'founder', 'guarantee', 'questions', 'ready'];
  const ids = [...page.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]).filter(id => sections.includes(id));
  assert.deepEqual(ids, sections);
  const order = ['protocol', 'recognition', 'simplicity', 'ingredients', 'routine', 'timeline',
    'reviews', 'advisors', 'alternatives', 'fit', 'founder', 'guarantee', 'details', 'closing'];
  for (const tpl of ['product', 'product.protocol', 'product.fieldwork']) {
    assert.deepEqual(JSON.parse(read('shopify/templates/'+tpl+'.json')).order, order);
  }
  assert.doesNotMatch(page, /Ethan R\.|Chris T\.|5\.0\/5 from/);
  assert.match(page, /5\.0 out of 5 from 5 verified buyers/);
  assert.match(page, /Chris F\./);
  assert.match(page, /What men are saying/);
  assert.doesNotMatch(page, /jhone|THE PROTOCOL by BULT/);
  assert.doesNotMatch(page.split('fw-mike-d.mp4')[1].split('</article>')[0], /poster=/);
  assert.match(page, /data-journey-add/);
});

test('The English product page has working section links and a native purchase fallback', () => {
  assert.match(page, /<html lang="en">/);
  assert.match(page, /fw-store\.css\?[^"]+"[^]*product-page\.css/);
  assert.match(page, /fw-wordmark\.webp/);
  assert.doesNotMatch(page, /class="product-wordmark"|preview-ribbon|bult\.com\/cdn|fw-bult-logo\.png|fw-protocol-open\.webp|fw-protocol-gym-2\.webp|fw-protocol-closing\.webp|fw-advisor-brant\.jpg|fw-advisor-white\.jpg/);
  for (const link of page.matchAll(/href="#([^"]+)"/g)) assert.ok(page.includes('id="'+link[1]+'"'), link[1]);
  const form = page.split('<form data-preview-form')[1].split('</form>')[0];
  assert.match(form, /method="post" action="https:\/\/bult\.com\/cart\/add"/);
  assert.match(form, /name="id" value="45449265348764"/);
  assert.match(form, /name="selling_plan" value="">/);
  assert.match(form, /name="selling_plan" value="2306146460" checked/);
  assert.match(form, /name="return_to" value="\/cart"/);
});
