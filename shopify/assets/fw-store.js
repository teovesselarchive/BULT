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
  // Banners share one pause control. Each community rail respects its own focus and swipe state.
  const bannerToggle = $('[data-banner-toggle]');
  const announcementSlides = $$('.ann-messages span');
  let bannersPaused = motion.matches;
  let bannerIndex = 0;
  function updateBanners() {
    document.documentElement.classList.toggle('banners-paused', bannersPaused);
    if (!bannerToggle) return;
    bannerToggle.textContent = bannersPaused ? '▷' : 'Ⅱ';
    bannerToggle.setAttribute('aria-pressed', String(bannersPaused));
    bannerToggle.setAttribute('aria-label', bannersPaused ? 'Play rotating banners' : 'Pause rotating banners');
  }
  bannerToggle?.addEventListener('click', () => {bannersPaused = !bannersPaused;updateBanners()});
  motion.addEventListener('change', e=>{bannersPaused=e.matches;updateBanners()});
  updateBanners();
  window.setInterval(()=>{
    if (bannersPaused || document.hidden || announcementSlides.length < 2 || $('.announcement')?.matches(':hover, :focus-within')) return;
    announcementSlides[bannerIndex].hidden = true;
    bannerIndex = (bannerIndex + 1) % announcementSlides.length;
    announcementSlides[bannerIndex].hidden = false;
  }, 4500);

  const railState = new WeakMap();
  function holdRail(event) {
    const rail = event.target.closest('.community-rail');
    if (rail) railState.set(rail,{until:Date.now()+9000, left:false});
  }
  for (const event of ['pointerdown','wheel','touchmove','keydown']) document.addEventListener(event,holdRail,{passive:true});
  window.setInterval(()=>{
    if (paused || document.hidden || $('dialog[open]')) return;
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

  document.addEventListener('click',event=>{
    const btn=event.target.closest('[data-compare]');
    if (!btn) return;
    const section=btn.closest('[data-comparison]');
    const mode=btn.dataset.compare;
    for (const item of $$('[data-compare]',section)) item.setAttribute('aria-pressed',String(item===btn));
    for (const cell of $$('[data-other]',section)) cell.hidden=cell.dataset.other!==mode;
    $('[data-other-title]',section).textContent=btn.textContent;
  });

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
    return [advance(ship,3),advance(ship,7)];
  }
  function showDelivery() {
    const displays=$$('[data-delivery]');
    if (!displays.length) return;
    const [start,end]=deliveryWindow();
    const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',...(start.getUTCFullYear()!==end.getUTCFullYear()?{year:'numeric'}:{})});
    const text=fmt.formatRange ? fmt.formatRange(start,end) : fmt.format(start)+' – '+fmt.format(end);
    for (const el of displays) el.textContent=text;
  }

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