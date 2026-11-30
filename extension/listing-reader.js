(() => {
  'use strict';
  if (globalThis.kaportaListingReader) return;
  globalThis.kaportaListingReader = true;
  chrome.runtime.onMessage.addListener((message,sender,respond) => {
    if (sender.id !== chrome.runtime.id || message.type !== 'readFavoriteListing') return;
    const F = KaportaFavorites;
    if (F.identity(location.href)?.id !== message.id) return;
    (async () => {
      let listing;
      for (let attempt=0;attempt<12;attempt++) {
        if (/just a moment|attention required|güvenlik kontrolü|robot olmadığınızı/i.test(document.title) || document.querySelector('#challenge-running, #cf-challenge-running, iframe[src*="challenges.cloudflare.com"]')) throw Error('Site doğrulama istiyor. Bu ilan otomatik güncellenemedi.');
        const parsed = KaportaParser.read(document);
        listing = F.listing(document,parsed,location.href);
        if (listing?.location && listing?.year && listing?.km) return listing;
        await new Promise(resolve=>setTimeout(resolve,1000));
      }
      if (!listing?.location && !listing?.year && !listing?.km) throw Error('İlan bilgilerine ulaşılamadı; ilan kaldırılmış veya erişim kısıtlanmış olabilir.');
      return listing;
    })().then(value=>respond({ok:true,value})).catch(error=>respond({ok:false,error:error.message}));
    return true;
  });
})();
