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
  let paused = motion.matches;
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) previews.set(entry.target, entry.isIntersecting && entry.intersectionRatio >= .45);
    updatePreviews();
  }, {threshold:[0,.45,.95]}) : null;
  function updatePreviews() {
    const active = !paused && !document.hidden && !document.querySelector('dialog[open]');
    for (const [video,visible] of previews) {
      if (active && visible) {
        if (!video.hasAttribute('src')) video.src = video.closest('[data-film]').dataset.film;
        video.muted = true;
        video.play().catch(() => {});
      } else video.pause();
    }
    for (const toggle of $$('[data-preview-toggle]')) {
      toggle.textContent = paused ? 'Play' : 'Pause';
      toggle.setAttribute('aria-label', (paused ? 'Play' : 'Pause')+' video previews');
      toggle.setAttribute('aria-pressed', String(paused));
    }
  }
  function registerPreviews(root) {
    for (const video of root.querySelectorAll('[data-community-preview]')) {
      previews.set(video,false);
      observer?.observe(video);
    }
    updatePreviews();
  }
  document.addEventListener('click',event=>{
    if (event.target.closest('[data-preview-toggle]')) {paused = !paused;updatePreviews()}
  });
  document.addEventListener('visibilitychange',updatePreviews);
  document.addEventListener('toggle',event=>{if (event.target.tagName === 'DIALOG') updatePreviews()},true);
  motion.addEventListener('change',event=>{paused=event.matches;updatePreviews()});
  document.addEventListener('shopify:section:load',e=>registerPreviews(e.target));
  document.addEventListener('shopify:section:unload',e=>{
    for (const video of e.target.querySelectorAll('[data-community-preview]')) {observer?.unobserve(video);video.pause();previews.delete(video)}
  });
  registerPreviews(document);
  const player = $('#film-dialog video');
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-film]');
    if (!trigger) return;
    $('#film-title').textContent = trigger.dataset.title;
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
    picture.src = button.dataset.gallery;
    picture.alt = button.dataset.alt;
    $('.gallery-caption').textContent = button.dataset.alt;
    $$('[data-gallery]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
  function openIngredient() {
    const id = window.location.hash.slice(1);
    if (!id.startsWith('facts-')) return;
    const section = document.getElementById(id);
    if (section instanceof HTMLDetailsElement) section.open = true;
  }
  openIngredient();
  window.addEventListener('hashchange', openIngredient);
  const shopBag = $('#shop-bag');
  if (shopBag) {
    let busy = false;
    const open = () => {if (!shopBag.open) shopBag.showModal();updatePreviews()};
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
        if (refocus) (Array.from(shopBag.querySelectorAll('[data-key]')).find(el=>el.dataset.key===refocus)||shopBag.querySelector('[data-cart-close]')).focus();
      } catch {location.assign(shopBag.dataset.cartPath)}
      finally {busy=false;shopBag.removeAttribute('aria-busy')}
    }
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
      const qty=event.target.closest('#shop-bag [data-qty]');
      if (qty) changeCart(shopBag.dataset.changePath,new URLSearchParams({id:qty.dataset.key,quantity:qty.dataset.qty}),qty.dataset.key);
    });
  }
})();