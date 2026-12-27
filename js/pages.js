/* Dawara: pages. Each page is a function returning { title, html, mount?, overlay? }.
   overlay: the page opens with a full-width photo, so the header starts transparent. */
(function () {
  'use strict';
  const D = window.Dawara;
  const S = D.store;
  const { esc, egp, off, icon, mark, loop, tickMark, badge, img, price, card, buyButton, favButton } = D.ui;
  const pages = D.pages = {};
  const F = D.FEES;

  const VERIFIED_STEPS = [
    ['truck', 'Pickup', 'We collect the item from the seller, so nobody has to meet a stranger.'],
    ['inspect', 'Inspect', 'We check the fabric, seams, zips and size against the listing.'],
    ['steam', 'Steam-clean', 'Every Verified piece is steam-cleaned before it goes any further.'],
    ['camera', 'Photograph', 'We re-photograph the item, so what you see is what you get.'],
    ['parcel', 'Deliver', 'We bring it to the buyer’s door in Cairo or Giza.']
  ];

  /* ---------- Home ---------- */
  pages.home = () => {
    const featured = S.items().filter(i => i.verified && !S.isMine(i.id) && i.featured).slice(0, 8);
    const tile = (key, name, line, alt) => `<a class="tile tile-${key}" href="#/shop?cat=${key}">
      <img src="images/cat-${key}.webp" alt="${alt}"><span class="tile-text"><strong>${name}</strong><span>${line}</span></span></a>`;
    return {
      title: 'Dawara: pre-loved clothes in Cairo and Giza',
      overlay: true,
      html: `
      <section class="hero">
        <img class="hero-photo" src="images/hero.webp" alt="${esc(D.PHOTO_ALT.hero)}" fetchpriority="high">
        <div class="wrap hero-text">
          <h1>Pre-loved clothes, checked and cleaned.</h1>
          <p>Buy and sell second-hand fashion in Cairo and Giza.</p>
          <div class="btn-row"><a class="btn btn-cream btn-big" href="#/shop">Shop now</a>
          <a class="btn btn-ghost btn-big" href="#/sell">Sell your clothes</a></div>
        </div>
      </section>

      <section class="facts-strip" aria-label="Key facts"><div class="wrap facts-row">
        <p class="fact"><strong><span data-count="50">50</span>–<span data-count="80">80</span>%</strong><span>below retail price</span></p>
        <p class="fact"><strong><span data-count="3">3</span>-day returns</strong><span>on Verified items</span></p>
        <p class="fact"><strong>EGP <span data-count="45">45</span></strong><span>delivery in Cairo and Giza</span></p>
      </div></section>

      <section class="wrap section">
        <h2 class="h-xl" data-reveal>Find your next favourite</h2>
        <div class="tiles" data-reveal>
          ${tile('women', 'Women', 'Dresses, denim and knitwear', esc(D.PHOTO_ALT['cat-women']))}
          ${tile('men', 'Men', 'Shirts, jackets and jeans', esc(D.PHOTO_ALT['cat-men']))}
          ${tile('kids', 'Kids', 'Outgrown, not worn out', esc(D.PHOTO_ALT['cat-kids']))}
          ${tile('designer', 'Designer', 'Statement pieces for less', esc(D.PHOTO_ALT['cat-designer']))}
        </div>
      </section>

      <section class="section featured" aria-labelledby="feat-h">
        <div class="wrap section-head" data-reveal>
          <div><h2 class="h-xl" id="feat-h">Featured Verified pieces</h2>
          <p class="lead">Inspected, steam-cleaned and photographed by us.</p></div>
          <div class="carousel-nav">
            <button type="button" class="icon-btn ring" data-scroll="-1" aria-label="Previous pieces">${icon('left')}</button>
            <button type="button" class="icon-btn ring" data-scroll="1" aria-label="More pieces">${icon('right')}</button>
          </div>
        </div>
        <ul class="carousel" id="carousel" tabindex="0" aria-label="Featured Verified pieces">${featured.map(i => `<li>${card(i)}</li>`).join('')}</ul>
      </section>

      <section class="how-strip">
        <div class="how-photo"><img src="images/banner-how.webp" alt="${esc(D.PHOTO_ALT['banner-how'])}" loading="lazy"></div>
        <div class="how-body" data-reveal>
          <h2 class="h-xl">How it works</h2>
          <ol class="steps">
            <li><h3>List it</h3><p>Upload your photos and set your price. Listing is free.</p></li>
            <li><h3>Pay safely</h3><p>Buyers pay on delivery, never by transfer to a stranger.</p></li>
            <li><h3>Get it delivered</h3><p>It arrives in 2–3 days, anywhere we cover in Cairo and Giza.</p></li>
          </ol>
          <a class="btn btn-line" href="#/how-it-works">See how it works</a>
        </div>
      </section>

      <section class="banner">
        <img src="images/banner-verified.webp" alt="${esc(D.PHOTO_ALT['banner-verified'])}" loading="lazy">
        <div class="wrap banner-text" data-reveal>
          <h2 class="h-xxl">Bought with confidence, not crossed fingers.</h2>
          <p>With Dawara Verified we pick up, inspect, steam-clean and re-photograph the item for EGP ${F.verified}. If it’s not as described, return it within 3 days for a full refund.</p>
          <div class="btn-row"><a class="btn btn-cream" href="#/verified">See how Verified works</a>
          <a class="btn btn-ghost" href="#/shop?verified=1">Shop Verified</a></div>
        </div>
      </section>`,
      mount(root) {
        countUp(root);
        const track = root.querySelector('#carousel');
        const buttons = [...root.querySelectorAll('[data-scroll]')];
        const sync = () => {
          buttons[0].disabled = track.scrollLeft < 8;
          buttons[1].disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
        };
        buttons.forEach(b => b.addEventListener('click', () =>
          track.scrollBy({ left: b.dataset.scroll * track.clientWidth * 0.8, behavior: D.ui.reduced() ? 'auto' : 'smooth' })));
        track.addEventListener('scroll', sync, { passive: true });
        sync();
      }
    };
  };

  function countUp(root) {
    const els = [...root.querySelectorAll('[data-count]')];
    if (D.ui.reduced() || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      const start = performance.now();
      const step = now => {
        const t = Math.min(1, (now - start) / 1300);
        const ease = 1 - Math.pow(1 - t, 4);
        els.forEach(el => { el.textContent = Math.round(el.dataset.count * ease); });
        if (t < 1 && root.isConnected) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(root.querySelector('.facts-row'));
  }

  /* ---------- Shop ---------- */
  const BLANK = { q: '', cat: '', size: '', cond: '', max: '', verified: '', sort: 'new' };
  const SORTS = {
    new: ['Newest', (a, b) => (b.boost || 0) - (a.boost || 0) || b.listed - a.listed],
    low: ['Price: low to high', (a, b) => a.price - b.price],
    high: ['Price: high to low', (a, b) => b.price - a.price],
    save: ['Biggest saving', (a, b) => off(b) - off(a) || (b.retail - b.price) - (a.retail - a.price)]
  };
  function filterItems(f) {
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    return S.items().filter(i => {
      const hay = [i.title, i.brand, i.type, i.dept, i.designer ? 'designer' : '', i.desc, i.condition, i.area].join(' ').toLowerCase();
      return words.every(w => hay.includes(w)) &&
        (!f.cat || (f.cat === 'designer' ? i.designer : i.dept === f.cat)) &&
        (!f.size || i.size === f.size) && (!f.cond || i.condition === f.cond) &&
        (!f.max || i.price <= Number(f.max)) && (!f.verified || i.verified);
    }).sort((SORTS[f.sort] || SORTS.new)[1]);
  }

  pages.shop = (_, query) => {
    const f = Object.assign({}, BLANK);
    Object.keys(BLANK).forEach(k => { if (query.has(k)) f[k] = query.get(k); });
    const all = S.items();
    const ceiling = Math.max(1500, Math.ceil(all.reduce((m, i) => Math.max(m, i.price), 0) / 50) * 50);
    const present = new Set(all.map(i => i.size));
    const sizes = D.SIZES.map(([g, list]) => [g, list.filter(s => present.has(s))]).filter(g => g[1].length);
    const opt = (v, label, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
    return {
      title: 'Shop pre-loved clothes | Dawara',
      html: `<section class="wrap page shop">
        <div class="shop-top">
          <div><h1 class="h-xxl">Shop</h1><p class="note">Sample listings for this demo.</p></div>
          <form class="search" role="search" id="search-form">
            <label class="sr" for="q">Search clothes</label>${icon('search')}
            <input id="q" name="q" type="search" placeholder="Search denim, dress, brand…" value="${esc(f.q)}" autocomplete="off">
          </form>
        </div>
        <div class="cats" role="group" aria-label="Category">
          ${[['', 'All']].concat(D.CATEGORIES).map(([v, n]) => `<button type="button" data-cat="${v}" aria-pressed="${f.cat === v}">${n}</button>`).join('')}
        </div>
        <button type="button" class="btn btn-line filters-toggle" aria-expanded="false" aria-controls="filters">Filter and sort</button>
        <form class="filters" id="filters">
          <label class="field"><span>Size</span><select name="size">${opt('', 'Any size', f.size)}${sizes.map(([g, l]) => `<optgroup label="${g}">${l.map(s => opt(s, s, f.size)).join('')}</optgroup>`).join('')}</select></label>
          <label class="field"><span>Condition</span><select name="cond">${opt('', 'Any condition', f.cond)}${D.CONDITIONS.map(c => opt(c, c, f.cond)).join('')}</select></label>
          <label class="field field-range"><span>Max price <output id="max-out"></output></span><input type="range" name="max" min="50" max="${ceiling}" step="50" value="${esc(f.max || ceiling)}"></label>
          <label class="switch"><input type="checkbox" name="verified" ${f.verified ? 'checked' : ''}><span class="switch-track" aria-hidden="true"></span><span>Verified only</span></label>
          <label class="field"><span>Sort by</span><select name="sort">${Object.keys(SORTS).map(k => opt(k, SORTS[k][0], f.sort)).join('')}</select></label>
        </form>
        <div class="results-bar"><p id="count" role="status"></p><button type="button" class="link-btn" id="clear">Clear filters</button></div>
        <div class="grid" id="results"></div>
      </section>`,
      mount(root) {
        const form = root.querySelector('#filters');
        const search = root.querySelector('#q');
        const results = root.querySelector('#results');
        const active = () => Object.keys(BLANK).some(k => k !== 'sort' && f[k] !== BLANK[k]);
        function update(first) {
          const list = filterItems(f);
          root.querySelector('#count').textContent = list.length === 1 ? '1 item' : list.length + ' items';
          root.querySelector('#clear').hidden = !active();
          root.querySelector('#max-out').textContent = f.max ? egp(f.max) : 'Any';
          form.elements.max.style.setProperty('--fill', (form.elements.max.value - 50) / (ceiling - 50) * 100 + '%');
          root.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === f.cat));
          results.classList.toggle('is-empty', !list.length);
          results.innerHTML = list.length ? list.map(i => card(i)).join('') : `<div class="empty">${mark()}
            <h2>Nothing matches those filters</h2><p>Try a higher price, another size, or a simpler search.</p>
            <button type="button" class="btn" data-clear>Clear filters</button></div>`;
          if (!first) {
            const q = new URLSearchParams();
            Object.keys(BLANK).forEach(k => { if (f[k] !== BLANK[k]) q.set(k, f[k]); });
            const s = q.toString();
            history.replaceState(history.state, '', '#/shop' + (s ? '?' + s : ''));
            D.onUrlReplaced();
          }
        }
        function clear() {
          Object.assign(f, BLANK);
          search.value = ''; form.elements.size.value = ''; form.elements.cond.value = '';
          form.elements.max.value = ceiling; form.elements.verified.checked = false; form.elements.sort.value = 'new';
          update();
        }
        form.addEventListener('input', () => {
          const e = form.elements;
          f.size = e.size.value; f.cond = e.cond.value; f.sort = e.sort.value;
          f.verified = e.verified.checked ? '1' : '';
          f.max = Number(e.max.value) >= ceiling ? '' : e.max.value;
          update();
        });
        form.addEventListener('submit', e => e.preventDefault());
        search.addEventListener('input', () => { f.q = search.value.trim(); update(); });
        root.querySelector('#search-form').addEventListener('submit', e => { e.preventDefault(); search.blur(); });
        root.addEventListener('click', e => {
          const c = e.target.closest('[data-cat]');
          if (c) { f.cat = c.dataset.cat; update(); }
          if (e.target.closest('#clear, [data-clear]')) { clear(); search.focus({ preventScroll: true }); }
          const t = e.target.closest('.filters-toggle');
          if (t) t.setAttribute('aria-expanded', form.classList.toggle('open'));
        });
        update(true);
      }
    };
  };

  /* ---------- Item ---------- */
  pages.item = id => {
    const item = S.item(id);
    if (!item) return pages.notFound('This item isn’t listed any more', 'It may have been sold or removed by the seller.');
    const score = o => (o.type === item.type ? 3 : 0) + (o.dept === item.dept ? 2 : 0) + (o.designer && item.designer ? 1 : 0) + (o.verified === item.verified ? .5 : 0);
    const like = S.items().filter(o => o.id !== item.id).sort((a, b) => score(b) - score(a)).slice(0, 4);
    const measures = Object.entries(item.measurements || {}).filter(e => e[1]);
    return {
      title: `${item.title} | Dawara`,
      html: `<section class="wrap page item">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="#/shop">Shop</a><a href="#/shop?cat=${item.dept}">${esc(D.CATEGORIES.find(c => c[0] === item.dept)[1])}</a><span aria-current="page">${esc(item.title)}</span></nav>
        <div class="item-grid">
          <div class="item-media">
            <div class="zoom" id="zoom">${img(item, 0, 'id="main-photo"')}${item.verified ? badge : ''}</div>
            ${item.photos.length > 1 ? `<div class="thumbs" role="group" aria-label="Photos">${item.photos.map((p, n) => `<button type="button" data-photo="${n}" aria-pressed="${n === 0}" aria-label="Photo ${n + 1} of ${item.photos.length}"><img src="${esc(S.photos.url(p))}" alt=""></button>`).join('')}</div>` : ''}
          </div>
          <div class="item-info">
            <h1 class="h-xl">${esc(item.title)}</h1>
            <p class="item-brand">${esc(item.brand)}</p>
            ${price(item)}
            <p class="item-save">You save ${egp(item.retail - item.price)} compared with buying new.</p>
            <div class="item-actions">${buyButton(item, 'btn-big')}${favButton(item, 'fav-inline')}</div>
            <dl class="facts">
              <div><dt>Size</dt><dd>${esc(item.size)}</dd></div>
              <div><dt>Condition</dt><dd>${esc(item.condition)}</dd></div>
              <div><dt>Ships from</dt><dd>${esc(item.area)}</dd></div>
              <div><dt>Delivery</dt><dd>${egp(F.delivery)}, 2–3 days</dd></div>
            </dl>
            <h2 class="h-s">About this piece</h2>
            <p>${esc(item.desc)}</p>
            ${measures.length ? `<h2 class="h-s">Measurements</h2><dl class="measures">${measures.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
            ${item.verified
              ? `<aside class="verified-box">${icon('shield')}<div><h2 class="h-s">Dawara Verified</h2><p>We picked up, inspected, steam-cleaned and photographed this item. Not as described? Return it within 3 days for a full refund.</p><a href="#/verified">How Verified works</a></div></aside>`
              : `<aside class="verified-box plain">${icon('tag')}<div><h2 class="h-s">Standard listing</h2><p>Photographed and described by the seller. We haven’t inspected it. For checked and cleaned pieces, look for the Verified badge.</p><a href="#/shop?verified=1">Shop Verified items</a></div></aside>`}
          </div>
        </div>
        <section class="like"><h2 class="h-xl">You may also like</h2><div class="grid grid-4">${like.map(i => card(i)).join('')}</div></section>
      </section>`,
      mount(root) {
        const zoom = root.querySelector('#zoom');
        const main = root.querySelector('#main-photo');
        const move = e => {
          const r = zoom.getBoundingClientRect();
          main.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
        };
        zoom.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { move(e); zoom.classList.add('on'); } });
        zoom.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') move(e); });
        zoom.addEventListener('pointerleave', () => zoom.classList.remove('on'));
        zoom.addEventListener('click', e => { if (e.pointerType !== 'mouse') { move(e); zoom.classList.toggle('on'); } });
        root.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => {
          main.src = S.photos.url(item.photos[b.dataset.photo]);
          root.querySelectorAll('[data-photo]').forEach(o => o.setAttribute('aria-pressed', o === b));
        }));
      }
    };
  };

  /* ---------- Cart ---------- */
  const sumRows = t => `<dl class="sum">
    <div><dt>Subtotal</dt><dd>${egp(t.subtotal)}</dd></div>
    <div><dt>Delivery</dt><dd>${egp(t.delivery)}</dd></div>
    <div class="sum-total"><dt>Total</dt><dd>${egp(t.total)}</dd></div></dl>
    <p class="save-line">You save ${egp(t.saving)} vs buying new</p>`;

  pages.cart = () => {
    const items = S.cartItems();
    if (!items.length) return {
      title: 'Your cart | Dawara',
      html: `<section class="wrap page"><h1 class="h-xxl">Your cart</h1><div class="empty">${mark()}<h2>Your cart is empty</h2>
        <p>Every piece here is one of a kind, so add it when you spot it.</p><a class="btn" href="#/shop">Browse the shop</a></div></section>`
    };
    return {
      title: 'Your cart | Dawara',
      html: `<section class="wrap page"><h1 class="h-xxl">Your cart</h1><div class="split">
        <ul class="lines">${items.map(i => `<li class="line">
          <a class="line-photo" href="#/item/${i.id}" tabindex="-1" aria-hidden="true">${img(i, 0, '').replace(/alt="[^"]*"/, 'alt=""')}</a>
          <div class="line-text"><h2><a href="#/item/${i.id}">${esc(i.title)}</a></h2>
            <p class="card-meta"><span>${esc(i.brand)}</span><span>${esc(i.size)}</span><span>${esc(i.condition)}</span></p>
            ${i.verified ? badge : ''}
            <button type="button" class="link-btn" data-remove="${i.id}" aria-label="Remove ${esc(i.title)}">${icon('trash')}Remove</button></div>
          ${price(i)}</li>`).join('')}</ul>
        <aside class="panel"><h2 class="h-m">Order summary</h2>${sumRows(S.totals(items))}
          <a class="btn btn-wide btn-big" href="#/checkout">Go to checkout</a>
          <a class="center-link" href="#/shop">Keep shopping</a></aside>
      </div></section>`
    };
  };

  /* ---------- Checkout ---------- */
  pages.checkout = () => {
    const items = S.cartItems();
    if (!items.length) return pages.cart();
    const last = S.state.orders[0] || {};
    const name = (S.state.profile && S.state.profile.name) || last.name || '';
    return {
      title: 'Checkout | Dawara',
      html: `<section class="wrap page"><h1 class="h-xxl">Checkout</h1><div class="split">
        <form class="form" id="checkout" novalidate>
          <fieldset><legend class="h-m">Delivery</legend>
            <label class="field"><span>Full name</span><input name="name" autocomplete="name" maxlength="60" value="${esc(name)}" aria-describedby="e-name"><small class="error" id="e-name" data-error="name"></small></label>
            <label class="field"><span>Mobile number</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01x xxxx xxxx" value="${esc(last.phone || '')}" aria-describedby="e-phone"><small class="error" id="e-phone" data-error="phone"></small></label>
            <label class="field"><span>Delivery area</span><select name="area" aria-describedby="e-area"><option value="">Choose your area</option>${D.AREAS.map(a => `<option${a === last.area ? ' selected' : ''}>${a}</option>`).join('')}</select><small class="error" id="e-area" data-error="area"></small></label>
          </fieldset>
          <fieldset><legend class="h-m">Payment</legend>
            <div class="radios">${D.PAYMENTS.map(([v, n, t], k) => `<label class="radio"><input type="radio" name="payment" value="${v}"${k === 0 ? ' checked' : ''}><span class="radio-dot" aria-hidden="true"></span><span><strong>${n}</strong><small>${t}</small></span></label>`).join('')}</div>
          </fieldset>
          <button class="btn btn-big btn-wide">Place order</button>
          <p class="note">Demo order, no real payment.</p>
        </form>
        <aside class="panel"><h2 class="h-m">Your order</h2>
          <ul class="mini">${items.map(i => `<li>${img(i, 0, '')}<span>${esc(i.title)}<small>${esc(i.size)}</small></span><span>${egp(i.price)}</span></li>`).join('')}</ul>
          ${sumRows(S.totals(items))}<a class="center-link" href="#/cart">Edit cart</a></aside>
      </div></section>`,
      mount(root) {
        const form = root.querySelector('#checkout');
        const e = form.elements;
        form.addEventListener('submit', ev => {
          ev.preventDefault();
          const phone = D.ui.phone(e.phone.value);
          const ok = D.ui.validate(form, [
            ['name', e.name.value.trim().length < 2 ? 'Enter your name so the courier can find you.' : ''],
            ['phone', phone ? '' : 'Enter an Egyptian mobile number, like 010 1234 5678.'],
            ['area', e.area.value ? '' : 'Choose the area we should deliver to.']
          ]);
          if (!ok) return;
          const order = S.placeOrder({ name: e.name.value.trim(), phone, area: e.area.value, payment: e.payment.value });
          D.justOrdered = order.no;
          location.replace('#/order/' + order.no);
        });
        form.addEventListener('input', ev => { if (ev.target.name) D.ui.setError(form, ev.target.name, ''); });
      }
    };
  };

  pages.order = no => {
    const o = S.order(no);
    if (!o) return pages.notFound('We can’t find that order', 'Check the order number, or look in your account.');
    const fresh = D.justOrdered === no;
    D.justOrdered = null;
    return {
      title: `Order ${o.no} | Dawara`,
      html: `<section class="wrap page thanks ${fresh ? 'fresh' : ''}">
        ${tickMark}
        <h1 class="h-xxl">Order placed</h1>
        <p class="order-no">Order number <strong>${o.no}</strong></p>
        <p class="lead">Thank you, ${esc(o.name.split(' ')[0])}. We’ll deliver to ${esc(o.area)} in 2–3 days.</p>
        <p class="demo-line">Demo order, no real payment.</p>
        <div class="panel thanks-panel"><ul class="mini">${o.items.map(i => `<li><img src="${esc(S.photos.url(i.photo))}" alt="${esc(i.alt || i.title)}"><span>${esc(i.title)}<small>${esc(i.size)}</small></span><span>${egp(i.price)}</span></li>`).join('')}</ul>
          ${sumRows(o)}<p class="note">${esc(D.PAYMENTS.find(p => p[0] === o.payment)[1])}</p></div>
        <div class="btn-row center"><a class="btn" href="#/account">Track your order</a><a class="btn btn-line" href="#/shop">Keep shopping</a></div>
      </section>`
    };
  };

  /* ---------- How it works ---------- */
  const FAQ = [
    ['Can I return something?', 'Yes, if it’s a Verified item. If it isn’t as described, return it within 3 days for a full refund. Standard listings come straight from the seller and aren’t covered, so check the photos and measurements first.'],
    ['Are the clothes clean?', 'Every Verified piece is inspected and steam-cleaned by us before delivery. Standard pieces are prepared by the seller, so give them a wash when they arrive.'],
    ['How is my payment protected?', 'You pay when your order arrives: cash, mobile wallet, or card on the courier’s machine. You never send money to a stranger in advance, and we never ask for your card number on this site.'],
    ['How long does delivery take?', `Delivery takes 2–3 days and costs EGP ${F.delivery} per order, however many pieces are in it. We cover ${D.AREAS.slice(0, -1).join(', ')} and ${D.AREAS[D.AREAS.length - 1]}.`],
    ['What does it cost to sell?', `Listing is free. We take 15% commission, and only when your item sells. Dawara Verified is optional and costs EGP ${F.verified} per item. A featured boost, which moves your item to the front of the shop, costs EGP ${F.boost}.`]
  ];
  pages.how = () => ({
    title: 'How it works | Dawara',
    html: `<section class="wrap page">
      <h1 class="h-xxl measure">From one wardrobe to the next</h1>
      <ol class="big-steps">
        <li data-reveal><div class="big-photo"><img src="images/step-list.webp" alt="${esc(D.PHOTO_ALT['step-list'])}"></div><h2>List it</h2><p>Take a few photos, add the details and choose a price. Listing is free, and you see exactly what you’ll receive before you post.</p></li>
        <li data-reveal><div class="big-photo"><img src="images/step-pay.webp" alt="${esc(D.PHOTO_ALT['step-pay'])}"></div><h2>Pay safely</h2><p>Buyers pay on delivery by cash, mobile wallet or card. No transfers to strangers and no card numbers typed into a website.</p></li>
        <li data-reveal><div class="big-photo"><img src="images/step-deliver.webp" alt="${esc(D.PHOTO_ALT['step-deliver'])}"></div><h2>Get it delivered</h2><p>We bring it to your door in 2–3 days for EGP ${F.delivery} per order, across Cairo and Giza.</p></li>
      </ol></section>
      <section class="fees"><div class="wrap fees-grid"><h2 class="h-xl">What it costs</h2>
        <dl><div><dt>Listing an item</dt><dd>Free</dd></div><div><dt>Commission, only when it sells</dt><dd>15%</dd></div>
        <div><dt>Dawara Verified, per item</dt><dd>${egp(F.verified)}</dd></div><div><dt>Featured boost, per item</dt><dd>${egp(F.boost)}</dd></div>
        <div><dt>Delivery, per order</dt><dd>${egp(F.delivery)}</dd></div></dl></div></section>
      <section class="wrap section faq-grid"><h2 class="h-xl">Questions, answered</h2>
        <div class="faq">${FAQ.map(([q, a]) => `<details name="faq"><summary>${q}${icon('down')}</summary><p>${a}</p></details>`).join('')}</div></section>
      <section class="wrap section cta"><h2 class="h-xl">Got something you never wear?</h2><a class="btn btn-big" href="#/sell">Sell your clothes</a></section>`
  });

  /* ---------- Verified ---------- */
  pages.verified = () => {
    const node = n => { const a = (-90 + n * 72) * Math.PI / 180; return [50 + 41 * Math.cos(a), 50 + 41 * Math.sin(a)]; };
    const yes = t => `<td class="yes">${icon('check')}<span>${t}</span></td>`;
    const no = t => `<td class="no">${icon('close')}<span>${t}</span></td>`;
    return {
      title: 'Dawara Verified',
      overlay: true,
      html: `<section class="page-hero"><img src="images/banner-verified.webp" alt="${esc(D.PHOTO_ALT['banner-verified'])}">
        <div class="wrap"><h1 class="h-hero">Checked by us, so you don’t have to guess.</h1><p>EGP ${F.verified} per item</p></div></section>
      <section class="wrap section flow">
        <div class="flow-ring" aria-hidden="true">
          <svg viewBox="0 0 100 100"><circle class="flow-base" cx="50" cy="50" r="41"/><circle class="flow-fill" cx="50" cy="50" r="41" pathLength="100" transform="rotate(-90 50 50)"/></svg>
          ${VERIFIED_STEPS.map((s, n) => `<span class="flow-node" style="left:${node(n)[0]}%;top:${node(n)[1]}%">${icon(s[0])}</span>`).join('')}
          <div class="flow-centre"><strong></strong></div>
        </div>
        <div><h2 class="h-xl">Five steps, every Verified item</h2>
        <ol class="flow-list">${VERIFIED_STEPS.map((s, n) => `<li><button type="button" data-step="${n}" aria-pressed="false"><span class="flow-ico">${icon(s[0])}</span><span><strong>${s[1]}</strong><span>${s[2]}</span></span></button></li>`).join('')}</ol></div>
      </section>
      <section class="promise"><div class="wrap" data-reveal><h2 class="h-xxl">Not as described? Return within 3 days for a full refund.</h2></div></section>
      <section class="wrap section"><h2 class="h-xl" data-reveal>Dawara or a Facebook group?</h2>
        <div class="table-wrap" data-reveal><table><thead><tr><td></td><th scope="col">Dawara</th><th scope="col">Facebook and Instagram groups</th></tr></thead><tbody>
          <tr><th scope="row">Quality check</th>${yes('Verified items are inspected and steam-cleaned')}${no('Nobody checks before you pay')}</tr>
          <tr><th scope="row">Protected payment</th>${yes('Pay when your order arrives')}${no('Agreed privately with a stranger')}</tr>
          <tr><th scope="row">Returns</th>${yes('3 days on Verified items')}${no('Up to the seller')}</tr>
          <tr><th scope="row">Pickup and delivery</th>${yes(`Door to door, EGP ${F.delivery}`)}${no('Arrange it yourself')}</tr>
          <tr><th scope="row">Real photos</th>${yes('Verified items are photographed by us')}${no('No way to be sure')}</tr>
        </tbody></table></div>
        <div class="btn-row"><a class="btn btn-big" href="#/shop?verified=1">Shop Verified</a><a class="btn btn-line btn-big" href="#/sell">Sell a Verified item</a></div>
      </section>`,
      mount(root) {
        const nodes = [...root.querySelectorAll('.flow-node')];
        const buttons = [...root.querySelectorAll('[data-step]')];
        const fill = root.querySelector('.flow-fill');
        const label = root.querySelector('.flow-centre strong');
        let timer = null;
        const set = n => {
          fill.style.strokeDashoffset = 100 - (n === 4 ? 100 : n * 20);
          nodes.forEach((el, i) => { el.classList.toggle('done', i <= n); el.classList.toggle('now', i === n); });
          buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
          label.textContent = VERIFIED_STEPS[n][1];
        };
        buttons.forEach((b, i) => b.addEventListener('click', () => { clearInterval(timer); set(i); }));
        set(D.ui.reduced() ? 4 : 0);
        if (!D.ui.reduced()) {
          // Play the loop through once when it comes into view.
          const io = new IntersectionObserver(es => {
            if (!es.some(e => e.isIntersecting)) return;
            io.disconnect();
            let n = 0;
            timer = setInterval(() => { if (!root.isConnected || n >= 4) return clearInterval(timer); set(++n); }, 1100);
          }, { threshold: 0.35 });
          io.observe(root.querySelector('.flow-list'));
          buttons.forEach(b => b.addEventListener('click', () => io.disconnect()));
        }
      }
    };
  };

  /* ---------- About ---------- */
  const TEAM = [['Youssef Taya', 'YT', 'Co-founder & CEO'], ['Mostafa Mohamed', 'MM', 'CTO'],
    ['Nour Yehia', 'NY', 'Marketing Director'], ['Youssef Waleed Saber', 'YS', 'Operations Manager']];
  pages.about = () => ({
    title: 'About Dawara',
    overlay: true,
    html: `<section class="page-hero"><img src="images/banner-about.webp" alt="${esc(D.PHOTO_ALT['banner-about'])}">
      <div class="wrap"><h1 class="h-hero">Good clothes deserve another round.</h1></div></section>
      <section class="wrap section mission" data-reveal>
        <p class="mission-text">Dawara exists to make good fashion affordable for young Egyptians, and to keep wearable clothes out of the bin.</p>
        <div class="mission-more"><p>Most wardrobes hold something that is still good but never worn. Somewhere else in Cairo or Giza, someone is looking for exactly that piece and can’t justify the price of a new one.</p>
        <p>We connect the two. Sellers earn from clothes they’ve finished with, buyers pay 50–80% below retail, and each piece stays in use for longer. That is what our name and our logo stand for: clothes that keep going round.</p></div>
      </section>
      <section class="wrap section team-section"><h2 class="h-xl">The team</h2>
        <ul class="team">${TEAM.map(([n, i, r]) => `<li data-reveal><span class="avatar" aria-hidden="true">${i}</span><h3>${n}</h3><p>${esc(r)}</p></li>`).join('')}</ul>
      </section>`
  });

  /* ---------- Credits and 404 ---------- */
  pages.credits = () => ({
    title: 'Photo credits | Dawara',
    html: `<section class="wrap page"><h1 class="h-xxl">Photo credits</h1>
      <p class="lead measure">${esc(D.CREDITS_INTRO)}</p>
      <ul class="credits">${D.CREDITS.map(c => `<li><img src="images/${esc(c.file)}" alt="${esc(c.alt)}" loading="lazy"><div><strong>${esc(c.by)}</strong><a href="${esc(c.link)}" target="_blank" rel="noopener">View on ${esc(c.source)}<span class="sr"> (opens in a new tab): ${esc(c.alt)}</span></a></div></li>`).join('')}</ul></section>`
  });

  pages.notFound = (title, text) => ({
    title: 'Page not found | Dawara',
    html: `<section class="wrap page"><div class="empty empty-tall">${mark()}<h1 class="h-xxl">${title || 'This hanger is empty'}</h1>
      <p>${text || 'The page you’re looking for doesn’t exist, or it has moved.'}</p>
      <div class="btn-row center"><a class="btn" href="#/shop">Go to the shop</a><a class="btn btn-line" href="#/">Go to the home page</a></div></div></section>`
  });
})();
