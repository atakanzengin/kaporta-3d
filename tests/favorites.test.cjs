const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
require('../extension/favorites-core.js');
const F=globalThis.KaportaFavorites;
const sahib='https://www.sahibinden.com/ilan/vasita-otomobil-skoda-test-1353758339/detay';
const arabam='https://www.arabam.com/ilan/sahibinden-satilik-skoda-test/arac/44266491';
test('favoriler site ve ilan kimliğiyle tekilleşir, güvensiz URL reddedilir',()=>{
  assert.equal(F.identity(sahib+'?tracking=123#section').id,'sahibinden:1353758339');
  assert.equal(F.identity(arabam).id,'arabam:44266491');
  for(const url of ['javascript:alert(1)','https://www.sahibinden.com.evil.com/ilan/a-1353758339/detay','https://www.sahibinden.com/otomobil','http://www.arabam.com/ilan/a/44266491'])assert.equal(F.identity(url),null);
});
test('harita koordinatları ve Türkiye adres sonuçları doğrulanır',()=>{
  assert.equal(F.point({lat:NaN,lng:29}),null);
  assert.equal(F.point({lat:41,lng:200}),null);
  assert.equal(F.point({lat:'41',lng:29}),null);
  const result=F.candidates({features:[{properties:{countrycode:'TR',name:'Kadıköy',state:'İstanbul'},geometry:{coordinates:[29.05,40.99]}},{properties:{countrycode:'DE'},geometry:{coordinates:[13,52]}}]});
  assert.deepEqual(result,[{lat:40.99,lng:29.05,label:'Kadıköy, İstanbul',kind:'approximate'}]);
});
test('ziyaret rotası sıralamayı korur ve dört duraklık bağlantılara bölünür',()=>{
  const items=Array.from({length:7},(_,i)=>({coords:{lat:40+i/100,lng:29}}));
  const routes=F.routes(items);assert.equal(routes.length,2);
  assert.equal(new URL(routes[0].url).searchParams.get('destination'),'40.03,29');
  assert.equal(new URL(routes[1].url).searchParams.get('origin'),'40.03,29');
  assert.equal(new URL(routes[1].url).searchParams.get('destination'),'40.06,29');
  assert.deepEqual(F.routes([{coords:null}]),[]);
});
function worker(options={}){
  const state={};let listener;
  const context=vm.createContext({URL,URLSearchParams,AbortSignal,setTimeout,console,fetch:async()=>{throw Error('Network disabled in tests');}});
  const chrome={runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,openOptionsPage:async()=>{},onMessage:{addListener:fn=>{listener=fn;}}},action:{onClicked:{addListener:()=>{}}},storage:{local:{get:async key=>key===null?structuredClone(state):{[key]:structuredClone(state[key])},set:async values=>Object.assign(state,structuredClone(values)),remove:async key=>{delete state[key];}}}};
  const tabEvents=[], tabs=new Map();let nextTab=1;
  chrome.tabs={
    create:async input=>{const tab={id:nextTab++,url:input.url,status:'complete'};tabs.set(tab.id,tab);tabEvents.push(['open',tab.id,input.active]);return tab;},
    get:async id=>tabs.get(id),
    sendMessage:async (id,message)=>options.read ? options.read(id,message) : ({ok:true,value:{url:tabs.get(id).url,title:'Güncel araç',year:'2016',km:'150.000',location:'İstanbul, Ataşehir',city:'İstanbul',price:'900.000 TL',coords:{lat:40.2,lng:28.8,kind:'approximate'}}}),
    remove:async id=>{tabs.delete(id);tabEvents.push(['close',id]);}
  };
  context.chrome=chrome;
  context.importScripts=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../extension',name),'utf8'),context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../extension/background.js'),'utf8'),context);
  const send=(message,url='chrome-extension://test/favorites.html')=>new Promise(resolve=>{
    const accepted=listener(message,{id:'test',url},resolve);
    if(!accepted)resolve({ignored:true});
  });
  return {state,send,tabEvents,tabs};
}
test('aynı anda eklenen ilanlar kaybolmaz ve tekrar kaydetmek elle konumu korur',async()=>{
  const w=worker();
  await Promise.all([w.send({type:'saveFavorite',listing:{url:sahib,title:'Rapid',location:'Samsun'}}),w.send({type:'saveFavorite',listing:{url:arabam,title:'Octavia',location:'Kocaeli'}})]);
  assert.equal(Object.keys(w.state).length,2);
  const id=F.identity(sahib).id;
  await w.send({type:'patchFavorite',id,patch:{coords:{lat:41.2,lng:36.4,kind:'manual',label:'Buluşma noktası'},location:'Buluşma noktası',planned:true}});
  await w.send({type:'saveFavorite',listing:{url:sahib,price:'600.000 TL',location:'Samsun'}});
  const saved=w.state['favorite:'+id];
  assert.equal(saved.location,'Buluşma noktası');assert.equal(saved.coords.kind,'manual');assert.equal(saved.planned,true);assert.equal(saved.price,'600.000 TL');
});
test('kişisel durum ve not güvenli biçimde saklanır ve ilan güncellemesinde korunur',async()=>{
  const w=worker(),id=F.identity(sahib).id;
  await w.send({type:'saveFavorite',listing:{url:sahib,title:'Rapid'}});
  assert.equal((await w.send({type:'patchFavorite',id,patch:{trackingStatus:'contacted',note:'Satıcıyla görüşüldü.\nEkspertiz raporu istenecek.'}})).ok,true);
  await w.send({type:'refreshFavorite',url:sahib});
  const saved=w.state['favorite:'+id];
  assert.equal(saved.trackingStatus,'contacted');
  assert.equal(saved.note,'Satıcıyla görüşüldü. Ekspertiz raporu istenecek.');
  assert.equal((await w.send({type:'patchFavorite',id,patch:{trackingStatus:'invalid'}})).ok,false);
  assert.equal(w.state['favorite:'+id].trackingStatus,'contacted');
});
test('silinen kaydın konum güncellemesi kaydı geri oluşturmaz; içerik başka ilanı değiştiremez',async()=>{
  const w=worker();const id=F.identity(sahib).id;
  assert.equal((await w.send({type:'saveFavorite',listing:{url:arabam}},sahib)).ignored,true);
  await w.send({type:'saveFavorite',listing:{url:sahib}},sahib);
  await w.send({type:'removeFavorite',id});
  const response=await w.send({type:'patchFavorite',id,patch:{planned:true}});
  assert.equal(response.ok,false);assert.equal(w.state['favorite:'+id],undefined);
});
test('ilan konumu değişince eski yaklaşık nokta temizlenir',async()=>{
  const w=worker();const id=F.identity(sahib).id;
  await w.send({type:'saveFavorite',listing:{url:sahib,location:'Samsun'}});
  await w.send({type:'patchFavorite',id,patch:{coords:{lat:41.2,lng:36.4,kind:'approximate'}}});
  await w.send({type:'saveFavorite',listing:{url:sahib,location:'İstanbul'}});
  assert.equal(w.state['favorite:'+id].coords,null);
});

