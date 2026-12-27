/* Dawara: account and favourites. */
(function () {
  'use strict';
  const D = window.Dawara;
  const S = D.store;
  const { esc, egp, icon, mark, card, badge, img } = D.ui;

  const timeline = o => `<ol class="timeline" style="--at:${o.status / (D.STATUSES.length - 1)}">${D.STATUSES.map((s, n) =>
    `<li class="${n <= o.status ? 'done' : ''}" ${n === o.status ? 'aria-current="step"' : ''}><span class="dot">${n <= o.status ? icon('check') : ''}</span>${s}</li>`).join('')}</ol>`;

  const views = {
    orders() {
      const orders = S.state.orders;
      if (!orders.length) return `<div class="empty">${mark()}<h2>No orders yet</h2><p>When you buy something, you can follow it here from our door to yours.</p><a class="btn" href="#/shop">Browse the shop</a></div>`;
      return orders.map(o => `<article class="order" data-order="${o.no}">
        <header><h2><button type="button" class="order-toggle" data-reveal-advance>${o.no}</button></h2>
          <p>${new Date(o.placed).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, delivering to ${esc(o.area)}</p>
          <strong>${egp(o.total)}</strong></header>
        <div class="timeline-box">${timeline(o)}</div>
        <button type="button" class="btn btn-line btn-small advance" data-advance hidden>Advance status</button>
        <ul class="order-items">${o.items.map(i => `<li><img src="${esc(S.photos.url(i.photo))}" alt="${esc(i.alt || i.title)}"><span>${esc(i.title)}<small>${esc(i.size)}</small></span></li>`).join('')}</ul>
      </article>`).join('');
    },
    listings() {
      const list = S.state.listings;
      if (!list.length) return `<div class="empty">${mark()}<h2>You haven’t listed anything yet</h2><p>Pick one thing you never wear. Listing it is free.</p><a class="btn" href="#/sell">Sell your clothes</a></div>`;
      return `<ul class="lines">${list.map(i => `<li class="line">
        <a class="line-photo" href="#/item/${i.id}" tabindex="-1" aria-hidden="true">${img(i, 0, '').replace(/alt="[^"]*"/, 'alt=""')}</a>
        <div class="line-text"><h2><a href="#/item/${i.id}">${esc(i.title)}</a></h2>
          <p class="card-meta"><span>${egp(i.price)}</span><span>${esc(i.size)}</span><span>${esc(i.condition)}</span></p>${i.verified ? badge : ''}
          <p class="note">You receive ${egp(S.earnings(i.price, i.verified, i.boost).receive)} when it sells</p></div>
        <div class="line-actions"><a class="btn btn-line btn-small" href="#/edit/${i.id}" aria-label="Edit ${esc(i.title)}">${icon('edit')}Edit</a>
          <button type="button" class="btn btn-line btn-small" data-delete="${i.id}" aria-label="Delete ${esc(i.title)}">${icon('trash')}Delete</button></div></li>`).join('')}</ul>
        <p><a class="btn" href="#/sell">Sell another item</a></p>`;
    },
    favourites() {
      const list = S.favItems();
      if (!list.length) return `<div class="empty">${mark()}<h2>No favourites yet</h2><p>Tap the heart on any piece to keep it here.</p><a class="btn" href="#/shop">Browse the shop</a></div>`;
      return `<div class="grid grid-4">${list.map(i => card(i)).join('')}</div>`;
    }
  };

  D.pages.favourites = () => ({
    title: 'Favourites | Dawara',
    html: `<section class="wrap page"><h1 class="h-xxl">Favourites</h1>${views.favourites()}</section>`
  });

  D.pages.account = tab => {
    if (!S.state.profile) return {
      title: 'Sign in | Dawara',
      html: `<section class="wrap page"><form class="signin" id="signin" novalidate>${mark()}<h1 class="h-xl">Sign in to Dawara</h1>
        <p>Just your name. There’s no password, and it stays on this device.</p>
        <label class="field"><span>Your name</span><input name="name" autocomplete="name" maxlength="60" aria-describedby="e-name"><small class="error" id="e-name" data-error="name"></small></label>
        <button class="btn btn-wide">Sign in</button></form></section>`,
      mount(root) {
        const form = root.querySelector('#signin');
        form.addEventListener('submit', e => {
          e.preventDefault();
          const name = form.elements.name.value.trim();
          if (!D.ui.validate(form, [['name', name ? '' : 'Enter your name to sign in.']])) return;
          S.state.profile = { name }; S.save('profile');
          D.refresh(); D.ui.toast(`Signed in as ${name}`);
        });
      }
    };
    tab = tab || 'orders';
    if (!views[tab]) return D.pages.notFound();
    const tabs = [['orders', 'My orders', S.state.orders.length], ['listings', 'My listings', S.state.listings.length], ['favourites', 'Favourites', S.favItems().length]];
    return {
      title: 'My account | Dawara',
      html: `<section class="wrap page account">
        <div class="account-top"><h1 class="h-xxl">Hello, ${esc(S.state.profile.name.split(' ')[0])}</h1><button type="button" class="link-btn" id="signout">Sign out</button></div>
        <nav class="tabs" aria-label="Account">${tabs.map(([k, n, c]) => `<a href="#/account/${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}<span>${c}</span></a>`).join('')}</nav>
        <div class="account-body">${views[tab]()}</div>
        <p class="reset">Presenting this again? <button type="button" class="link-btn" id="reset">Reset the demo</button></p>
      </section>`,
      mount(root) {
        root.addEventListener('click', e => {
          const t = e.target;
          const order = t.closest('[data-order]');
          // Hidden presenter control: click the order number to show "Advance status".
          if (t.closest('[data-reveal-advance]')) { const b = order.querySelector('[data-advance]'); b.hidden = !b.hidden; }
          if (t.closest('[data-advance]')) {
            const o = S.advance(order.dataset.order);
            const list = order.querySelector('.timeline');
            list.style.setProperty('--at', o.status / (D.STATUSES.length - 1));
            [...list.children].forEach((li, n) => {
              li.classList.toggle('done', n <= o.status);
              li.querySelector('.dot').innerHTML = n <= o.status ? icon('check') : '';
              if (n === o.status) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
            });
            t.closest('[data-advance]').disabled = o.status === D.STATUSES.length - 1;
            D.ui.toast(`${o.no}: ${D.STATUSES[o.status].toLowerCase()}`);
          }
          const del = t.closest('[data-delete]');
          if (del) {
            const item = S.item(del.dataset.delete);
            D.ui.confirmBox('Delete this listing?', `“${item.title}” will be removed from the shop. You can’t undo this.`, 'Delete listing', () => {
              S.deleteListing(item.id); D.refresh(); D.ui.toast('Listing deleted');
            });
          }
          if (t.closest('#signout')) { S.state.profile = null; S.save('profile'); D.refresh(); D.ui.toast('Signed out'); }
          if (t.closest('#reset')) D.ui.confirmBox('Reset the demo?', 'This clears your cart, favourites, orders, listings and name on this device, and puts every sample item back in the shop.', 'Reset the demo', async () => {
            await S.reset(); location.hash = '#/'; D.refresh(); D.ui.toast('Demo reset');
          });
        });
      }
    };
  };
})();
