/* Dawara: the sell form (also used for editing a listing). */
(function () {
  'use strict';
  const D = window.Dawara;
  const S = D.store;
  const { esc, egp, icon, card, setError, validate, toast } = D.ui;
  const MAX_PHOTOS = 5;
  const STEPS = ['Photos', 'Details', 'Price', 'Listing type'];

  const blank = () => ({ step: 0, photos: [], title: '', brand: '', dept: '', designer: false, size: '', condition: '',
    m1: '', m2: '', desc: '', area: '', price: '', retail: '', verified: false, boost: false });

  /** Shrinks a photo in the browser so it loads fast and fits in storage. */
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image();
      im.src = url;
      await im.decode();
      const scale = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * scale));
      c.height = Math.max(1, Math.round(im.naturalHeight * scale));
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(im, 0, 0, c.width, c.height);
      return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('empty')), 'image/jpeg', 0.86));
    } finally { URL.revokeObjectURL(url); }
  }

  const amount = v => {
    const n = Number(D.ui.latinDigits(v).replace(/[,\s]/g, ''));
    return Number.isFinite(n) ? Math.round(n) : 0;
  };

  function toItem(d, id) {
    return {
      id, title: d.title.trim() || 'Your item', brand: d.brand.trim() || 'Unbranded', dept: d.dept || 'women', designer: d.designer,
      type: '', size: d.size || 'Size', condition: d.condition, desc: d.desc.trim(), area: d.area,
      measurements: { Width: d.m1 ? amount(d.m1) + ' cm' : '', Length: d.m2 ? amount(d.m2) + ' cm' : '' },
      price: amount(d.price), retail: amount(d.retail), verified: d.verified, boost: d.boost ? 1 : 0,
      photos: d.photos, alt: d.title.trim() + ', photographed by the seller'
    };
  }
  const num = s => (String(s || '').match(/\d+/) || [''])[0];
  const fromItem = i => Object.assign(blank(), {
    photos: i.photos.slice(), title: i.title, brand: i.brand === 'Unbranded' ? '' : i.brand, dept: i.dept, designer: i.designer,
    size: i.size, condition: i.condition, m1: num(i.measurements.Width), m2: num(i.measurements.Length), desc: i.desc,
    area: i.area, price: String(i.price), retail: String(i.retail), verified: i.verified, boost: !!i.boost
  });

  function sellPage(editing) {
    const d = editing ? fromItem(editing) : (S.state.draft || blank());
    const keep = () => { if (!editing) { S.state.draft = d; S.save('draft'); } };
    return {
      title: (editing ? 'Edit your listing' : 'Sell your clothes') + ' | Dawara',
      html: `<section class="wrap page sell">
        <h1 class="h-xxl">${editing ? 'Edit your listing' : 'Sell your clothes'}</h1>
        <ol class="progress" id="progress"></ol>
        <div class="split">
          <form class="form" id="sell" novalidate></form>
          <aside class="sell-aside">
            <div class="panel earn" id="earn"></div>
            <div class="preview"><h2 class="h-s">How buyers will see it</h2><div id="preview"></div></div>
          </aside>
        </div></section>`,
      mount(root) {
        const form = root.querySelector('#sell');
        const opts = (list, cur, first) => `<option value="">${first}</option>` + list.map(v => {
          const [val, label] = Array.isArray(v) ? v : [v, v];
          return `<option value="${esc(val)}"${val === cur ? ' selected' : ''}>${esc(label)}</option>`;
        }).join('');
        const text = (name, label, attrs, hint) => `<label class="field"><span>${label}</span><input name="${name}" value="${esc(d[name])}" aria-describedby="e-${name}" ${attrs || ''}>${hint ? `<small class="hint">${hint}</small>` : ''}<small class="error" id="e-${name}" data-error="${name}"></small></label>`;
        const pick = (name, label, inner) => `<label class="field"><span>${label}</span><select name="${name}" aria-describedby="e-${name}">${inner}</select><small class="error" id="e-${name}" data-error="${name}"></small></label>`;

        const views = [
          () => `<h2 class="h-l" tabindex="-1">Add your photos</h2><p>Up to ${MAX_PHOTOS}. Natural light and a plain background work best.</p>
            <label class="drop" id="drop"><input type="file" name="files" id="files" accept="image/*" multiple aria-describedby="e-files">${icon('camera')}
              <strong>${matchMedia('(pointer: coarse)').matches ? 'Choose photos from your phone' : 'Drop photos here, or choose from your computer'}</strong><span>JPG, PNG or WebP</span></label>
            <small class="error" id="e-files" data-error="files" role="alert"></small><ul class="shots" id="shots"></ul>`,
          () => `<h2 class="h-l" tabindex="-1">Describe the item</h2>
            ${text('title', 'Title', 'maxlength="60" placeholder="Blue denim jacket"')}
            <div class="two">${pick('dept', 'Category', opts(D.CATEGORIES.slice(0, 3), d.dept, 'Choose a category'))}
            ${text('brand', 'Brand (optional)', 'maxlength="40"')}
            ${pick('size', 'Size', '<option value="">Choose a size</option>' + D.SIZES.map(([g, l]) => `<optgroup label="${g}">${l.map(s => `<option${s === d.size ? ' selected' : ''}>${s}</option>`).join('')}</optgroup>`).join(''))}
            ${pick('condition', 'Condition', opts(D.CONDITIONS, d.condition, 'Choose a condition'))}
            ${text('m1', 'Width in cm (optional)', 'inputmode="numeric" maxlength="4"')}
            ${text('m2', 'Length in cm (optional)', 'inputmode="numeric" maxlength="4"')}</div>
            <label class="check"><input type="checkbox" name="designer"${d.designer ? ' checked' : ''}><span>This is a designer piece</span></label>
            <label class="field"><span>Description</span><textarea name="desc" rows="4" maxlength="600" aria-describedby="e-desc" placeholder="Fabric, fit, and anything a buyer should know, such as marks or repairs.">${esc(d.desc)}</textarea><small class="error" id="e-desc" data-error="desc"></small></label>
            ${pick('area', 'Where it ships from', opts(D.AREAS, d.area, 'Choose your area'))}`,
          () => `<h2 class="h-l" tabindex="-1">Set your price</h2>
            <div class="two">${text('retail', 'Original retail price (EGP)', 'inputmode="numeric" maxlength="7" placeholder="1200"')}
            ${text('price', 'Your price (EGP)', 'inputmode="numeric" maxlength="7" placeholder="350"')}</div><p class="tip" id="tip"></p>`,
          () => `<h2 class="h-l" tabindex="-1">Choose a listing type</h2>
            <div class="radios">
              <label class="radio"><input type="radio" name="verified" value=""${d.verified ? '' : ' checked'}><span class="radio-dot" aria-hidden="true"></span><span><strong>Standard</strong><small>You photograph and describe the item yourself.</small></span><b>Free</b></label>
              <label class="radio"><input type="radio" name="verified" value="1"${d.verified ? ' checked' : ''}><span class="radio-dot" aria-hidden="true"></span><span><strong>Dawara Verified</strong><small>We pick up, inspect, steam-clean and re-photograph the item. Buyers get 3-day returns and see the Verified badge.</small></span><b>${egp(D.FEES.verified)}</b></label>
            </div>
            <label class="check"><input type="checkbox" name="boost"${d.boost ? ' checked' : ''}><span>Add a featured boost for ${egp(D.FEES.boost)}, to put your item at the front of the shop</span></label>`
        ];

        const checks = [
          () => [['files', d.photos.length ? '' : 'Add at least one photo so buyers can see your item.']],
          () => [['title', d.title.trim().length < 3 ? 'Give your item a short title.' : ''], ['dept', d.dept ? '' : 'Choose a category.'],
            ['size', d.size ? '' : 'Choose a size.'], ['condition', d.condition ? '' : 'Choose a condition.'],
            ['m1', d.m1 && !(amount(d.m1) > 0) ? 'Enter a number, like 52.' : ''], ['m2', d.m2 && !(amount(d.m2) > 0) ? 'Enter a number, like 64.' : ''],
            ['desc', d.desc.trim().length < 10 ? 'Add a sentence or two about the item.' : ''], ['area', d.area ? '' : 'Choose where the item ships from.']],
          () => {
            const p = amount(d.price), r = amount(d.retail);
            const least = Math.ceil((D.FEES.verified + D.FEES.boost + 1) / (1 - D.FEES.commission));
            return [['retail', r > 0 ? '' : 'Enter what the item cost new.'],
              ['price', !(p > 0) ? 'Enter your price.' : p >= r && r > 0 ? 'Your price should be lower than the original price.' : p < least ? `Set a price of at least ${egp(least)}, so fees never cost more than you earn.` : '']];
          },
          () => []
        ];

        function side() {
          const p = amount(d.price);
          const e = S.earnings(p, d.verified, d.boost);
          const minus = n => n ? '−' + egp(n) : egp(0);
          root.querySelector('#earn').innerHTML = `<h2 class="h-m">Your earnings</h2><dl class="sum">
            <div><dt>Your price</dt><dd>${egp(p)}</dd></div>
            <div><dt>Commission (15%)</dt><dd>${minus(e.commission)}</dd></div>
            <div><dt>Verified fee</dt><dd>${minus(e.fee)}</dd></div>
            ${d.boost ? `<div><dt>Featured boost</dt><dd>${minus(e.extra)}</dd></div>` : ''}
            <div class="sum-total"><dt>You receive</dt><dd id="receive">${p ? egp(e.receive) : egp(0)}</dd></div></dl>
            <p class="note">Commission is paid only when your item sells.</p>`;
          const item = toItem(d, -1);
          root.querySelector('#preview').innerHTML = card(item, { static: true });
          const box = root.querySelector('#preview .card');
          if (!d.photos.length) { box.querySelector('img').remove(); box.querySelector('.card-photo').insertAdjacentHTML('afterbegin', `<span class="no-photo">${icon('camera')}Your photo</span>`); }
          if (!item.price || !item.retail || item.price >= item.retail) box.querySelector('.price').innerHTML = `<span class="price-now">${item.price ? egp(item.price) : 'Your price'}</span>`;
          const tip = root.querySelector('#tip');
          if (tip) {
            const r = amount(d.retail);
            tip.textContent = r ? `Dawara pieces sell at 50–80% below retail. For this item, that’s ${egp(r * 0.2)} to ${egp(r * 0.5)}.` : 'Dawara pieces sell at 50–80% below retail.';
          }
        }
        function shots() {
          const box = form.querySelector('#shots');
          if (!box) return;
          box.innerHTML = d.photos.map((p, n) => `<li><img src="${esc(S.photos.url(p))}" alt="Your photo ${n + 1}">
            ${n === 0 ? '<span class="cover">Cover</span>' : `<button type="button" class="make-cover" data-cover="${n}">Make cover</button>`}
            <button type="button" class="icon-btn shot-x" data-drop-photo="${n}" aria-label="Remove photo ${n + 1}">${icon('close')}</button></li>`).join('');
        }
        async function addFiles(files) {
          const list = [...files];
          if (!list.length) return;
          const notes = [];
          let unsaved = false;
          form.querySelector('#drop').classList.add('busy');
          for (const f of list) {
            if (d.photos.length >= MAX_PHOTOS) { notes.push(`You can add up to ${MAX_PHOTOS} photos. The rest were left out.`); break; }
            try {
              const { ref, saved } = await S.photos.add(await shrink(f));
              d.photos.push(ref);
              if (!saved) unsaved = true;
            } catch (e) { notes.push(`“${f.name}” couldn’t be opened as a photo. Use JPG, PNG or WebP.`); }
          }
          if (unsaved) notes.push('Your browser isn’t saving photos, so they’ll disappear when you close this page.');
          keep(); side();
          const drop = form.querySelector('#drop');
          if (drop) { drop.classList.remove('busy'); shots(); setError(form, 'files', notes.join(' ')); }
        }

        function render(focus) {
          root.querySelector('#progress').innerHTML = STEPS.map((s, n) => `<li class="${n < d.step ? 'done' : ''}" ${n === d.step ? 'aria-current="step"' : ''}>
            ${n < d.step ? `<button type="button" data-go="${n}">${s}</button>` : `<span>${s}</span>`}</li>`).join('');
          const last = d.step === STEPS.length - 1;
          form.innerHTML = `<div class="step">${views[d.step]()}</div><div class="form-nav">
            ${d.step ? '<button type="button" class="btn btn-line" data-back>Back</button>' : ''}
            <button class="btn">${last ? (editing ? 'Save changes' : 'Post listing') : 'Continue'}</button></div>`;
          shots(); side();
          if (focus) {
            form.querySelector('h2').focus({ preventScroll: true });
            const top = root.querySelector('#progress').getBoundingClientRect().top + scrollY - 110;
            if (scrollY > top) scrollTo(0, top);
          }
        }
        function go(n) { d.step = n; keep(); render(true); }

        form.addEventListener('input', e => {
          const el = e.target;
          if (el.name === 'files' || !(el.name in d)) return;
          d[el.name] = el.name === 'verified' ? el.value === '1' : el.type === 'checkbox' ? el.checked : el.value;
          setError(form, el.name, ''); keep(); side();
        });
        form.addEventListener('change', e => { if (e.target.name === 'files') { addFiles(e.target.files); e.target.value = ''; } });
        form.addEventListener('click', e => {
          const cover = e.target.closest('[data-cover]'), gone = e.target.closest('[data-drop-photo]');
          if (cover) { d.photos.unshift(d.photos.splice(cover.dataset.cover, 1)[0]); keep(); shots(); side(); }
          if (gone) { d.photos.splice(gone.dataset.dropPhoto, 1); keep(); shots(); side(); form.querySelector('#files').focus(); }
          if (e.target.closest('[data-back]')) go(d.step - 1);
        });
        root.querySelector('#progress').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(Number(b.dataset.go)); });
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(type => form.addEventListener(type, e => {
          const drop = form.querySelector('#drop');
          if (!drop) return;
          e.preventDefault();
          drop.classList.toggle('over', type === 'dragenter' || type === 'dragover');
          if (type === 'drop') addFiles(e.dataTransfer.files);
        }));
        form.addEventListener('submit', e => {
          e.preventDefault();
          if (!validate(form, checks[d.step]())) return;
          if (d.step < STEPS.length - 1) return go(d.step + 1);
          // The draft may have been changed in another tab, so check every step before posting.
          const bad = checks.findIndex(c => c().some(x => x[1]));
          if (bad >= 0) { go(bad); validate(form, checks[bad]()); return; }
          const item = toItem(d, editing ? editing.id : S.nextListingId());
          item.listed = editing ? editing.listed : Date.now();
          if (!S.saveListing(item)) toast('Your browser isn’t saving data, so this listing will disappear when you close the page.');
          if (!editing) { S.state.draft = null; S.save('draft'); }
          location.replace(editing ? '#/item/' + item.id : '#/posted/' + item.id);
          if (editing) toast('Changes saved');
        });
        render(false);
      }
    };
  }

  D.pages.sell = () => sellPage(null);
  D.pages.edit = id => {
    const item = S.item(id);
    if (!item || !S.isMine(item.id)) return D.pages.notFound('This isn’t one of your listings', 'You can edit items that you posted yourself.');
    return sellPage(item);
  };
  D.pages.posted = id => {
    const item = S.item(id);
    if (!item || !S.isMine(item.id)) return D.pages.notFound();
    return {
      title: 'Your item is live | Dawara',
      html: `<section class="wrap page thanks fresh">${D.ui.tickMark}<h1 class="h-xxl">Your item is live</h1>
        <p class="lead">Buyers can see it in the shop now.</p>
        ${item.verified ? '<p class="note measure">In the real service the Verified badge appears after we’ve collected and checked the item. In this demo it appears straight away.</p>' : ''}
        <div class="posted-card">${card(item)}</div>
        <div class="btn-row center"><a class="btn" href="#/shop">See it in the shop</a><a class="btn btn-line" href="#/sell">Sell another item</a></div></section>`
    };
  };
})();