test('kısa favori URL aynı ilanla tekilleşir; liste erişimi hesap sayfalarına açılmaz',()=>{
  assert.equal(F.identity('https://www.sahibinden.com/1353758339').id,F.identity(sahib).id);
  assert.equal(F.listPage('https://www.sahibinden.com/skoda-rapid/otomatik'),true);
  assert.equal(F.listPage('https://banaozel.sahibinden.com/favori-ilanlar/liste?folderId=123'),true);
  for(const url of [sahib,'https://banaozel.sahibinden.com/mesajlar','https://www.sahibinden.com.evil.test/otomobil','http://www.sahibinden.com/otomobil']) assert.equal(F.listPage(url),false);
});
test('hızlı kayıt boş kart alanlarıyla zengin ilan bilgisini ve elle konumu silmez',async()=>{
  const w=worker(),id=F.identity(sahib).id;
  await w.send({type:'saveFavorite',listing:{url:sahib,title:'Rapid',year:'2015',km:'145.000',location:'Samsun',city:'Samsun'}});
  await w.send({type:'patchFavorite',id,patch:{coords:{lat:41,lng:36,kind:'manual'},planned:true}});
  const reply=await w.send({type:'saveQuickFavorite',listing:{url:'https://www.sahibinden.com/1353758339',title:'Rapid',price:'800.000 TL'}},'https://banaozel.sahibinden.com/favori-ilanlar/liste');
  assert.equal(reply.ok,true);
  const value=w.state['favorite:'+id];
  assert.equal(value.year,'2015');assert.equal(value.km,'145.000');assert.equal(value.location,'Samsun');assert.equal(value.price,'800.000 TL');assert.equal(value.coords.kind,'manual');assert.equal(value.planned,true);assert.equal(Object.keys(w.state).length,1);
});
test('hızlı kayıt başka siteye veya hesap ekranından yazamaz',async()=>{
 const w=worker();
 assert.equal((await w.send({type:'saveQuickFavorite',listing:{url:arabam}},'https://www.sahibinden.com/otomobil')).ignored,true);
 assert.equal((await w.send({type:'saveQuickFavorite',listing:{url:sahib}},'https://banaozel.sahibinden.com/mesajlar')).ignored,true);
 assert.equal((await w.send({type:'refreshFavorite',url:'https://example.com/private'} ,'https://www.sahibinden.com/otomobil')).ignored,true);
 assert.equal(Object.keys(w.state).length,0);
});

