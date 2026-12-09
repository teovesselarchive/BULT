(() => {
  const $=(selector,parent=document)=>parent.querySelector(selector);
  const $$=s=>Array.from(document.querySelectorAll(s));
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
  const refundCard = '<details class="refund-card"><summary><span class="order-icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 8 3v6c0 5-4.4 8.7-8 11-3.6-2.3-8-6-8-11V5z"/><path d="m8.5 11.5 2.4 2.4 4.8-5"/></svg></span><span><strong>30-Day Money-Back Guarantee</strong><small>On your first order</small></span><span class="refund-plus" aria-hidden="true">+</span></summary><p>Try your first box for 30 days. If it isn’t for you, email <a href="mailto:support@bult.com">support@bult.com</a> for a full refund.</p></details>';
  function renderBag() {
    const count=cart.monthly+cart.once, total=69*cart.monthly+112*cart.once;
    const badge=$('[data-count]');badge.textContent=count;badge.hidden=!count;
    $('[data-cart-count]').textContent=count+' '+(count===1?'item':'items');
    previewBag.setAttribute('aria-label','Open cart, '+count+' items');
    const lines=Object.entries(choices).filter(([key])=>cart[key]).map(([key,plan])=>{
      const monthly=key==='monthly';
      return `<div class="bag-line">
        <img src="${new URL(document.body.dataset.assetPath,location.href).href}fw-dispenser.webp" alt="">
        <div><b>Men’s Daily Protocol</b><small>${cart[key]} × 30 daily packs</small><small>${plan.title}</small></div>
        <div class="line-end"><b>$${plan.price*cart[key]}</b><button data-adjust="-${cart[key]}" data-key="${key}" aria-label="Remove ${plan.title}">Remove</button></div>
        <button class="cart-plan" role="switch" aria-checked="${monthly}" aria-label="Monthly subscription for this item" data-switch-plan="${key}"><i></i><span><b>${monthly?'Subscribed monthly':'Switch to monthly'}</b><small>${monthly?'Free shipping every month':'$69 first box, then $89/month'}</small></span></button>
      </div>`;
    }).join('');
    const checkoutItems = Object.keys(choices).filter(key => cart[key]).map((key, i) => `
      <input type="hidden" name="items[${i}][id]" value="45449265348764">
      <input type="hidden" name="items[${i}][quantity]" value="${cart[key]}">
      ${key==='monthly'? `<input type="hidden" name="items[${i}][selling_plan]" value="2306146460">` : ''}`).join('');
    $('[data-bag-body]').innerHTML=count?`
      <div class="bag-scroll">${lines}</div>
      <div class="bag-pay"><div class="cart-summary">
        ${cart.monthly?`<p><span>Monthly plan savings today</span><b>−$${43*cart.monthly}</b></p>`:''}
        <p><span>Shipping</span><b>${cart.monthly?'$0 · Free':'Calculated at checkout'}</b></p>
        <p class="bag-total"><b>Subtotal today</b><b>$${total}</b></p>
        ${cart.monthly?`<small>Renews at $${89*cart.monthly}/month for ${cart.monthly} ${cart.monthly===1?'box':'boxes'}.</small>`:''}
      </div>${refundCard}
      <form action="https://bult.com/cart/add" method="post">${checkoutItems}<input type="hidden" name="return_to" value="/checkout"><button class="action" type="submit" data-preview-checkout>Checkout</button></form></div>`
      :'<p class="empty-copy">Your cart is empty.</p><a class="action" href="PREVIEW_PRODUCT">Explore Daily Protocol</a>'+refundCard;
    const emptyLink=document.querySelector('[href="PREVIEW_PRODUCT"]');
    if(emptyLink) emptyLink.href=document.body.dataset.productPath;
  }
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
      const updated = $('[data-switch-plan="'+to+'"]');
      updated?.focus();
      updated?.dispatchEvent(new Event('bult:plan-updated',{bubbles:true}));
      return;
    }
    const b = event.target.closest('[data-adjust]');
    if (b && Object.hasOwn(choices,b.dataset.key)) {
      change(b.dataset.key,Number(b.dataset.adjust));
      const target = $('[data-key="'+b.dataset.key+'"][data-adjust="'+b.dataset.adjust+'"]') || $('#bag-dialog [data-close]');
      target.focus();
    }
  });
  previewBag.addEventListener('click', () => {$('#bag-dialog').showModal()});
  for (const form of $$('[data-preview-form]')) {
    const quantity = () => Number(form.elements.quantity?.value) || 1;
    function selectedPlan() {
      const sellingPlan = form.elements.selling_plan;
      if (sellingPlan) return sellingPlan.value ? 'monthly' : 'once';
      return form.elements.plan.value;
    }
    function showPrice() {
      const plan = selectedPlan();
      $('[data-selected-price]',form).textContent = '· $'+choices[plan].price * quantity();
      $('[data-plan-note]',form).textContent = plan === 'monthly' ? 'Monthly subscription · Skip, pause or cancel' : 'One-time purchase · No subscription';
    }
    showPrice();
    form.addEventListener('input', showPrice);
    form.addEventListener('change', showPrice);
    form.addEventListener('submit', e => {e.preventDefault();change(selectedPlan(), quantity());const drawer=$('#bag-dialog');drawer.showModal();document.dispatchEvent(new CustomEvent('bult:added',{detail:drawer}));});
  }
  renderBag();
})();
