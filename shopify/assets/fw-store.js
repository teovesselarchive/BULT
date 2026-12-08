(() => {
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const menu = $('.menu-btn');
  menu?.addEventListener('click', () => {
    const nav = $('#mobile-nav');
    nav.hidden = !nav.hidden;
    menu.setAttribute('aria-expanded', String(!nav.hidden));
  });
  $$('#mobile-nav a').forEach(link => link.addEventListener('click', () => {
    $('#mobile-nav').hidden = true;
    menu.setAttribute('aria-expanded', 'false');
  }));
  const previews = new Map();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) previews.set(entry.target, entry.isIntersecting && entry.intersectionRatio >= .45);
    updatePreviews();
  }, {threshold:[0,.45,.95]}) : null;
  function updatePreviews() {
    const active = !motion.matches && !document.hidden && !document.querySelector('dialog[open]');
    for (const [video,visible] of previews) {
      if (active && visible) {
        if (!video.hasAttribute('src')) video.src = video.closest('[data-film]').dataset.film;
        video.muted = true;
        video.play().catch(() => {});
      } else video.pause();
    }
  }
  function registerPreviews(root) {
    for (const video of root.querySelectorAll('[data-community-preview]')) {
      previews.set(video,false);
      observer?.observe(video);
    }
    updatePreviews();
  }
  document.addEventListener('visibilitychange',updatePreviews);
  document.addEventListener('toggle',event=>{if (event.target.tagName === 'DIALOG') updatePreviews()},true);
  motion.addEventListener('change',updatePreviews);
  document.addEventListener('shopify:section:load',e=>registerPreviews(e.target));
  document.addEventListener('shopify:section:unload',e=>{
    for (const video of e.target.querySelectorAll('[data-community-preview]')) {observer?.unobserve(video);video.pause();previews.delete(video)}
  });
  const slides = $$('.ann-slide');
  let slideIndex = 0;
  let announcementTimer;
  function advanceAnnouncement() {
    const outgoing = slides[slideIndex];
    slideIndex = (slideIndex + 1) % slides.length;
    const incoming = slides[slideIndex];
    outgoing.classList.remove('current', 'arriving');
    outgoing.classList.add('leaving');
    outgoing.setAttribute('aria-hidden', 'true');
    incoming.classList.remove('leaving');
    incoming.classList.add('current', 'arriving');
    incoming.removeAttribute('aria-hidden');
  }
  function scheduleAnnouncements() {
    clearInterval(announcementTimer);
    for (const slide of slides) slide.classList.remove('leaving', 'arriving');
    if (!motion.matches && !document.hidden && slides.length > 1) {
      announcementTimer = setInterval(advanceAnnouncement, 10000);
    }
  }
  slides[0]?.classList.add('current');
  for (const slide of slides) {
    slide.addEventListener('animationend', () => slide.classList.remove('arriving', 'leaving'));
  }
  motion.addEventListener('change', scheduleAnnouncements);
  document.addEventListener('visibilitychange', scheduleAnnouncements);
  scheduleAnnouncements();
  const railState = new WeakMap();
  function holdRail(event) {
    const rail = event.target.closest('.community-rail');
    if (rail) railState.set(rail,{until:Date.now()+9000, left:false});
  }
  for (const event of ['pointerdown','wheel','touchmove','keydown']) document.addEventListener(event,holdRail,{passive:true});
  window.setInterval(()=>{
    if (motion.matches || document.hidden || $('dialog[open]')) return;
    for (const rail of $$('.community-rail')) {
      const first=rail.firstElementChild;
      const limit=rail.scrollWidth-rail.clientWidth;
      const state=railState.get(rail)||{until:0,left:false};
      if (!first || limit<3 || state.until>Date.now() || rail.contains(document.activeElement)) continue;
      if (window.matchMedia('(hover: hover)').matches && rail.matches(':hover')) continue;
      if (![...rail.querySelectorAll('video')].some(v=>previews.get(v))) continue;
      const pos=rail.scrollLeft;
      if (pos>=limit-2) state.left=true;
      if (pos<=2) state.left=false;
      const step=first.getBoundingClientRect().width+(parseFloat(getComputedStyle(rail).columnGap)||0);
      rail.scrollTo({left:Math.max(0,Math.min(limit,pos+(state.left?-step:step))),behavior:motion.matches?'auto':'smooth'});
      railState.set(rail,state);
    }
  }, 4200);

  function selectTab(tab) {
    const panel = tab.closest('[data-pouch-tabs]');
    for (const button of panel.querySelectorAll('[role=tab]')) {
      const selected=button===tab;
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex=selected?0:-1;
      document.getElementById(button.getAttribute('aria-controls')).hidden=!selected;
    }
  }
  document.addEventListener('click',e=>{
    const tab=e.target.closest('[data-pouch-tabs] [role=tab]');
    if (tab) selectTab(tab);
  });
  document.addEventListener('keydown',e=>{
    const tab=e.target.closest('[data-pouch-tabs] [role=tab]');
    if (!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    const tabs=Array.from(tab.parentElement.querySelectorAll('[role=tab]'));
    const index=e.key==='Home'?0:e.key==='End'?tabs.length-1:1-tabs.indexOf(tab);
    e.preventDefault();selectTab(tabs[index]);tabs[index].focus();
  });

  const sticky=$('[data-sticky]');
  if(sticky) {
    let scheduled=false;
    function currentForm() {
      return $$('[data-preview-form], [data-brw-buy] form').find(form=>form.getClientRects().length);
    }
    function refreshSticky() {
      scheduled=false;
      const form=currentForm();
      const submit=form?.querySelector('[type=submit]');
      const selected=form?.querySelector('input[type=radio]:checked');
      const rect=submit?.getBoundingClientRect();
      const hero=$('.reference-hero');
      const heroVisible=hero?.getClientRects().length && hero.getBoundingClientRect().bottom>100;
      sticky.hidden=!selected || !submit || submit.disabled || !!$('dialog[open]') || !!heroVisible || (rect.top<innerHeight && rect.bottom>0);
      if(sticky.hidden) return;
      const monthly=selected.name==='selling_plan'?!!selected.value:selected.value==='monthly';
      const text=submit.querySelector('[data-selected-price],[data-button-price]')?.textContent.trim();
      const planTerms=selected.closest('label')?.querySelector('.brw-choice small, input + span small')?.textContent;
      sticky.querySelector('[data-sticky-plan]').textContent=monthly?(planTerms||'Monthly delivery · Free shipping'):'One-time purchase';
      sticky.querySelector('[data-sticky-add] span').textContent=text || (selected.dataset.price ? '· '+selected.dataset.price : '');
    }
    function scheduleSticky(){if(!scheduled){scheduled=true;requestAnimationFrame(refreshSticky)}}
    for(const name of ['scroll','resize','hashchange','pageshow']) window.addEventListener(name,scheduleSticky,{passive:true});
    for(const name of ['change','input','toggle','shopify:section:load']) document.addEventListener(name,scheduleSticky,true);
    sticky.addEventListener('click',e=>{
      const form=currentForm();if(!form) return;
      if(e.target.closest('[data-sticky-add]')) {
        const submit=form.querySelector('[type=submit]');
        if(submit && !submit.disabled) form.requestSubmit(submit);
      } else if(e.target.closest('[data-sticky-plan]')) {
        form.scrollIntoView({block:'center',behavior:motion.matches?'instant':'smooth'});
        form.querySelector('input:checked')?.focus({preventScroll:true});
      }
    });
    scheduleSticky();
  }
  registerPreviews(document);
  const player = $('#film-dialog video');
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-film]');
    if (!trigger) return;
    player.setAttribute('aria-label', trigger.dataset.title || 'BULT community video');
    player.poster = trigger.querySelector('video')?.poster || '';
    player.src = trigger.dataset.film;
    $('#film-dialog').showModal();
    updatePreviews();
    player.muted = false;
    player.play().catch(() => {});
  });
  $('#film-dialog')?.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    updatePreviews();
  });
  $$('dialog').forEach(dialog => {
    $('[data-close]', dialog)?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
  });
  $$('[data-gallery]').forEach(button => button.addEventListener('click', () => {
    const picture = $('.gallery-stage img');
    picture.parentElement.dataset.cover = String(button.hasAttribute('data-cover-slide'));
    picture.src = button.dataset.gallery;
    picture.alt = button.dataset.alt;
    $('.gallery-caption').textContent = button.dataset.alt;
    $$('[data-gallery]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
  for (const gallery of $$('.reference-gallery')) {
    const images = $$('[data-gallery]', gallery);
    gallery.querySelector('.gallery-next').addEventListener('click', () => {
      const current = images.findIndex(button => button.getAttribute('aria-pressed') === 'true');
      const next = images[(current + 1) % images.length];
      next.click();
      const rail = gallery.querySelector('.thumbs');
      rail.scrollTo({left:next.offsetLeft - rail.offsetLeft, top:next.offsetTop - rail.offsetTop, behavior:'instant'});
    });
  }

  for (const selector of $$('[data-supply-selector]')) {
    const form = selector.closest('form');
    const input = form.elements.quantity;
    const cards = $$('[data-supply]', selector);
    const formatter = new Intl.NumberFormat(document.documentElement.lang || 'en', {
      style:'currency', currency:selector.dataset.currency
    });

    function refreshSupply() {
      const plan = form.querySelector('input[data-cents]:checked');
      if (!plan || plan.disabled) return;
      const unit = Number(plan.dataset.cents) / 100;
      const min = Number(input.min) || 1;
      const step = Number(input.step) || 1;
      for (const card of cards) {
        const count = Number(card.dataset.supply);
        card.disabled = count < min || (count - min) % step !== 0 || (!!input.max && count > Number(input.max));
        card.setAttribute('aria-pressed', String(Number(input.value) === count));
        card.querySelector('[data-supply-price]').textContent = formatter.format(count * unit);
      }
      form.closest('.product-info').querySelector('.reference-price').textContent = formatter.format(unit);
      selector.hidden = cards.every(card => card.disabled);
    }
    selector.addEventListener('click', event => {
      const card = event.target.closest('[data-supply]');
      if (!card || card.disabled) return;
      input.value = card.dataset.supply;
      input.dispatchEvent(new Event('input', {bubbles:true}));
      input.dispatchEvent(new Event('change', {bubbles:true}));
    });
    form.addEventListener('input', refreshSupply);
    form.addEventListener('change', refreshSupply);
    refreshSupply();
  }

  for (const picker of $$('.formula-picker')) {
    const options = Array.from(picker.querySelectorAll('[data-formula]'));
    const detail = picker.querySelector('.formula-readout');
    function select(option) {
      for (const peer of options) peer.setAttribute('aria-pressed', String(peer === option));
      detail.querySelector('p').textContent = option.dataset.description;
      detail.querySelector('a').href = option.getAttribute('href');
      detail.hidden = false;
    }
    for (const option of options) {
      option.setAttribute('role','button');
      option.addEventListener('click', event => { event.preventDefault(); select(option); });
      option.addEventListener('keydown', event => {
        if (event.key === ' ') { event.preventDefault(); option.click(); }
      });
    }
    select(options[0]);
  }
  for (const counter of $$('.box-count')) {
    const input = counter.querySelector('input');
    function updateButtons() {
      counter.querySelector('[data-box-step="-1"]').disabled = Number(input.value) <= Number(input.min);
      counter.querySelector('[data-box-step="1"]').disabled = !!input.max && Number(input.value) >= Number(input.max);
    }
    counter.addEventListener('click', event => {
      const button = event.target.closest('[data-box-step]');
      if (!button) return;
      if (Number(button.dataset.boxStep) > 0) input.stepUp();
      else input.stepDown();
      input.dispatchEvent(new Event('input', { bubbles:true }));
      input.dispatchEvent(new Event('change', { bubbles:true }));
    });
    input.addEventListener('input', updateButtons);
    updateButtons();
  }
  function openIngredient(hash = window.location.hash) {
    const id = hash.slice(1);
    if (!id.startsWith('facts-')) return;
    const section = document.getElementById(id);
    if (section instanceof HTMLDetailsElement) {section.closest('.pouch-fold').open=true;section.open=true;}
  }
  openIngredient();
  window.addEventListener('hashchange', () => openIngredient());
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#facts-"]');
    if (link) openIngredient(link.hash);
  });
  // Standard ground estimate for the contiguous US. Advance weekdays using calendar dates, independent of DST.
  function deliveryWindow(now = new Date()) {
    const date = new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
    const afterCutoff = now.getHours() >= 12;
    function businessDay(d) {
      const day=d.getUTCDay(), month=d.getUTCMonth()+1, n=d.getUTCDate();
      if (day===0 || day===6) return false;
      // Common US shipping holidays and their observed weekdays.
      const stamp=d.getTime(), year=d.getUTCFullYear();
      for (const [y,m,k] of [[year,1,1],[year+1,1,1],[year,6,19],[year,7,4],[year,11,11],[year,12,25]]) {
        const actual=new Date(Date.UTC(y,m-1,k));
        const observed=actual.getUTCDate()+(actual.getUTCDay()===6?-1:actual.getUTCDay()===0?1:0);
        if (stamp===Date.UTC(y,m-1,observed)) return false;
      }
      return !(day===1 && (([1,2].includes(month) && n>=15 && n<=21) || (month===5 && n>=25) || (month===9 && n<=7) || (month===10 && n>=8 && n<=14)) || month===11 && day===4 && n>=22 && n<=28);
    }
    function advance(d,count) {
      const next=new Date(d);
      while(count>0) {next.setUTCDate(next.getUTCDate()+1);if(businessDay(next)) count--}
      return next;
    }
    const start=afterCutoff || !businessDay(date) ? advance(date,1) : date;
    const ship=advance(start,1);
    return [advance(ship,3),advance(ship,7),ship];
  }
  function showDelivery() {
    const displays=$$('[data-delivery]');
    if (!displays.length) return;
    const [start,end,ship]=deliveryWindow();
    const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',...(start.getUTCFullYear()!==end.getUTCFullYear()?{year:'numeric'}:{})});
    const text=fmt.formatRange ? fmt.formatRange(start,end) : fmt.format(start)+' – '+fmt.format(end);
    for (const el of displays) el.textContent=text;
    const dispatch = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'}).format(ship);
    for (const el of $$('[data-dispatch]')) el.textContent = dispatch;
  }

  document.addEventListener('cart:rendered',showDelivery);
  showDelivery();
  const shopBag = $('#shop-bag');
  if (shopBag) {
    let busy = false;
    const open = () => {showDelivery();if (!shopBag.open) shopBag.showModal();updatePreviews()};
    shopBag.addEventListener('close', updatePreviews);
    function renderCart(markup) {
      if (!markup) throw Error('Missing cart section');
      const next = new DOMParser().parseFromString(markup,'text/html').querySelector('[data-drawer-content]');
      if (!next) throw Error('Missing cart contents');
      shopBag.querySelector('[data-drawer-content]').replaceWith(next);
      const badge = document.querySelector('.bag-btn span');
      if (badge) {badge.textContent=next.dataset.count;badge.hidden=next.dataset.count==='0'}
      document.querySelector('.bag-btn')?.setAttribute('aria-label','View bag, '+next.dataset.count+' items');
    }
    async function changeCart(path, body, refocus) {
      if (busy) return;
      busy = true;
      shopBag.setAttribute('aria-busy','true');
      const error = shopBag.querySelector('[data-cart-error]');
      error.textContent = '';
      try {
        body.set('sections','fw-cart-drawer');
        body.set('sections_url',location.pathname);
        const response = await fetch(path,{method:'POST',body,headers:{Accept:'application/json'}});
        const result = await response.json();
        if (!response.ok) {error.textContent=result.description || 'Please check your selection and try again.';open();return}
        renderCart(result.sections?.['fw-cart-drawer']);
        open();
        if (path === shopBag.dataset.addPath) document.dispatchEvent(new CustomEvent('bult:added',{detail:shopBag}));
        if (body.has('selling_plan') && body.has('line')) {
          const toggle = Array.from(shopBag.querySelectorAll('[data-plan-change]')).find(el => el.dataset.line === body.get('line'));
          if (toggle) toggle.dispatchEvent(new Event('bult:plan-updated',{bubbles:true}));
        }
        if (body.has('discount')) {
          const applied = result.discount_codes?.some(entry => entry.applicable && entry.code.toLowerCase() === body.get('discount').split(',').at(-1).toLowerCase());
          error.textContent = applied ? 'Discount applied to your cart.' : 'This code could not be confirmed for this cart. Check the code and offer terms.';
        }
        if (refocus) (Array.from(shopBag.querySelectorAll('[data-key]')).find(el=>el.dataset.key===refocus)||shopBag.querySelector('[data-cart-close]')).focus();
      } catch {location.assign(shopBag.dataset.cartPath)}
      finally {busy=false;shopBag.removeAttribute('aria-busy')}
    }
    shopBag.addEventListener('submit', async event => {
      const form = event.target;
      if (form.matches('[data-discount-form]')) {
        event.preventDefault();
        const code = form.elements.code.value.trim();
        const previous = Array.from(shopBag.querySelectorAll('[data-applied-code]'), el => el.dataset.appliedCode);
        if (code) changeCart(shopBag.dataset.cartPath + '/update.js', new URLSearchParams({discount: [...new Set([...previous, code])].join(',')}));
        return;
      }
      if (!form.matches('[data-rate-form]')) return;
      event.preventDefault();
      const result = form.parentElement.querySelector('[data-rate-result]');
      const button = form.querySelector('button');
      const address = new URLSearchParams({'shipping_address[zip]': form.elements.zip.value.trim(), 'shipping_address[country]': 'United States', 'shipping_address[province]': form.elements.state.value});
      result.textContent = 'Checking shipping rates…';
      button.disabled = true;
      try {
        const response = await fetch(shopBag.dataset.cartPath + '/shipping_rates.json?' + address);
        if (!response.ok) throw Error();
        const {shipping_rates: rates} = await response.json();
        const currency = shopBag.dataset.currency;
        result.textContent = rates.length ? rates.map(rate => rate.name + ' · ' + new Intl.NumberFormat(undefined, {style:'currency', currency:rate.currency || currency}).format(rate.price)).join(' / ') : 'No shipping options found for this address.';
      } catch { result.textContent = 'Rates are unavailable right now. Checkout will confirm shipping before payment.'; }
      finally { button.disabled = false; }
    });
    document.addEventListener('submit',event=>{
      const form=event.target.closest('[data-brw-buy] form');
      if (!form || !window.fetch) return;
      event.preventDefault();
      changeCart(shopBag.dataset.addPath,new FormData(form));
    });
    document.addEventListener('click',event=>{
      const trigger=event.target.closest('a.bag-btn');
      if (trigger && !event.metaKey && !event.ctrlKey) {event.preventDefault();open()}
      if (event.target.closest('[data-cart-close]')) shopBag.close();
      const plan=event.target.closest('#shop-bag [data-plan-change]');
      if (plan) changeCart(shopBag.dataset.changePath,new URLSearchParams({line:plan.dataset.line,quantity:plan.dataset.quantity,selling_plan:plan.dataset.planChange}),plan.dataset.key);
      const qty=event.target.closest('#shop-bag [data-qty]');
      if (qty) changeCart(shopBag.dataset.changePath,new URLSearchParams({id:qty.dataset.key,quantity:qty.dataset.qty}),qty.dataset.key);
    });
  }
})();

