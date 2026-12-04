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
  const player = $('#film-dialog video');
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-film]');
    if (!trigger) return;
    $('#film-title').textContent = trigger.dataset.title;
    player.src = trigger.dataset.film;
    $('#film-dialog').showModal();
    player.play().catch(() => {});
  });
  $('#film-dialog')?.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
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
})();