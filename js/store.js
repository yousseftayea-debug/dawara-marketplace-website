/* Dawara: saved data.
   Small records live in localStorage. Uploaded photos live in IndexedDB. */
(function () {
  'use strict';
  const D = window.Dawara;
  const PREFIX = 'dawara.v1.';

  D.FEES = { commission: 0.15, verified: 50, boost: 20, delivery: 45 };
  D.AREAS = ['Nasr City', 'Heliopolis', 'Maadi', 'New Cairo', 'Zamalek', 'Dokki', 'Mohandessin',
    'Faisal', 'Haram', '6th of October', 'Sheikh Zayed'];
  D.CATEGORIES = [['women', 'Women'], ['men', 'Men'], ['kids', 'Kids'], ['designer', 'Designer']];
  D.CONDITIONS = ['New with tags', 'Like new', 'Very good', 'Good'];
  D.STATUSES = ['Placed', 'Confirmed', 'Out for delivery', 'Delivered'];
  D.PAYMENTS = [
    ['cash', 'Cash on delivery', 'Pay the courier in cash when your order arrives.'],
    ['wallet', 'Mobile wallet', 'Pay from your mobile wallet when your order arrives.'],
    ['card', 'Card on delivery', 'Pay by card on the courier’s machine. We never ask for card details here.']
  ];
  D.SIZES = [
    ['Clothing', ['XS', 'S', 'M', 'L', 'XL', 'XXL']],
    ['Waist', ['W26', 'W28', 'W30', 'W32', 'W34', 'W36']],
    ['Shoes', ['EU 36', 'EU 37', 'EU 38', 'EU 39', 'EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44', 'EU 45']],
    ['Kids', ['0–1 years', '2–3 years', '4–5 years', '6–7 years', '8–9 years', '10–12 years']],
    ['Other', ['One size']]
  ];

  /* ---------- localStorage, with an in-memory fallback ---------- */
  const memory = {};
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return key in memory ? memory[key] : fallback;
    }
  }
  function write(key, value) {
    memory[key] = value;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  const state = {
    cart: read('cart', []),
    favs: read('favs', []),
    listings: read('listings', []),
    orders: read('orders', []),
    profile: read('profile', null),
    draft: read('draft', null)
  };
  function save(key) { return write(key, state[key]); }

  /* ---------- IndexedDB photos ---------- */
  const urls = new Map(); // photo id -> object URL, so pages can render synchronously
  let dbPromise = null;
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open('dawara', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('photos');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }
  async function tx(mode, run) {
    const conn = await db();
    return new Promise((resolve, reject) => {
      const t = conn.transaction('photos', mode);
      const out = run(t.objectStore('photos'));
      t.oncomplete = () => resolve(out && out.result);
      t.onerror = t.onabort = () => reject(t.error);
    });
  }

  const photos = {
    /** Turns a stored reference into a usable src. Sample items use plain file paths. */
    url(ref) {
      if (!ref) return 'images/missing.svg';
      if (!ref.startsWith('idb:')) return ref;
      return urls.get(ref) || 'images/missing.svg';
    },
    /** Saves a blob. Resolves to { ref, saved }; saved is false if the browser refused storage. */
    async add(blob) {
      const ref = 'idb:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      urls.set(ref, URL.createObjectURL(blob));
      try { await tx('readwrite', s => s.put(blob, ref)); return { ref, saved: true }; }
      catch (e) { return { ref, saved: false }; }
    },
    /** Loads every photo in use and removes any that no listing or draft refers to. */
    async init() {
      const used = new Set(state.listings.flatMap(l => l.photos).concat(state.draft ? state.draft.photos : []));
      try {
        const keys = await tx('readonly', s => s.getAllKeys());
        const blobs = await tx('readonly', s => s.getAll());
        const orphans = [];
        keys.forEach((k, i) => {
          if (used.has(k)) urls.set(k, URL.createObjectURL(blobs[i])); else orphans.push(k);
        });
        if (orphans.length) await tx('readwrite', s => { orphans.forEach(k => s.delete(k)); });
      } catch (e) { /* storage unavailable: uploads still work until the page closes */ }
    },
    async clear() {
      try { await tx('readwrite', s => s.clear()); } catch (e) { /* nothing stored */ }
      urls.clear();
    }
  };

  /* ---------- Items ---------- */
  function soldIds() { return new Set(state.orders.flatMap(o => o.items.map(i => i.id))); }

  const store = {
    state, save, photos,
    /** Every listing still for sale: the user's own first, then samples. */
    items() {
      const sold = soldIds();
      return state.listings.concat(D.ITEMS).filter(i => !sold.has(i.id));
    },
    item(id) { return state.listings.concat(D.ITEMS).find(i => String(i.id) === String(id)); },
    isSold(id) { return soldIds().has(id); },
    isMine(id) { return state.listings.some(l => l.id === id); },

    inCart(id) { return state.cart.includes(id); },
    addToCart(id) { if (!store.inCart(id)) { state.cart.push(id); save('cart'); } },
    removeFromCart(id) { state.cart = state.cart.filter(x => x !== id); save('cart'); },
    cartItems() { return state.cart.map(store.item).filter(i => i && !store.isSold(i.id)); },

    isFav(id) { return state.favs.includes(id); },
    toggleFav(id) {
      const on = !store.isFav(id);
      state.favs = on ? [id].concat(state.favs) : state.favs.filter(x => x !== id);
      save('favs');
      return on;
    },
    favItems() { return state.favs.map(store.item).filter(Boolean); },

    totals(items) {
      const subtotal = items.reduce((n, i) => n + i.price, 0);
      const retail = items.reduce((n, i) => n + i.retail, 0);
      const delivery = items.length ? D.FEES.delivery : 0;
      return { subtotal, delivery, total: subtotal + delivery, saving: retail - subtotal };
    },

    placeOrder(details) {
      const items = store.cartItems();
      const used = new Set(state.orders.map(o => o.no));
      let no;
      do { no = 'DW-' + (1000 + Math.floor(Math.random() * 9000)); } while (used.has(no));
      const order = Object.assign({
        no, placed: Date.now(), status: 0,
        items: items.map(i => ({ id: i.id, title: i.title, size: i.size, price: i.price, retail: i.retail, photo: i.photos[0], alt: i.alt }))
      }, store.totals(items), details);
      state.orders.unshift(order); save('orders');
      state.cart = []; save('cart');
      if (!state.profile) { state.profile = { name: details.name }; save('profile'); }
      return order;
    },
    order(no) { return state.orders.find(o => o.no === no); },
    advance(no) {
      const o = store.order(no);
      if (o && o.status < D.STATUSES.length - 1) { o.status++; save('orders'); }
      return o;
    },

    nextListingId() { return state.listings.reduce((m, l) => Math.max(m, l.id), 100) + 1; },
    saveListing(listing) {
      const at = state.listings.findIndex(l => l.id === listing.id);
      if (at >= 0) state.listings[at] = listing; else state.listings.unshift(listing);
      return save('listings');
    },
    deleteListing(id) {
      state.listings = state.listings.filter(l => l.id !== id); save('listings');
      state.favs = state.favs.filter(x => x !== id); save('favs');
    },

    earnings(price, verified, boost) {
      const commission = Math.round(price * D.FEES.commission);
      const fee = verified ? D.FEES.verified : 0;
      const extra = boost ? D.FEES.boost : 0;
      return { commission, fee, extra, receive: price - commission - fee - extra };
    },

    async reset() {
      Object.assign(state, { cart: [], favs: [], listings: [], orders: [], profile: null, draft: null });
      ['cart', 'favs', 'listings', 'orders', 'profile', 'draft'].forEach(save);
      await photos.clear();
    }
  };
  D.store = store;
})();
