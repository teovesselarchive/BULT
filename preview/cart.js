(() => {
  const $=(selector,parent=document)=>parent.querySelector(selector);
  const $$=s=>Array.from(document.querySelectorAll(s));
  const showDelivery=()=>document.dispatchEvent(new Event("cart:rendered"));
  const previewBag = $('[data-bag]');
  if (!previewBag) return;
  const choices = {
    monthly: {title:'Monthly subscription', price:69, note:'Then $89 every 30 days'},
    once: {title:'One-time purchase', price:112, note:'Single delivery'}
  };
  const cartKey = 'bult-fieldwork-bag-v1';
  let cart = {monthly:0, once:0};
  try {
    const stored = JSON.parse(localStorage.getItem(cartKey));
    for (const key of Object.keys(choices)) {
      if (Number.isSafeInteger(stored?.[key]) && stored[key] >= 0) cart[key] = Math.min(99, stored[key]);
    }
  } catch {}
  function renderBag() {
    const count=cart.monthly+cart.once, total=69*cart.monthly+112*cart.once;
    const badge=$('[data-count]');badge.textContent=count;badge.hidden=!count;
    $('[data-cart-count]').textContent=count+' '+(count===1?'item':'items');
    previewBag.setAttribute('aria-label','Open cart, '+count+' items');
    const lines=Object.entries(choices).filter(([key])=>cart[key]).map(([key,plan])=>{
      const monthly=key==='monthly';
      return `<div class="bag-line"><img src="${new URL(document.body.dataset.assetPath,location.href).href}fw-dispenser.webp" alt=""><div><b>Men’s Daily Protocol</b><small>30 daily pouches per box</small><details class="cart-contents"><summary>Inside the box</summary><p>Each pouch holds 2 Core capsules, 3 Vitality capsules and 2 Omega softgels.</p></details><div class="quantity"><button data-adjust="-1" data-key="${key}" aria-label="Remove one box">−</button><span>${cart[key]}</span><button data-adjust="1" data-key="${key}" aria-label="Add one box">+</button></div></div><div class="line-end"><button data-adjust="-${cart[key]}" data-key="${key}" aria-label="Remove this item">Remove</button><b>$${plan.price*cart[key]}</b></div><button class="cart-plan" role="switch" aria-checked="${monthly}" aria-label="Monthly subscription for this item" data-switch-plan="${key}"><i></i><span><b>${monthly?'Subscribed':'Subscribe monthly'}</b><small>${monthly?'Monthly delivery · Free shipping':'$69 first box · Then $89 monthly · Free shipping'}</small></span></button></div>`;
    }).join('');
    const free=cart.monthly>0;
    $('[data-bag-body]').innerHTML=count?`<blockquote class="cart-proof">“One pouch in the morning and I’m done.” <cite>— Ethan R., BULT customer</cite></blockquote><p class="cart-banner">${free?'✓ &nbsp; Free subscriber shipping':'Subscribers get free shipping on every order'}</p>${lines}<div class="cart-summary"><p><span>One-time value</span><b>$${112*count}</b></p>${free?`<p><span>Less than buying these boxes once</span><b>−$${43*cart.monthly}</b></p><small>Renews at $${89*cart.monthly} every 30 days for ${cart.monthly} ${cart.monthly===1?'box':'boxes'}.</small>`:''}<p><span>Shipping</span><b>${free?'$0 · Free':'Based on destination'}</b></p><p class="bag-total"><b>Subtotal today</b><b>$${total}</b></p><details class="cart-extra"><summary>Have a discount code?</summary><label>Discount code <input data-preview-code maxlength="100" type="text"></label><small>BULT.com will confirm whether the code applies.</small></details><small>Preview cart. Select your plan on BULT.com to check out.</small><a class="action" data-preview-checkout href="https://bult.com/products/protocol">Continue to BULT.com →</a><div class="delivery-window"><div><small>Estimated delivery</small><b data-delivery></b></div><span>Standard ground · Contiguous U.S.</span></div><small class="cart-guarantee">30-day first-order guarantee · <a href="mailto:support@bult.com">Contact BULT</a></small></div>`:'<p class="empty-copy">Your cart is empty.</p><a class="action" href="PREVIEW_PRODUCT">Explore Daily Protocol</a>';
    const emptyLink=document.querySelector('[href="PREVIEW_PRODUCT"]');
    if(emptyLink) emptyLink.href=document.body.dataset.productPath;
    showDelivery();
  }
  $('[data-bag-body]').addEventListener('input', event => {
    if (!event.target.matches('[data-preview-code]')) return;
    const code = event.target.value.trim();
    const link = $('[data-preview-checkout]');
    link.href = code ? 'https://bult.com/discount/' + encodeURIComponent(code) + '?redirect=%2Fproducts%2Fprotocol' : 'https://bult.com/products/protocol';
  });
  function change(key, amount) {
    cart[key] = Math.max(0, Math.min(99, cart[key]+amount));
    try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch {}
    renderBag();
  }
  $('[data-bag-body]').addEventListener('click', event => {
    const switcher=event.target.closest('[data-switch-plan]');
    if (switcher) {
      const from=switcher.dataset.switchPlan,to=from==='monthly'?'once':'monthly';
      if (cart[to]+cart[from]>99) return;
      const qty=cart[from];cart[from]=0;change(to,qty);
      $('[data-switch-plan="'+to+'"]')?.focus();return;
    }
    const b = event.target.closest('[data-adjust]');
    if (b && Object.hasOwn(choices,b.dataset.key)) {
      change(b.dataset.key,Number(b.dataset.adjust));
      const target = $('[data-key="'+b.dataset.key+'"][data-adjust="'+b.dataset.adjust+'"]') || $('#bag-dialog [data-close]');
      target.focus();
    }
  });
  previewBag.addEventListener('click', () => {showDelivery();$('#bag-dialog').showModal()});
  for (const form of $$('[data-preview-form]')) {
    function showPrice() {
    const plan = form.elements.plan.value;
    $('[data-selected-price]',form).textContent = '· $'+choices[plan].price;
    $('[data-plan-note]',form).textContent = plan === 'monthly' ? 'Skip, pause, or cancel your subscription anytime.' : 'One delivery. Shipping calculated at checkout.';
  }
    showPrice();
    form.addEventListener('change', showPrice);
    form.addEventListener('submit', e => {e.preventDefault();change(form.elements.plan.value, 1);$('#bag-dialog').showModal();});
  }
  renderBag();
})();
