(() => {
  // Test page only: production listPage still restricts real injection origins.
  KaportaFavorites.listPage = value => new URL(value).hostname === '127.0.0.1';
  const store = {}, listeners = [];
  window.quickTest = {store,requests:[],failDetails:false};
  window.chrome = {runtime:{id:'quick-add-test',sendMessage:async message => {
    quickTest.requests.push(message);
    if (message.type === 'refreshFavorite') {
      if (quickTest.failDetails) return {ok:false,error:'Site doğrulama istiyor.'};
      const id=KaportaFavorites.identity(message.url).id,key='favorite:'+id;
      Object.assign(store[key],{year:'2016',km:'221.000',location:'İstanbul, Ataşehir',city:'İstanbul'});
      return {ok:true,value:{record:store[key],complete:true}};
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