test('otomatik güncelleme geçici arka plan sekmesini kapatır ve elle konumu korur',async()=>{
 const w=worker(),id=F.identity(sahib).id;
 await w.send({type:'saveFavorite',listing:{url:sahib,title:'Eski',location:'Samsun'}});
 await w.send({type:'patchFavorite',id,patch:{coords:{lat:41,lng:36,kind:'manual'},location:'Buluşma yeri',planned:true}});
 const result=await w.send({type:'refreshFavorite',url:sahib});
 assert.equal(result.ok,true);assert.equal(result.value.complete,true);
 const record=w.state['favorite:'+id];assert.equal(record.year,'2016');assert.equal(record.km,'150.000');assert.equal(record.price,'900.000 TL');assert.equal(record.location,'Buluşma yeri');assert.equal(record.coords.kind,'manual');assert.equal(record.planned,true);
 assert.deepEqual(w.tabEvents,[['open',1,false],['close',1]]);assert.equal(w.tabs.size,0);assert.ok(record.detailsUpdatedAt);
});
test('erişim engeli eski bilgileri korur, hatayı kaydeder ve geçici sekmeyi kapatır',async()=>{
 const w=worker({read:async()=>({ok:false,error:'Site doğrulama istiyor.'})}),id=F.identity(sahib).id;
 await w.send({type:'saveFavorite',listing:{url:sahib,title:'Rapid',price:'800.000 TL'}});
 const result=await w.send({type:'refreshFavorite',url:sahib});
 assert.equal(result.ok,false);assert.match(result.error,/doğrulama/);assert.equal(w.state['favorite:'+id].price,'800.000 TL');assert.equal(w.state['favorite:'+id].refreshStatus,'failed');assert.equal(w.tabs.size,0);
});
test('güncelleme sürerken silinen kayıt geri gelmez',async()=>{
 let release,started;const ready=new Promise(resolve=>{started=resolve;});
 const w=worker({read:async()=>{started();return new Promise(resolve=>{release=resolve;});}}),id=F.identity(sahib).id;
 await w.send({type:'saveFavorite',listing:{url:sahib}});
 const job=w.send({type:'refreshFavorite',url:sahib});await ready;
 await w.send({type:'removeFavorite',id});
 release({ok:true,value:{url:sahib,year:'2016',km:'150.000',location:'İstanbul'}});
 assert.equal((await job).ok,false);assert.equal(w.state['favorite:'+id],undefined);assert.equal(w.tabs.size,0);
});
test('aynı anda istenen güncellemeler tek geçici sekmeyle sırayla çalışır',async()=>{
 const w=worker();await w.send({type:'saveFavorite',listing:{url:sahib}});await w.send({type:'saveFavorite',listing:{url:arabam}});
 const results=await Promise.all([w.send({type:'refreshFavorite',url:sahib}),w.send({type:'refreshFavorite',url:arabam})]);
 assert.ok(results.every(r=>r.ok));assert.deepEqual(w.tabEvents.map(e=>e[0]),['open','close','open','close']);
});
test('arama sayfası yalnızca kaydedilen kendi sitesinin ilanını güncelleyebilir',async()=>{
 const w=worker();
 assert.equal((await w.send({type:'refreshFavorite',url:arabam},'https://www.sahibinden.com/otomobil')).ignored,true);
 assert.equal((await w.send({type:'refreshFavorite',url:sahib},'https://banaozel.sahibinden.com/mesajlar')).ignored,true);
 assert.equal((await w.send({type:'refreshFavorite',url:sahib})).ok,false);assert.equal(w.tabEvents.length,0);
});
test('geciken otomatik konum sonucu elle pin veya yeni adresi değiştirmez',async()=>{
 const w=worker(),id=F.identity(sahib).id;
 await w.send({type:'saveFavorite',listing:{url:sahib,location:'İstanbul'}});
 await w.send({type:'patchFavorite',id,patch:{coords:{lat:41,lng:29,kind:'manual'}}});
 await w.send({type:'patchFavorite',id,patch:{coords:{lat:40,lng:30,kind:'approximate'},expectedLocation:'İstanbul'}});
 assert.equal(w.state['favorite:'+id].coords.kind,'manual');assert.equal(w.state['favorite:'+id].coords.lat,41);
 const w2=worker();await w2.send({type:'saveFavorite',listing:{url:sahib,location:'Ankara'}});
 await w2.send({type:'patchFavorite',id,patch:{coords:{lat:41,lng:29,kind:'approximate'},expectedLocation:'İstanbul'}});
 assert.equal(w2.state['favorite:'+id].coords,null);
});

