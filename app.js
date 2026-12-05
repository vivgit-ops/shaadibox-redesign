(function () {
  'use strict';

  var CATALOG = Array.isArray(window.CATALOG) ? window.CATALOG : [];
  var WA_NUMBER = '9262905197';
  var fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  var state = { q: '', cat: 'All', sort: 'featured' };

  var els = {
    grid: document.getElementById('product-grid'),
    pills: document.getElementById('filter-pills'),
    search: document.getElementById('search-input'),
    sort: document.getElementById('sort-select'),
    count: document.getElementById('results-count'),
    statProducts: document.getElementById('stat-products'),
    statCats: document.getElementById('stat-cats'),
    collectionsGrid: document.getElementById('collections-grid'),
    footerCats: document.getElementById('footer-cats'),
    overlay: document.getElementById('modal-overlay'),
    close: document.getElementById('modal-close'),
    mainImg: document.getElementById('modal-main-img'),
    thumbs: document.getElementById('modal-thumbs'),
    mCat: document.getElementById('modal-cat'),
    mName: document.getElementById('modal-name'),
    mPrice: document.getElementById('modal-price'),
    mWa: document.getElementById('modal-wa'),
    mLink: document.getElementById('modal-link')
  };

  var WA_SVG = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function waLink(p) {
    var text = "Hi! I'm interested in: " + p.name + ' (' + fmt.format(p.price) + ') ' + p.url;
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
  }

  function discountPct(p) {
    return (p.regular && p.regular > p.price) ? Math.round((1 - p.price / p.regular) * 100) : 0;
  }

  function getCategories() {
    var map = new Map();
    CATALOG.forEach(function (p) {
      (p.categories || []).forEach(function (c) { map.set(c, (map.get(c) || 0) + 1); });
    });
    return Array.from(map.entries()).sort(function (a, b) { return b[1] - a[1]; });
  }

  function buildPills(cats) {
    var html = '<button type="button" class="pill active" data-cat="All">All <span class="cnt">' + CATALOG.length + '</span></button>';
    cats.forEach(function (c) {
      html += '<button type="button" class="pill" data-cat="' + escHtml(c[0]) + '">' + escHtml(c[0]) + ' <span class="cnt">' + c[1] + '</span></button>';
    });
    els.pills.innerHTML = html;
  }

  function matches(p) {
    if (state.cat !== 'All' && (p.categories || []).indexOf(state.cat) === -1) return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      var hay = (p.name + ' ' + p.slug + ' ' + (p.categories || []).join(' ')).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function sortList(list) {
    var arr = list.slice();
    if (state.sort === 'price-asc') arr.sort(function (a, b) { return a.price - b.price; });
    else if (state.sort === 'price-desc') arr.sort(function (a, b) { return b.price - a.price; });
    else if (state.sort === 'name') arr.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else if (state.sort === 'discount') arr.sort(function (a, b) { return discountPct(b) - discountPct(a); });
    return arr;
  }

  function cardHTML(p) {
    var imgs = p.images || [];
    var primary = imgs[0] ? imgs[0].src : '';
    var alt = imgs[1] ? imgs[1].src : '';
    var off = discountPct(p);
    var badges = '';
    if (off) badges += '<span class="badge badge-sale">-' + off + '%</span>';
    if (!p.inStock) badges += '<span class="badge badge-out">Sold Out</span>';
    var html = '<article class="card" data-id="' + p.id + '">' +
      '<div class="card-media' + (alt ? ' has-alt' : '') + '">' +
        (primary ? '<img class="primary" src="' + escHtml(primary) + '" alt="' + escHtml(p.name) + '" loading="lazy" onerror="this.classList.add(\'broken\')">' : '') +
        (alt ? '<img class="alt" src="' + escHtml(alt) + '" alt="" loading="lazy" onerror="this.classList.add(\'broken\')">' : '') +
        (badges ? '<div class="card-badges">' + badges + '</div>' : '') +
        '<div class="quick-view"><button type="button">Quick View</button></div>' +
      '</div>' +
      '<div class="card-body">' +
        '<p class="card-cat">' + escHtml((p.categories && p.categories[0]) || '') + '</p>' +
        '<h3 class="card-name">' + escHtml(p.name) + '</h3>' +
        '<div class="card-price">' +
          '<span class="price">' + fmt.format(p.price) + '</span>' +
          (off ? '<span class="price regular">' + fmt.format(p.regular) + '</span>' : '') +
          '<a class="wa-mini" href="' + waLink(p) + '" target="_blank" rel="noopener" aria-label="Order on WhatsApp">' + WA_SVG + '</a>' +
        '</div>' +
      '</div>' +
    '</article>';
    return html;
  }

  function renderGrid() {
    var sorted = sortList(CATALOG.filter(matches));
    if (!sorted.length) {
      els.grid.innerHTML = '<div class="empty-state"><h3>No pieces match</h3><p>Try a different filter or search term.</p><button type="button" class="btn btn-solid" id="reset-filters">Reset Filters</button></div>';
      var reset = document.getElementById('reset-filters');
      if (reset) reset.addEventListener('click', resetFilters);
    } else {
      els.grid.innerHTML = sorted.map(cardHTML).join('');
      var cards = els.grid.querySelectorAll('.card');
      for (var i = 0; i < cards.length; i++) {
        cards[i].style.animationDelay = Math.min(i * 25, 400) + 'ms';
      }
    }
    els.count.textContent = 'Showing ' + sorted.length + ' of ' + CATALOG.length + ' pieces';
    bindCardListeners();
  }

  function resetFilters() {
    state.q = ''; state.cat = 'All'; state.sort = 'featured';
    els.search.value = ''; els.sort.value = 'featured';
    var pills = els.pills.querySelectorAll('.pill');
    for (var i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('active', pills[i].getAttribute('data-cat') === 'All');
    }
    renderGrid();
  }

  function bindCardListeners() {
    var cards = els.grid.querySelectorAll('.card');
    Array.prototype.forEach.call(cards, function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        var p = CATALOG.find(function (x) { return String(x.id) === card.getAttribute('data-id'); });
        if (p) openModal(p);
      });
      var qv = card.querySelector('.quick-view button');
      if (qv) qv.addEventListener('click', function (e) {
        e.stopPropagation();
        var p = CATALOG.find(function (x) { return String(x.id) === card.getAttribute('data-id'); });
        if (p) openModal(p);
      });
    });
  }

  function openModal(p) {
    var imgs = p.images || [];
    els.mainImg.src = imgs[0] ? imgs[0].src : '';
    els.mainImg.alt = p.name;
    els.thumbs.innerHTML = '';
    imgs.forEach(function (im, idx) {
      var t = document.createElement('img');
      t.src = im.src;
      t.alt = '';
      if (idx === 0) t.className = 'active';
      t.addEventListener('click', function () {
        els.mainImg.src = im.src;
        var all = els.thumbs.querySelectorAll('img');
        for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
        t.classList.add('active');
      });
      els.thumbs.appendChild(t);
    });
    els.mCat.textContent = (p.categories || []).join(' • ');
    els.mName.textContent = p.name;
    var off = discountPct(p);
    els.mPrice.innerHTML = '<span class="price">' + fmt.format(p.price) + '</span>' +
      (off ? '<span class="price regular">' + fmt.format(p.regular) + '</span><span class="badge badge-sale">-' + off + '%</span>' : '') +
      (!p.inStock ? '<span class="badge badge-out">Sold Out</span>' : '');
    els.mWa.href = waLink(p);
    els.mLink.href = p.url;
    els.overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    els.close.focus();
  }

  function closeModal() {
    els.overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderCollections(cats) {
    var keys = ['Haldi Platters', 'Mehandi Tray', 'Engagement Ring Platter', 'Return Favours'];
    els.collectionsGrid.innerHTML = keys.map(function (key) {
      var p = null;
      for (var i = 0; i < CATALOG.length; i++) {
        var cand = CATALOG[i];
        if ((cand.categories || []).indexOf(key) !== -1 && cand.images && cand.images.length) { p = cand; break; }
      }
      var count = 'pieces';
      for (var j = 0; j < cats.length; j++) {
        if (cats[j][0] === key) { count = cats[j][1] + ' pieces'; break; }
      }
      var style = p ? ' style="background-image:url(\'' + escHtml(p.images[0].src) + '\')"' : '';
      return '<div class="col-card"' + style + ' data-cat="' + escHtml(key) + '" role="button" tabindex="0">' +
        '<div class="col-card-content"><h3>' + escHtml(key) + '</h3><span class="cnt">' + count + '</span></div></div>';
    }).join('');
    Array.prototype.forEach.call(els.collectionsGrid.querySelectorAll('.col-card'), function (card) {
      card.addEventListener('click', function () { jumpToCategory(card.getAttribute('data-cat')); });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jumpToCategory(card.getAttribute('data-cat')); }
      });
    });
  }

  function jumpToCategory(cat) {
    var pills = els.pills.querySelectorAll('.pill');
    for (var i = 0; i < pills.length; i++) {
      if (pills[i].getAttribute('data-cat') === cat) { pills[i].click(); break; }
    }
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  }

  function renderFooterCats(cats) {
    els.footerCats.innerHTML = cats.slice(0, 8).map(function (c) {
      return '<li><a href="#catalog" data-cat="' + escHtml(c[0]) + '">' + escHtml(c[0]) + '</a></li>';
    }).join('');
    Array.prototype.forEach.call(els.footerCats.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        jumpToCategory(a.getAttribute('data-cat'));
      });
    });
  }

  function observeReveal() {
    var sections = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(sections, function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -60px 0px' });
    Array.prototype.forEach.call(sections, function (el) { io.observe(el); });
  }

  function bindEvents() {
    els.search.addEventListener('input', function (e) { state.q = e.target.value.trim(); renderGrid(); });
    els.sort.addEventListener('change', function (e) { state.sort = e.target.value; renderGrid(); });
    els.pills.addEventListener('click', function (e) {
      var btn = e.target.closest('.pill');
      if (!btn) return;
      state.cat = btn.getAttribute('data-cat');
      var pills = els.pills.querySelectorAll('.pill');
      for (var i = 0; i < pills.length; i++) pills[i].classList.toggle('active', pills[i] === btn);
      renderGrid();
    });
    els.close.addEventListener('click', closeModal);
    els.overlay.addEventListener('click', function (e) { if (e.target === els.overlay) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.overlay.classList.contains('open')) closeModal();
    });
  }

  function init() {
    if (!CATALOG.length) {
      els.count.textContent = 'Catalogue data missing — please refresh the page.';
      return;
    }
    els.statProducts.textContent = CATALOG.length + '+';
    var cats = getCategories();
    els.statCats.textContent = cats.length + '+';
    buildPills(cats);
    renderCollections(cats);
    renderFooterCats(cats);
    bindEvents();
    renderGrid();
    observeReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();