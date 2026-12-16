// ==UserScript==
// @name        IMDb Altyazı, Torrent
// @author      Hasan KÖROĞLU
// @namespace   hasankoroglu.com
// @description IMDb film/dizi sayfasına Türkçe Altyazı, OpenSubtitles ve 1337x linkleri ekler, özeti Türkçeye çevirir, reklamları gizler.
// @match       https://www.imdb.com/*
// @version     6.2
// @grant       GM_xmlhttpRequest
// @connect     translate.googleapis.com
// @connect     clients5.google.com
// @run-at      document-start
// @downloadURL https://raw.githubusercontent.com/hasankoroglu/scripts/main/imdb.user.js
// @updateURL   https://raw.githubusercontent.com/hasankoroglu/scripts/main/imdb.user.js
// ==/UserScript==

(function () {
  'use strict';

  const CONTAINER_ID = 'hk-imdb-links';
  const PLOT_BTN_ID = 'hk-plot-translate';
  const PLOT_TR_ID = 'hk-plot-tr';

  // Ana başlık sayfası: /title/tt123/ veya dil önekli /tr/title/tt123/
  // (/reviews, /fullcredits vb. alt sayfalar eşleşmez)
  const TITLE_PAGE_RE = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?title\/(tt\d+)\/?$/i;

  // ---------------------------------------------------------------------------
  // Reklam gizleme: elemanları silmek yerine CSS ile gizliyoruz. Böylece React
  // yeniden çizdiğinde gelen elemanlar da gizli kalıyor, hydration bozulmuyor.
  // ---------------------------------------------------------------------------
  const HIDE_SELECTORS = [
    '.nas-slot',
    '#inline40_wrapper',
    '.cornerstone_slot',
    '.imdb-editorial-single',
    '#social-share-widget',
    '[id^="taboola"]',
    '[class^="Banner"]',
    '[class*="ProLink"]',
    '[class^="IMDbPro"]',
    '.navbar__imdbpro',
    '[class^="Root__Separator"]',
    '.imdb-footer',
  ];

  const CSS = `
    ${HIDE_SELECTORS.join(',\n    ')} { display: none !important; }

    #${CONTAINER_ID} {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin: 6px 0 10px;
    }
    #${CONTAINER_ID} a { display: inline-flex; line-height: 0; }
    #${CONTAINER_ID} img { width: 16px; height: 16px; }

    #${PLOT_BTN_ID} {
      display: inline-flex;
      vertical-align: middle;
      margin-left: 6px;
      padding: 0;
      border: 0;
      background: none;
      cursor: pointer;
      line-height: 0;
    }
    #${PLOT_BTN_ID} svg { width: 18px; height: 18px; }
    #${PLOT_TR_ID} {
      margin: 8px 0 12px;
      padding-left: 10px;
      border-left: 3px solid #4285f4;
      opacity: .9;
    }
  `;

  function injectStyle() {
    if (document.getElementById(CONTAINER_ID + '-style')) return;
    const style = document.createElement('style');
    style.id = CONTAINER_ID + '-style';
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // Film bilgisi
  // ---------------------------------------------------------------------------
  function readJsonLd(imdbId) {
    for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const data = JSON.parse(s.textContent);
        // Sayfa içi geçişlerde (SPA) eski filmin verisi kalmış olabilir.
        if (data && typeof data.url === 'string' && data.url.includes(imdbId)) {
          return data;
        }
      } catch (e) { /* geçersiz JSON, atla */ }
    }
    return null;
  }

  function getMovieInfo(imdbId) {
    const ld = readJsonLd(imdbId);
    const h1 = document.querySelector('h1[data-testid="hero__pageTitle"]');

    // alternateName = orijinal ad (IMDb arayüzü başka dildeyse name yerelleşmiş olur)
    let title = ld && (ld.alternateName || ld.name);
    if (!title && h1) title = h1.textContent;
    title = decodeEntities((title || '').trim());

    let year = '';
    if (ld && ld.datePublished) {
      year = String(ld.datePublished).slice(0, 4);
    } else {
      // "Film (2010) - IMDb" veya "Dizi (TV Series 2008–2013) - IMDb": ilk yılı al
      const m = document.title.match(/\((?:[^()]*?)(\d{4})/);
      if (m) year = m[1];
    }

    return { title, year };
  }

  // JSON-LD'de &apos; / &amp; gibi HTML entity'leri gelebiliyor.
  function decodeEntities(str) {
    const t = document.createElement('textarea');
    t.innerHTML = str;
    return t.value;
  }

  // ---------------------------------------------------------------------------
  // Siteler
  // ---------------------------------------------------------------------------
  function buildSites(imdbId, info) {
    const num = imdbId.replace(/^tt/, '');
    const q = encodeURIComponent([info.title, info.year].filter(Boolean).join(' '));

    return [
      {
        title: 'TurkceAltyazi.org',
        href: `https://turkcealtyazi.org/mov/${num}/`,
        icon: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAxlBMVEXs5uDYmFjej0LYlVTs5Nzaq376fAD7fQDapXLdoWbxgRTmlkvpizPsiCfqgyHnlUnnlEb3ewDfoGLnk0X////pwJzptYbcoG327+n38e7udgLv2snveQfotYbppWfkhSz7+ff28e7tdgLnk0Tnn1zppmf5fADpxqjugRfquo/vfQ/qjDPnsYD2egDtegvoxqnmupTvegncoWjjuZXu39Xu39TlsIDarYL4ewD1eQD5ewDaqXjw7Ojao27eoGLao2zu6eT///+9dV4WAAAAQXRSTlMcpbuoIX79/YqW/f39/f39/f2a/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/ZT9/f39e/39/YYUjpqQGHUulP4AAAABYktHRBSS38k1AAAAB3RJTUUH4gEfDA8XrxMePAAAAIlJREFUGNOdzdcOAkEIQFFsoI51xV7Wuvbeu///VcJo4jx7Hwg5IQEgFHaKRCGG5IRxSCSNSaWNlMmaXN4Dr8BcLLFUrnC1ZqHeaCq0/HanK9DjPloYBEN7MRpP6AM0nc0FSN58QVYF+gH9DbhYKqzWFjZEwXan7Q+ocJR5OtsucnyF2/3h9Hy9Acj/Ff/423BoAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDE4LTAxLTMxVDEyOjE1OjIzLTA3OjAwC521fwAAACV0RVh0ZGF0ZTptb2RpZnkAMjAxOC0wMS0zMVQxMjoxNToyMy0wNzowMHrADcMAAAAASUVORK5CYII=',
      },
      {
        title: 'OpenSubtitles.org',
        href: `https://www.opensubtitles.org/en/search/sublanguageid-tur/imdbid-${num}/`,
        icon: 'data:image/x-icon;base64,AAABAAEAEBAAAAEAGABoAwAAFgAAACgAAAAQAAAAIAAAAAEAGAAAAAAAAAAAAEgAAABIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAAAAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACqqqr///////+qqqoAAAAAAADMzMzu7u7///////9VVVUAAAAAAAAAAAAAAAB3d3eZmZkAAAAAAACZmZmIiIgAAACIiIgAAAAAAABERETd3d0AAAAAAAAAAAAAAADu7u4REREAAAAAAAARERHu7u4AAABERET////////d3d0zMzMAAAAAAAAAAAAAAADd3d0iIiIAAAAAAAARERHd3d0AAADd3d1EREQAAAAAAAAAAAAAAAAAAAAAAAAAAAB3d3eZmZkAAAAAAACqqqp3d3cAAADMzMxEREQAAAARERHd3d0AAAAAAAAAAAAAAAAAAACZmZn///////+qqqoAAAAAAAAiIiLu7u7////////u7u4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAAAAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAD///////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      },
      {
        title: '1337x',
        href: `https://1337x.to/search/${q}/1/`,
        icon: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAB/ElEQVQ4jc2QzW/ScBjHf8JGaetpcQcjcthmgrqZEWIFWlo6M5niBoH4MhIyHIjxhQQlnMXEg/4hetB49ODJiwcPZp0RA9K1/ZUCbSHeTNxi5uPFedkLnozP9ZvP53meL0L/zRhXfWm7GFy3i2HJLLJ1vHyqspPhzGnRLsfe25X4er+61OxlzzzeJWjFvRPG8vQnM89ArxCE7kpANa54jtUQcvQKoZeDyiUYVBehfz+2raUnk3tesbHkWTBXZjetPAPWzRAY13wlNXWCN++K3/sPLsKgughGganVEHLs98mh7nXf814uAN3Vs9DJBdqdVeajVToP/UocenfEOk6dPHpgF0rCM2Nkpr92cgGwiiyYtwWwyzGw7ok/tMTxG39VqJ6eeGLmz4F1iwO7NAdmngE8P/buLUIjQ+EaQg4jM/PMLAShm52FTtILukiDyo421/xofKhAvTA2rye9W/rCEcBRCnCEgPbcYdBFGjSBenQgLE8hQhepNxpPAOYJUHmXpPDEa12kfwvIthxGk/sKWqwzhQVyG0cp0AQSvoSdWTmE/Krg/oYFErBIQ4tzPX2BkHMX/DmEpmTO1diBVZ5orPnReA0hxwZHvMJRClTeDUqE+NkMOxN7btcEStIEUtIEd11mR8t/Mo64rETcHxTOJeEo3ZDDIw+HlvnP5heCh+ZBZ0Cl7QAAAABJRU5ErkJggg==',
      },
    ];
  }

  // ---------------------------------------------------------------------------
  // Linkleri ekleme (DOM'a ekleme sırasında observer tekrar tetiklenir; anahtar
  // aynı kaldığı için ikinci turda hiçbir şey yapılmaz, döngü oluşmaz.)
  // ---------------------------------------------------------------------------
  function renderLinks(imdbId, info, key, h1) {
    const old = document.getElementById(CONTAINER_ID);
    if (old) old.remove();

    const container = document.createElement('div');
    container.id = CONTAINER_ID;
    container.dataset.key = key;

    for (const site of buildSites(imdbId, info)) {
      const a = document.createElement('a');
      a.href = site.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.title = site.title;

      const img = document.createElement('img');
      img.src = site.icon;
      img.alt = site.title;

      a.appendChild(img);
      container.appendChild(a);
    }

    h1.insertAdjacentElement('afterend', container);
  }

  // IMDb bir React (Next.js) uygulaması: sayfa hydration sırasında yeniden
  // çizilebiliyor, ayrıca filmler arası geçiş sayfa yenilenmeden olabiliyor.
  // Bu yüzden DOM'u izleyip linklerin doğru filme ait olarak yerinde durduğundan
  // emin oluyoruz; eksik veya eskiyse yeniden ekliyoruz.
  function ensureAll() {
    const m = location.pathname.match(TITLE_PAGE_RE);

    if (!m) {
      for (const id of [CONTAINER_ID, PLOT_BTN_ID, PLOT_TR_ID]) {
        const el = document.getElementById(id);
        if (el) el.remove();
      }
      return;
    }

    ensureLinks(m[1]);
    ensurePlotTranslation(m[1]);
  }

  function ensureLinks(imdbId) {
    const existing = document.getElementById(CONTAINER_ID);
    const h1 = document.querySelector('h1[data-testid="hero__pageTitle"]');
    if (!h1) return;

    // Başlık/yıl geç yüklenebilir veya SPA geçişinde eski kalmış olabilir;
    // anahtar değişince linkler yeniden oluşturulur.
    const info = getMovieInfo(imdbId);
    const key = [imdbId, info.title, info.year].join('|');

    if (existing && existing.dataset.key === key && existing.previousElementSibling === h1) {
      return;
    }
    renderLinks(imdbId, info, key, h1);
  }

  let scheduled = false;
  function scheduleEnsure() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      ensureAll();
    });
  }

  // ---------------------------------------------------------------------------
  // Özet çevirisi
  // ---------------------------------------------------------------------------

  // imdbId -> { state: 'loading' | 'done' | 'error', text, visible }
  // React özeti yeniden çizse bile çeviri buradan geri konur, tekrar istek atılmaz.
  const translations = new Map();

  const TRANSLATE_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect width="24" height="24" rx="4" fill="#4285f4"/>' +
    '<text x="7.5" y="15" font-family="Arial,sans-serif" font-size="11" font-weight="bold" fill="#fff" text-anchor="middle">G</text>' +
    '<text x="16.5" y="20" font-family="sans-serif" font-size="10" fill="#fff" text-anchor="middle">文</text>' +
    '</svg>';

  // Sayfada birden fazla (gizli/görünür) plot elemanı olabilir; görüneni seç.
  function findPlot() {
    const all = Array.from(document.querySelectorAll('[data-testid="plot"]'));
    return all.find((el) => el.offsetParent !== null) || all[0] || null;
  }

  // Plot içinde ekran boyutuna göre farklı uzunlukta metinler (plot-xs_to_m,
  // plot-l, plot-xl) bulunabiliyor; en uzun olanı (tam özeti) çeviriyoruz.
  function getPlotText(plot) {
    let best = '';
    for (const el of plot.querySelectorAll('[data-testid^="plot-"]')) {
      const t = el.textContent.trim();
      if (t.length > best.length) best = t;
    }
    return best || plot.textContent.trim();
  }

  function ensurePlotTranslation(imdbId) {
    const plot = findPlot();
    if (!plot) return;

    let btn = document.getElementById(PLOT_BTN_ID);
    if (!btn || btn.dataset.imdbId !== imdbId || btn.parentNode !== plot) {
      if (btn) btn.remove();
      btn = createTranslateButton(imdbId);
      plot.appendChild(btn);
    }

    renderTranslation(imdbId, plot);
  }

  function createTranslateButton(imdbId) {
    const btn = document.createElement('button');
    btn.id = PLOT_BTN_ID;
    btn.type = 'button';
    btn.title = 'Türkçeye çevir (Google Translate)';
    btn.dataset.imdbId = imdbId;
    btn.innerHTML = TRANSLATE_ICON;

    btn.addEventListener('click', (e) => {
      // IMDb'de plot'a tıklamak başka bir işlem tetikleyebiliyor.
      e.preventDefault();
      e.stopPropagation();

      const st = translations.get(imdbId);
      if (st && st.state !== 'error') {
        // Zaten çevrildi/çevriliyor: göster-gizle.
        st.visible = !st.visible;
        scheduleEnsure();
        return;
      }

      const plot = findPlot();
      const text = plot ? getPlotText(plot) : '';
      if (!text) return;

      const entry = { state: 'loading', text: '', source: text, visible: true };
      translations.set(imdbId, entry);
      scheduleEnsure();

      translateToTurkish(text)
        .then((tr) => { entry.state = 'done'; entry.text = tr; })
        .catch((err) => { entry.state = 'error'; entry.text = err.message || String(err); })
        .then(scheduleEnsure);
    });

    return btn;
  }

  function renderTranslation(imdbId, plot) {
    const st = translations.get(imdbId);
    let box = document.getElementById(PLOT_TR_ID);

    if (!st || !st.visible) {
      if (box) box.remove();
      return;
    }

    if (!box || box.previousElementSibling !== plot) {
      if (box) box.remove();
      box = document.createElement('div');
      box.id = PLOT_TR_ID;
      box.lang = 'tr';
      plot.insertAdjacentElement('afterend', box);
    }

    // Aynı durumu tekrar tekrar çizmeyelim (observer döngüsünü önler).
    const key = st.state + '|' + st.text;
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.textContent = '';

    if (st.state === 'loading') {
      box.textContent = 'Çevriliyor…';
    } else if (st.state === 'done') {
      box.textContent = st.text;
    } else {
      box.append(`Çeviri alınamadı (${st.text}). Tekrar denemek için ikona tıklayın ya da `);
      const a = document.createElement('a');
      a.href = 'https://translate.google.com/?sl=auto&tl=tr&op=translate&text=' +
        encodeURIComponent(st.source);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = "Google Translate'te açın";
      box.append(a, '.');
    }
  }

  // Ücretsiz, anahtarsız Google çeviri adresleri. Biri hata verirse (ör. 429)
  // sıradaki denenir.
  const TRANSLATE_ENDPOINTS = [
    {
      url: (q) => `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=${q}`,
      // [[["çeviri", "orijinal", ...], ...], ...] → parçaları birleştir
      parse: (data) => data[0].map((seg) => seg[0]).join(''),
    },
    {
      url: (q) => `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=tr&q=${q}`,
      // [["çeviri", "en"]] veya ["çeviri"]
      parse: (data) => (Array.isArray(data[0]) ? data[0][0] : data[0]),
    },
  ];

  async function translateToTurkish(text) {
    const q = encodeURIComponent(text);
    let lastError;
    for (const ep of TRANSLATE_ENDPOINTS) {
      try {
        const out = String(ep.parse(await getJson(ep.url(q))) || '').trim();
        if (out) return out;
        lastError = new Error('boş yanıt');
      } catch (e) {
        lastError = e;
      }
    }
    throw lastError;
  }

  function getJson(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        // Tarayıcıdaki Google çerezlerini gönderme: çerezli istekler 429
        // (Too Many Requests) ile reddedilebiliyor.
        anonymous: true,
        timeout: 15000,
        onload: (r) => {
          if (r.status !== 200) return reject(new Error('HTTP ' + r.status));
          try { resolve(JSON.parse(r.responseText)); } catch (e) { reject(new Error('geçersiz yanıt')); }
        },
        onerror: () => reject(new Error('ağ hatası')),
        ontimeout: () => reject(new Error('zaman aşımı')),
      });
    });
  }

  injectStyle();
  new MutationObserver(scheduleEnsure).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  document.addEventListener('DOMContentLoaded', scheduleEnsure);
})();