test('ilanda hazır harita koordinatı varsa ağda konum aramadan kaydedilir',async()=>{
 const w=worker(),id=F.identity(sahib).id;
 await w.send({type:'saveFavorite',listing:{url:sahib,location:'Bursa',coords:{lat:40.2,lng:28.8,kind:'approximate'}}});
 assert.equal(w.state['favorite:'+id].coords.lat,40.2);
 const result=await w.send({type:'refreshFavorite',url:sahib});
 assert.equal(result.ok,true);assert.equal(result.value.mapped,true);assert.equal(result.value.complete,true);assert.equal(result.value.record.coords.lng,28.8);
 assert.equal(w.state.geocodeLastRequest,undefined);
});
test('harita koordinatı eksikse sadece ilan alanları için tam başarı bildirilmez',async()=>{
 const w=worker({read:async()=>({ok:true,value:{url:sahib,year:'2016',km:'150.000',location:'Bursa, Nilüfer',city:'Bursa'}})});
 await w.send({type:'saveFavorite',listing:{url:sahib}});
 const result=await w.send({type:'refreshFavorite',url:sahib});
 assert.equal(result.ok,true);assert.equal(result.value.mapped,false);assert.equal(result.value.complete,false);assert.match(result.value.locationError,/Network disabled/);
});
