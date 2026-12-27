/* Dawara: header, footer, routing and global actions. */
(function () {
  'use strict';
  const D = window.Dawara;
  const S = D.store;
  const { icon, mark, toast } = D.ui;
  const P = D.pages;
  const main = document.getElementById('main');
  const header = document.getElementById('header');

  /* ---------- Frame ---------- */
  const NAV = [['shop', 'Shop'], ['sell', 'Sell'], ['how-it-works', 'How it works'], ['verified', 'Dawara Verified'], ['about', 'About']];
  header.innerHTML = `<div class="wrap header-row">
    <a class="logo" href="#/" aria-label="Dawara, home page">${mark()}<span>Dawara</span></a>
    <nav class="nav" id="nav" aria-label="Main"><ul>${NAV.map(([k, n]) => `<li><a href="#/${k}" data-nav="${k}">${n}</a></li>`).join('')}<li class="only-menu"><a href="#/account" data-nav="account">My account</a></li></ul></nav>
    <div class="header-icons">
      <button type="button" class="icon-btn" id="open-search" aria-label="Search">${icon('search')}</button>
      <a class="icon-btn only-wide" href="#/account" aria-label="My account">${icon('user')}</a>
      <a class="icon-btn" href="#/favourites" id="nav-fav">${icon('heart')}<span class="count"></span></a>
      <a class="icon-btn" href="#/cart" id="nav-cart">${icon('bag')}<span class="count"></span></a>
      <button type="button" class="icon-btn menu-btn" id="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="Menu">${icon('menu')}${icon('close')}</button>
    </div></div>`;
  document.getElementById('footer').innerHTML = `<div class="wrap">
    <p class="footer-slogan"><span>Pre-loved.</span> <span>Re-loved.</span></p>
    <div class="footer-row">
      <a class="logo" href="#/" aria-label="Dawara, home page">${mark()}<span>Dawara</span></a>
      <nav aria-label="Footer"><ul><li><a href="#/shop">Shop</a></li><li><a href="#/sell">Sell</a></li><li><a href="#/how-it-works">How it works</a></li><li><a href="#/verified">Dawara Verified</a></li><li><a href="#/about">About</a></li><li><a href="#/account">My account</a></li><li><a href="#/credits">Photo credits</a></li></ul></nav>
    </div>
    <p class="footer-note">ENGL202 student project, Nile University. Demo: listings are samples and no real orders or payments are made.</p></div>`;

  function counts() {
    [['nav-fav', S.favItems().length, 'Favourites'], ['nav-cart', S.cartItems().length, 'Cart']].forEach(([id, n, name]) => {
      const el = document.getElementById(id);
      const c = el.querySelector('.count');
      if (c.textContent !== String(n) && n) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
      c.textContent = n; c.hidden = !n;
      el.setAttribute('aria-label', `${name}, ${n} ${n === 1 ? 'item' : 'items'}`);
    });
  }
  const menuBtn = document.getElementById('menu-btn');
  function menu(open) {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  }
  menuBtn.addEventListener('click', () => menu(!document.body.classList.contains('menu-open')));
  matchMedia('(min-width: 1000px)').addEventListener('change', () => menu(false));
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' }) : null;
  function reveals() {
    if (!io || D.ui.reduced()) return;
    main.querySelectorAll('[data-reveal]').forEach(el => { el.classList.add('will-reveal'); io.observe(el); });
  }

  /* ---------- Routing ---------- */
  const ROUTES = { '': P.home, shop: P.shop, item: P.item, sell: P.sell, edit: P.edit, posted: P.posted, cart: P.cart, checkout: P.checkout,
    order: P.order, account: P.account, favourites: P.favourites, 'how-it-works': P.how, verified: P.verified, about: P.about, credits: P.credits };
  const NEEDS_ID = ['item', 'edit', 'posted', 'order'];
  const scrolls = new Map();
  let current = null;      // the hash on screen
  let viaLink = false;     // true when a link was clicked, false for back and forward
  let pendingFocus = null; // selector to focus after the next page renders

  function parse() {
    const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
    let parts;
    try { parts = path.split('/').filter(Boolean).map(decodeURIComponent); } catch (e) { parts = ['?']; }
    return { name: parts[0] || '', arg: parts[1], extra: parts.length > 2, query: new URLSearchParams(query || '') };
  }
  function draw(scrollTo_) {
    const r = parse();
    const fn = Object.prototype.hasOwnProperty.call(ROUTES, r.name) ? ROUTES[r.name] : null;
    const valid = fn && !r.extra && !(NEEDS_ID.includes(r.name) && !r.arg) && !(r.arg && !NEEDS_ID.includes(r.name) && r.name !== 'account');
    const page = valid ? fn(r.arg, r.query) : P.notFound();
    document.title = page.title;
    header.classList.toggle('overlay', !!page.overlay);
    // A fresh wrapper per page, so listeners from the last page go with it.
    const root = document.createElement('div');
    root.className = 'view';
    root.innerHTML = page.html;
    main.replaceChildren(root);
    if (page.mount) page.mount(root);
    header.querySelectorAll('[data-nav]').forEach(a => {
      if (a.dataset.nav === r.name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    counts(); reveals();
    window.scrollTo(0, scrollTo_ || 0);
    onScroll();
  }

  const morph = 'item-photo'; // the card photo grows into the item photo, and back
  function navigate(first) {
    const from = current;
    current = location.hash;
    const back = !viaLink && !first;
    viaLink = false;
    menu(false); D.ui.closeModal();
    // Drop messages from the last page, but keep one that was shown as part of this move.
    document.querySelectorAll('.toast').forEach(t => { if (Date.now() - t.madeAt > 700) t.remove(); });
    const y = back ? scrolls.get(current) || 0 : 0;
    const after = () => {
      if (first) return;
      const el = pendingFocus ? main.querySelector(pendingFocus) : main.querySelector('h1');
      pendingFocus = null;
      if (el) { if (el.tagName === 'H1') el.tabIndex = -1; el.focus({ preventScroll: true }); }
    };
    if (first || !document.startViewTransition || D.ui.reduced()) { draw(y); after(); return; }

    const name = (el, on) => { if (el) el.style.viewTransitionName = on ? morph : ''; };
    const toItem = (current.match(/^#\/item\/([\w-]+)/) || [])[1];
    const fromItem = (String(from).match(/^#\/item\/([\w-]+)/) || [])[1];
    const cardImg = id => [...main.querySelectorAll(`[data-card="${id}"] .card-photo img`)].find(el => {
      const b = el.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
    });
    let landed = null;
    if (toItem) name(cardImg(toItem), true);
    else if (fromItem) name(main.querySelector('#main-photo'), true);
    const t = document.startViewTransition(() => {
      draw(y); after();
      landed = toItem ? main.querySelector('#main-photo') : fromItem ? cardImg(fromItem) : null;
      name(landed, true);
    });
    const quiet = () => {};
    t.ready.catch(quiet);
    t.finished.catch(quiet).then(() => name(landed, false));
  }

  /** Redraws the current page in place, for example after signing in. */
  D.refresh = () => { current = location.hash; draw(scrollY); };
  /** The shop updates its own address as filters change. */
  D.onUrlReplaced = () => { current = location.hash; };

  addEventListener('scroll', () => { if (current === location.hash) scrolls.set(current, scrollY); }, { passive: true });
  addEventListener('hashchange', () => { if (location.hash !== current) navigate(false); });

  /* ---------- Global actions ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const link = t.closest('a[href^="#"]');
    if (link) {
      if (link.hasAttribute('data-skip')) { e.preventDefault(); main.focus(); return; }
      viaLink = true;
      if (link.getAttribute('href') === location.hash) { viaLink = false; menu(false); window.scrollTo({ top: 0, behavior: D.ui.reduced() ? 'auto' : 'smooth' }); }
    }
    const fav = t.closest('[data-fav]');
    if (fav) {
      const id = Number(fav.dataset.fav);
      const on = S.toggleFav(id);
      const item = S.item(id);
      document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => {
        b.setAttribute('aria-pressed', on);
        b.setAttribute('aria-label', `${on ? 'Remove from' : 'Add to'} favourites: ${item.title}`);
      });
      counts();
      if (/^#\/(favourites|account\/favourites)/.test(location.hash)) D.refresh();
      toast(on ? 'Added to favourites' : 'Removed from favourites', on ? ['View', '#/favourites'] : null);
    }
    const quick = t.closest('[data-quick]');
    if (quick) D.ui.quickView(Number(quick.dataset.quick));
    const add = t.closest('[data-add]');
    if (add) {
      const id = Number(add.dataset.add);
      const inModal = add.closest('dialog');
      S.addToCart(id); counts();
      document.querySelectorAll(`[data-buy="${id}"]`).forEach(b => {
        const focused = b === add;
        const box = document.createElement('div');
        box.innerHTML = D.ui.buyButton(S.item(id), b.classList.contains('btn-big') ? 'btn-big' : '');
        const next = box.firstElementChild;
        b.replaceWith(next);
        if (focused) next.focus();
      });
      if (!inModal) toast('Added to cart', ['View cart', '#/cart']);
    }
    const remove = t.closest('[data-remove]');
    if (remove) { S.removeFromCart(Number(remove.dataset.remove)); D.refresh(); toast('Removed from cart'); }
    if (t.closest('#open-search')) {
      if (parse().name === 'shop') { window.scrollTo(0, 0); main.querySelector('#q').focus(); }
      else { viaLink = true; pendingFocus = '#q'; location.hash = '#/shop'; }
    }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { menu(false); menuBtn.focus(); }
  });
  // A photo dropped outside the upload box must not replace the page.
  ['dragover', 'drop'].forEach(type => addEventListener(type, e => e.preventDefault()));

  history.scrollRestoration = 'manual';
  S.photos.init().then(() => navigate(true));
})();
