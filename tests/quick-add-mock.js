(() => {
  // Test page only: production listPage still restricts real injection origins.
  KaportaFavorites.listPage = value => new URL(value).hostname === '127.0.0.1';
  const store = {}, listeners = [];
  window.quickTest = {store,requests:[],failDetails:false};
  window.chrome = {runtime:{id:'quick-add-test',sendMessage:async message => {
    quickTest.requests.push(message);
    if (message.type === 'fetchQuickListing') {
      if (quickTest.failDetails) return {ok:false,error:'Servise ulaşılamadı'};
      return {ok:true,value:{url:'https://www.sahibinden.com/ilan/vasita-otomobil-skoda-test-1353880984/detay',html:'<div class="classifiedDetailTitle"><h1>Örnek favori araç</h1></div><div class="classifiedInfo"><h3>875.000 TL</h3></div><div class="classifiedLocation"><a>İstanbul</a><a>Ataşehir</a></div><dl class="classifiedInfoList"><dt>Yıl</dt><dd>2016</dd><dt>KM</dt><dd>221.000</dd></dl>'}};
    }
    if (message.type === 'saveQuickFavorite') {
      const record = KaportaFavorites.sanitize(message.listing),key='favorite:'+record.id;
      store[key] = record;
      listeners.forEach(fn => fn({[key]:{newValue:record}},'local'));
      return {ok:true,value:record};
    }
    return {ok:false};
  }},storage:{local:{get:async()=>({...store})},onChanged:{addListener:fn=>listeners.push(fn)}}};
})();
