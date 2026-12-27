/* Dawara: shared interface pieces (icons, cards, dialogs, messages). */
(function () {
  'use strict';
  const D = window.Dawara;
  const S = D.store;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const egp = n => 'EGP ' + Math.round(n).toLocaleString('en-US');
  const off = i => Math.round((1 - i.price / i.retail) * 100);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PATHS = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    heart: '<path d="M12 20.2S3.8 15.4 3.8 9.4A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 8.2 2.2c0 6-8.2 10.8-8.2 10.8Z"/>',
    bag: '<path d="M5.2 8.5h13.6l1 12H4.2l1-12Z"/><path d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5"/>',
    user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c.6-4 3.7-6 7.5-6s6.9 2 7.5 6"/>',
    menu: '<path d="M3.5 8h17M3.5 16h17"/>',
    close: '<path d="m5.5 5.5 13 13m0-13-13 13"/>',
    check: '<path d="m5 12.5 4.7 4.7L19.3 7.3"/>',
    left: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    right: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
    down: '<path d="m5.5 9 6.5 6.5L18.5 9"/>',
    truck: '<path d="M2.5 6.5h11.5v10.5H2.5zM14 10h4l3.5 3.5V17H14"/><circle cx="7" cy="18" r="1.9"/><circle cx="17.5" cy="18" r="1.9"/>',
    inspect: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M7.8 10.7l1.9 1.9 3.6-3.8"/>',
    steam: '<path d="M4 20h16l-1.5-5.5A3 3 0 0 0 15.6 12H7.5"/><path d="M8 9c-1.5-1.5 1.5-2.5 0-5M12 9c-1.5-1.5 1.5-2.5 0-5M16 9c-1.5-1.5 1.5-2.5 0-5"/>',
    camera: '<path d="M3.5 7.5h4L9 5h6l1.5 2.5h4v11.5h-17z"/><circle cx="12" cy="13" r="3.6"/>',
    parcel: '<path d="M4 7.8 12 4l8 3.8v8.6L12 20.4l-8-4z"/><path d="M4 7.8 12 11.7l8-3.9M12 11.7v8.7"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 13h9.4l.8-13M10 11v5.5M14 11v5.5"/>',
    edit: '<path d="m4.5 19.5 1-4.3L16 4.7l3.3 3.3L8.8 18.5l-4.3 1Z"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
    back: '<path d="M8 5 4 9l4 4M4.5 9H15a5 5 0 0 1 0 10H9"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    tag: '<path d="M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5z"/><circle cx="8.3" cy="8.3" r="1.3"/>',
    shield: '<path d="M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="m8.8 11.8 2.3 2.3 4.2-4.4"/>'
  };
  const icon = (name, cls) =>
    `<svg class="icon ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${PATHS[name]}</svg>`;

  /* The loop: two arrows forming a circle. It is the logo's frame and the site's one motif. */
  const LOOP_ARC = 'M4.2 18.7A20.5 20.5 0 0 1 43.8 18.7';
  const LOOP_HEAD = 'M38.9 15.3 43.8 18.7 46.3 13.3';
  const loop = `<g class="loop-half"><path class="loop-arc" pathLength="1" d="${LOOP_ARC}"/><path class="loop-head" d="${LOOP_HEAD}"/></g>
    <g class="loop-half" transform="rotate(180 24 24)"><path class="loop-arc" pathLength="1" d="${LOOP_ARC}"/><path class="loop-head" d="${LOOP_HEAD}"/></g>`;
  const hanger = '<path class="hanger" d="M24 21.8v-1.3c0-1.5 2.7-1.8 2.7-4.3a2.7 2.7 0 0 0-5.4 0M24 21.8 12.7 30.7c-1.3 1-.6 3 1 3h20.6c1.6 0 2.3-2 1-3L24 21.8Z"/>';
  const mark = cls => `<svg class="mark ${cls || ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${loop}${hanger}</svg>`;
  const tickMark = `<svg class="tick-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${loop}<path class="tick" pathLength="1" d="m15.5 24.8 6 6 11.5-12.5"/></svg>`;

  const badge = `<span class="badge-verified">${icon('check')}Verified</span>`;

  const img = (item, n, extra) =>
    `<img src="${esc(S.photos.url(item.photos[n || 0]))}" alt="${esc(item.alt || item.title)}" ${extra || 'loading="lazy"'}>`;

  function favButton(item, cls) {
    const on = S.isFav(item.id);
    return `<button type="button" class="fav ${cls || ''}" data-fav="${item.id}" aria-pressed="${on}"
      aria-label="${on ? 'Remove from' : 'Add to'} favourites: ${esc(item.title)}">${icon('heart')}</button>`;
  }

  function price(item) {
    return `<p class="price"><span class="price-now">${egp(item.price)}</span>
      <s class="price-was"><span class="sr">Retail price </span>${egp(item.retail)}</s>
      <span class="price-off">${off(item)}% off</span></p>`;
  }

  function card(item, opts) {
    const o = opts || {};
    const mine = S.isMine(item.id);
    return `<article class="card" data-card="${item.id}">
      <div class="card-photo">
        ${img(item)}
        ${item.verified ? badge : ''}
        ${mine ? '<span class="badge-mine">Your listing</span>' : (item.boost ? '<span class="badge-mine">Featured</span>' : '')}
        ${o.static ? '' : favButton(item) + `<button type="button" class="quick" data-quick="${item.id}" aria-label="Quick view: ${esc(item.title)}">${icon('eye')}<span>Quick view</span></button>`}
      </div>
      <div class="card-text">
        <h3>${o.static ? esc(item.title) : `<a href="#/item/${item.id}" data-item-link="${item.id}">${esc(item.title)}</a>`}</h3>
        <p class="card-meta"><span>${esc(item.brand)}</span><span>${esc(item.size)}</span></p>
        ${price(item)}
      </div>
    </article>`;
  }

  /** The main buying button: changes with the item's situation. */
  function buyButton(item, cls) {
    if (S.isMine(item.id)) return `<a class="btn ${cls || ''}" href="#/edit/${item.id}">Edit your listing</a>`;
    if (S.isSold(item.id)) return `<button type="button" class="btn ${cls || ''}" disabled>You bought this</button>`;
    if (S.inCart(item.id)) return `<a class="btn btn-done ${cls || ''}" href="#/cart" data-buy="${item.id}">${icon('check')}In your cart</a>`;
    return `<button type="button" class="btn ${cls || ''}" data-add="${item.id}" data-buy="${item.id}">Add to cart</button>`;
  }

  /* ---------- Messages ---------- */
  function toast(text, link) {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.madeAt = Date.now();
    el.innerHTML = `<span>${esc(text)}</span>${link ? `<a href="${link[1]}">${esc(link[0])}</a>` : ''}`;
    while (box.children.length > 1) box.firstElementChild.remove();
    box.append(el);
    setTimeout(() => el.classList.add('leaving'), 3600);
    setTimeout(() => el.remove(), 4000);
  }

  /* ---------- Dialogs (native <dialog>: focus trap and Esc built in) ---------- */
  const modal = document.getElementById('modal');
  function openModal(html, cls) {
    modal.className = 'modal ' + (cls || '');
    modal.innerHTML = html;
    if (!modal.open) modal.showModal();
  }
  function closeModal() { if (modal.open) modal.close(); }
  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('[data-close]') || e.target.closest('a')) closeModal();
  });

  function quickView(id) {
    const item = S.item(id);
    if (!item) return;
    openModal(`<div class="qv">
      <div class="qv-photo">${img(item, 0, '')}${item.verified ? badge : ''}</div>
      <div class="qv-text">
        <h2 id="modal-title">${esc(item.title)}</h2>
        ${price(item)}
        <dl class="facts">
          <div><dt>Brand</dt><dd>${esc(item.brand)}</dd></div>
          <div><dt>Size</dt><dd>${esc(item.size)}</dd></div>
          <div><dt>Condition</dt><dd>${esc(item.condition)}</dd></div>
          <div><dt>Ships from</dt><dd>${esc(item.area)}</dd></div>
        </dl>
        <div class="qv-actions">${buyButton(item)}<a class="btn btn-line" href="#/item/${item.id}">See full details</a></div>
      </div>
      <button type="button" class="icon-btn modal-close" data-close aria-label="Close">${icon('close')}</button>
    </div>`, 'modal-wide');
  }

  function confirmBox(title, text, action, onYes) {
    openModal(`<div class="confirm"><h2 id="modal-title">${esc(title)}</h2><p>${esc(text)}</p>
      <div class="confirm-actions"><button type="button" class="btn btn-line" data-close>Cancel</button>
      <button type="button" class="btn btn-danger" id="confirm-yes">${esc(action)}</button></div></div>`, 'modal-small');
    document.getElementById('confirm-yes').addEventListener('click', () => { closeModal(); onYes(); }, { once: true });
  }

  /* ---------- Forms ---------- */
  function setError(form, name, message) {
    const field = form.elements[name];
    const input = field && field.length && !field.options ? field[0] : field;
    const box = form.querySelector(`[data-error="${name}"]`);
    if (box) box.textContent = message || '';
    if (input && input.setAttribute) {
      if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    return !message;
  }
  /** checks: [[name, message or '']]. Shows every message and focuses the first problem. */
  function validate(form, checks) {
    let first = null;
    checks.forEach(([name, message]) => { if (!setError(form, name, message) && !first) first = name; });
    if (first) {
      const f = form.elements[first];
      const el = f && f.length && !f.options ? f[0] : f;
      if (el && el.focus) el.focus();
    }
    return !first;
  }
  const latinDigits = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  /** Accepts 01x xxxx xxxx, with or without +20. Returns the local form, or '' if invalid. */
  function phone(raw) {
    const d = latinDigits(raw).replace(/[^\d]/g, '').replace(/^(00)?20(?=1)/, '0');
    return /^01[0125]\d{8}$/.test(d) ? d : '';
  }

  D.ui = { esc, egp, off, reduced, icon, mark, loop, tickMark, badge, img, favButton, price, card, buyButton,
    toast, openModal, closeModal, quickView, confirmBox, setError, validate, phone, latinDigits };
})();