// Preserve native radio, keyboard and selling-plan behavior. A second tap on
// the already-selected monthly option gets the same small acknowledgement.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let lastInput, lastAt = -Infinity;
  const animations = new WeakMap();
  function acknowledge(event) {
    const input = event.target;
    if (!input.matches?.('.plan input[type=radio], .brw-plan input[type=radio]') || !input.checked || input.disabled || reduce.matches) return;
    const mark = input.nextElementSibling;
    if (!mark?.matches('.plan-mark') || !mark.animate) return;
    const now = performance.now();
    if (input === lastInput && now - lastAt < 60) return;
    lastInput = input;
    lastAt = now;
    const option = input.closest('label');
    if (option?.animate) {
      animations.get(option)?.cancel();
      animations.set(option,option.animate([
        {boxShadow:'inset 0 0 0 1px #935632, 0 0 0 0 rgba(155,91,49,.48)'},
        {boxShadow:'inset 0 0 0 1px #935632, 0 0 0 5px rgba(155,91,49,.18)', offset:.5},
        {boxShadow:'inset 0 0 0 1px #935632, 0 0 0 8px rgba(155,91,49,0)'}
      ],{duration:370,easing:'ease-out'}));
    }
    animations.get(mark)?.cancel();
    animations.set(mark, mark.animate([
      {transform:'scale(.84)'}, {transform:'scale(1.13)',offset:.55}, {transform:'scale(1)'}
    ], {duration:250,easing:'cubic-bezier(.2,.78,.25,1)'}));
  }
  document.addEventListener('change', acknowledge);
  document.addEventListener('click', acknowledge);
})();

