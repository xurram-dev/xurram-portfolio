(() => {
  'use strict';
  let language = 'uz';
  const tr = text => translations[text]?.[{'en':0, 'ru':1}[language]] ?? text;
  const menu =  document.querySelector('.menu');
  const panel = document.getElementById('mobile');
  const header = document.querySelector('header');
  const links = document.querySelectorAll('nav li a, #mobile a');
  const sections = [...document.querySelectorAll('main section[id]')];
  const narrow = matchMedia('(max-width: 1080px)');
  const styles = document.createElement('style');
  styles.textContent = `
    nav a[aria-current="location"] { color:var(--emerald); border-color:var(--emerald); }
    #mobile a[aria-current="location"] { background:#e5f6ee; font-weight:600; border-radius:8px; }
    #top { position:fixed; z-index:2; right:1rem; bottom:calc(1rem + env(safe-area-inset-bottom)); width:46px; height:46px; background:var(--emerald); color:white; border:1px solid white; border-radius:50%; box-shadow:0 4px 14px #0b213b33; cursor:pointer; font-size:1.5rem; }
    #top:hover { background:var(--navy); }
    #top:focus-visible { outline:3px solid var(--gold); outline-offset:2px; }
  `;
  document.head.append(styles);

  // HTML popover menyuni ochadi, Escape va tashqariga bosish uni yopadi.
  if (panel.hidePopover) {
    menu.setAttribute('aria-controls', panel.id);
    menu.setAttribute('aria-expanded', 'false');
    panel.addEventListener('toggle', () => {
      const open = panel.matches(':popover-open');
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = tr(open ? 'Yopish ×' : 'Menyu ☰');
    });
    panel.addEventListener('click', event => {
      if (event.target.closest('a')) panel.hidePopover();
    });
    narrow.addEventListener('change', () => {
      if (!narrow.matches && panel.matches(':popover-open')) panel.hidePopover();
    });
  }

  const up = document.createElement('button');
  up.id = 'top';
  up.type = 'button';
  up.textContent = '↑';
  up.setAttribute('aria-label', 'Yuqoriga qaytish');
  up.addEventListener('click', () => {
    document.querySelector('.mark').focus({preventScroll:true});
    window.scrollTo({top:0, behavior:'auto'});
    if (location.hash) history.replaceState(null, '', location.href.split('#')[0]);
  });
  document.body.append(up);

  let active;
  function update() {
    const line = header.offsetHeight + 26;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section;
    }
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1];
    }
    up.hidden = scrollY < 260;
    if (current === active) return;
    active = current;
    for (const link of links) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', update);
  update();

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('seen');
        reveal.unobserve(entry.target);
      }
    });
    sections.forEach(section => reveal.observe(section));
  }

  const filters = document.querySelector('.filters');
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const selected = event.target.closest('[data-filter]');
    if (!selected) return;
    const kind = selected.dataset.filter;
    for (const button of filters.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    for (const card of document.querySelectorAll('#ilmiy-ishlar [data-kind]')) {
      card.hidden = kind !== 'all' && card.dataset.kind !== kind;
    }
    update();
  });

  const form = document.querySelector('#boglanish form');
  const result = document.getElementById('result');
  const fields = [...form.querySelectorAll('input, textarea')];
  function validate(field) {
    const text = field.value.trim();
    let error = '';
    if (field.id === 'name' && !/^\p{L}[\p{L}\p{M} '‘’ʻʼ.\u2010\u2011-]*$/u.test(text)) {
      error = 'Ismni harf bilan boshlang. Raqam yoki ortiqcha belgi kiritmang.';
    }
    if (field.id === 'email' && (!field.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s.]+$/.test(text))) {
      error = 'Elektron pochtani tekshiring. Masalan: ism@example.com';
    }
    if (field.id === 'message' && !text) error = 'Xabaringizni yozing.';
    document.getElementById(field.id + '-error').textContent = tr(error);
    field.setAttribute('aria-invalid', String(Boolean(error)));
    return !error;
  }
  form.addEventListener('input', event => {
    result.textContent = '';
    if (event.target.getAttribute('aria-invalid') === 'true') validate(event.target);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const invalid = fields.filter(field => !validate(field));
    result.textContent = tr(invalid.length ? 'Belgilangan maydonlarni tekshiring.' : 'Ma’lumotlar tekshirildi. Sinov rejimi: xabar yuborilmadi.');
    invalid[0]?.focus();
  });
  form.querySelector('button').disabled = false;

  // Keep the original text nodes so switching languages never resets form inputs or filters.
  const localize = [];
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const original = node.data;
    const key = original.trim();
    if (Object.hasOwn(translations, key) && node.parentElement !== menu) {
      localize.push(() => { node.data = original.replace(key, tr(key)); });
    }
  }
  for (const element of document.querySelectorAll('[aria-label], img[alt], meta[name="description"]')) {
    const attr = element.hasAttribute('aria-label') ? 'aria-label' : element.tagName === 'IMG' ? 'alt' : 'content';
    const key = element.getAttribute(attr);
    localize.push(() => element.setAttribute(attr, tr(key)));
  }
  const languages = document.querySelectorAll('[data-lang]');
  function choose(code) {
    language = ['uz','en','ru'].includes(code) ? code : 'uz';
    document.documentElement.lang = language;
    localize.forEach(render => render());
    menu.textContent = tr(menu.getAttribute('aria-expanded') === 'true' ? 'Yopish ×' : 'Menyu ☰');
    languages.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.lang === language)));
    fields.forEach(field => { if (field.getAttribute('aria-invalid') === 'true') validate(field); });
    result.textContent = '';
    update();
  }
  let saved;
  try { saved = localStorage.getItem('portfolio.language'); } catch { /* Local storage may be disabled. */ }
  choose(saved);
  languages.forEach(button => button.addEventListener('click', () => {
    choose(button.dataset.lang);
    try { localStorage.setItem('portfolio.language', language); } catch { /* Use this tab only. */ }
  }));
})();