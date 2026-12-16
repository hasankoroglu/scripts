// ==UserScript==
// @name         1337x Satır Filtreleyici (Uploader & İkon)
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Belirtilen uploader'ları ve ikonları sayfadan otomatik olarak gizler.
// @author       You
// @match        https://1337x.to/*
// @match        https://*.1337x.to/*
// @match        https://1337x.so/*
// @match        https://1337x.st/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=1337x.to
// @grant        none
// @run-at       document-end
// @downloadURL  https://raw.githubusercontent.com/hasankoroglu/scripts/main/1337.user.js
// @updateURL    https://raw.githubusercontent.com/hasankoroglu/scripts/main/1337.user.js
// ==/UserScript==

(function() {
    'use strict';

    // Engellemek istediğin uploader isimleri (küçük harf olarak yazın)
    const engellenenler = ['dr4go2', 'exportericv','v3sp4exp0rt','realdmdj','robbyrs','mcududes','k0rs4r','sava','lulloz','paso77'];
	  const hides = ['div.top-bar','div.logo','nav','aside','footer']
  
  	function gizle() {
      	hides.forEach(nesne => {
          	let elm = document.querySelector(nesne);
          	if (elm) { elm.style.display = 'none'}
        });
    }
  
    function filtrele() {
        // Tablodaki tüm satırları bul
        const satirlar = document.querySelectorAll('table.table-list tbody tr');

        satirlar.forEach(satir => {
            // Eğer satır zaten gizlendiyse veya işlem gördüyse atla
            if (satir.getAttribute('data-filtered') === 'true') return;

            let gizle = false;

            // 1. Kriter: Belirli href değerine sahip ikon var mı?
            const ikonLink0 = satir.querySelector('a[href="/sub/73/0/"]');
            const ikonLink1 = satir.querySelector('a[href="/sub/4/0/"]');
            if (ikonLink0 || ikonLink1) {
                gizle = true;
            }

            // 2. Kriter: Uploader ismi engellenenler listesinde mi?
            const uploaderHucresi = satir.querySelector('td.coll-5');
            if (uploaderHucresi && !gizle) {
                const uploaderIsmi = uploaderHucresi.textContent.trim().toLowerCase();
                if (engellenenler.includes(uploaderIsmi)) {
                    gizle = true;
                }
            }

            const torrentIsmiHucresi = satir.querySelector('td.coll-1');
            if (torrentIsmiHucresi && !gizle) {
                const torrentIsmi = torrentIsmiHucresi.textContent.trim().toLowerCase();
                if (torrentIsmi.indexOf("tagalog")>=0 || torrentIsmi.indexOf("sex")>=0) {
                    gizle = true;
                }
            }
          
            // Eğer kriterlere uyuyorsa gizle, uymuyorsa işaretle
            if (gizle) {
                satir.style.display = 'none';
            }
            satir.setAttribute('data-filtered', 'true');
        });
    }

    // İlk yüklemede çalıştır
    filtrele();
  	gizle();

    // Sayfa içi dinamik yüklemeler veya sayfa değişiklikleri için gözlemci (Observer)
    const observer = new MutationObserver(() => {
        filtrele();
      	gizle();
    });

    // Sayfa içeriğini takip etmeye başla
    const targetNode = document.querySelector('body');
    if (targetNode) {
        observer.observe(targetNode, { childList: true, subtree: true });
    }
})();