(() => {
  const players = new Map();
  const synth = window.speechSynthesis;
  function init(root) {
    for (const note of root.querySelectorAll('[data-founder-player]')) {
      if (players.has(note)) continue;
      const button = note.querySelector('[data-voice-toggle]');
      const audio = note.querySelector('audio');
      const status = note.querySelector('.voice-status');
      const script = note.querySelector('[data-demo-script]')?.content.textContent || '';
      const sentences = script.match(/[^.!?]+[.!?]*/g) || [];
      const chars = sentences.reduce((n,s) => n + s.length, 0);
      let line = 0, completed = 0, current = null;
      if (!audio && (!synth || !window.SpeechSynthesisUtterance)) {
        status.textContent = 'Voice playback is unavailable in this browser.';
        continue;
      }
      button.hidden = false;
      if (audio) audio.controls = false;
      function setState(state) {
        note.dataset.state = state;
        const label = state === 'playing' ? 'Pause founder note' : state === 'paused' ? 'Resume founder note' : 'Play founder note';
        button.setAttribute('aria-label', label);
        button.title = label;
      }
      function progress(fraction) {
        note.style.setProperty('--voice-progress', Math.min(100, Math.max(0, fraction * 100)) + '%');
      }
      function reset() {
        current = null;
        line = completed = 0;
        progress(0);
        setState('idle');
      }
      function fail() {
        reset();
        status.textContent = 'Couldn’t play the note. Tap play to try again.';
      }
      function speakLine() {
        if (line === sentences.length) { reset(); return; }
        const speech = new SpeechSynthesisUtterance(sentences[line]);
        current = speech;
        speech.lang = 'en-US';
        speech.rate = .98;
        speech.onboundary = e => { if (speech === current) progress((completed + e.charIndex) / chars); };
        speech.onend = () => {
          if (speech !== current) return;
          completed += sentences[line++].length;
          current = null;
          progress(completed / chars);
          if (note.dataset.state === 'playing') speakLine();
        };
        speech.onerror = () => { if (speech === current) fail(); };
        synth.speak(speech);
      }
      function pause() {
        if (note.dataset.state !== 'playing') return;
        setState('paused');
        if (audio) audio.pause();
        else synth.pause();
      }
      function dispose() {
        const ownsSpeech = Boolean(current);
        reset();
        if (audio) audio.pause();
        else if (ownsSpeech) { synth.cancel(); synth.resume(); }
        players.delete(note);
      }
      if (audio) {
        audio.addEventListener('timeupdate', () => { if (audio.duration) progress(audio.currentTime / audio.duration); });
        audio.addEventListener('ended', reset);
        audio.addEventListener('error', fail);
        audio.addEventListener('pause', () => { if (!audio.ended && note.dataset.state === 'playing') setState('paused'); });
      }
      players.set(note, {pause,dispose});
      button.addEventListener('click', () => {
        if (note.dataset.state === 'playing') { pause(); return; }
        for (const [other, player] of players) if (other !== note) player.pause();
        status.textContent = '';
        setState('playing');
        if (audio) audio.play().catch(fail);
        else {
          if (synth.paused) synth.resume();
          if (!current) speakLine();
        }
      });
    }
  }
  function pauseAll() { for (const player of players.values()) player.pause(); }
  init(document);
  document.addEventListener('submit', pauseAll);
  document.addEventListener('click', e => { if (e.target.closest('[data-film], [data-bag], .bag-btn')) pauseAll(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAll(); });
  document.addEventListener('shopify:section:load', e => init(e.target));
  document.addEventListener('shopify:section:unload', e => {
    for (const [note, player] of players) if (e.target.contains(note)) player.dispose();
  });
  window.addEventListener('pagehide', pauseAll);
})();

// Animate the actual control, including controls inserted by a cart refresh.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const selector = 'button:not(:disabled),a.action,.nav-shop,.nav-buy,summary,.guide-next';
  const active = new WeakMap();
  function press(event) {
    if (motion.matches) return;
    const control = event.target.closest(selector);
    if (!control || !control.animate) return;
    active.get(control)?.cancel();
    active.set(control,control.animate([
      {scale:'.95',filter:'brightness(.88)'},
      {scale:'1.018',filter:'brightness(1.07)',offset:.65},
      {scale:'1',filter:'brightness(1)'}
    ],{duration:280,easing:'cubic-bezier(.2,.75,.3,1)'}));
  }
  document.addEventListener('pointerdown', press, true);
  document.addEventListener('click',event => { if (event.detail === 0) press(event); },true);
  document.addEventListener('bult:added', event => {
    const title = event.detail.querySelector('.dialog-top h2');
    if (!title) return;
    title.querySelector('.added-receipt')?.remove();
    const receipt = document.createElement('span');
    receipt.className = 'added-receipt';
    receipt.setAttribute('role','status');
    receipt.textContent = '✓ Added';
    title.append(receipt);
    if (!motion.matches && receipt.animate) receipt.animate([
      {opacity:0,transform:'translateY(6px) scale(.8)'},
      {opacity:1,transform:'translateY(0) scale(1.07)',offset:.65},
      {opacity:1,transform:'scale(1)'}
    ],{duration:360});
    setTimeout(() => receipt.remove(),2300);
  });
})();
document.addEventListener('bult:plan-updated',event => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const track = event.target.querySelector('i');
  if (!track) return;
  track.classList.add(event.target.getAttribute('aria-checked') === 'true' ? 'switched-on' : 'switched-off');
});
