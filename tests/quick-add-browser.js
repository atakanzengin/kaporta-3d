(async () => {
  const results=[];
  const assert=(condition,message)=>{if(!condition)throw Error(message);};
  const check=async(name,action)=>{try{await action();results.push({name,pass:true});}catch(error){results.push({name,pass:false,error:error.message});}};
  const waitFor=async(test)=>{for(let n=0;n<100;n++){if(test())return;await new Promise(resolve=>setTimeout(resolve,25));}throw Error('İşlem zaman aşımı');};
  const hosts=()=>[...document.querySelectorAll('.kaporta-quick-add')];
  const clickAndWait=async host=>{const b=host.shadowRoot.querySelector('button');b.click();await waitFor(()=>!b.disabled);};
  await check('Araç arama ve favori kartında tek buton; emlak ve kapalı ilan atlanır',async()=>{assert(hosts().length===2,'Beklenen iki araç butonu');});
  await check('Arama satırının fiyat, yıl, km ve konumu tıklanınca kaydedilir',async()=>{
    await clickAndWait(hosts()[0]);const item=quickTest.store['favorite:sahibinden:1353758339'];
    const initial=quickTest.requests.find(r=>r.type==='saveQuickFavorite').listing;assert(initial.title==='Örnek Rapid'&&initial.year==='2015'&&initial.km==='145.000'&&initial.location==='Ankara, Çankaya'&&initial.price==='800.000 TL','Kart bilgileri eşleşmedi');
    assert(quickTest.requests.some(r=>r.type==='refreshFavorite'),'İlan otomatik güncellenmedi');
    assert(hosts()[0].shadowRoot.querySelector('button').textContent.includes('kayıtlı'),'Kayıtlı durumu görünmüyor');
  });
  await check('Favori kısa bağlantı kaydı detaydan konum, yıl ve km ile tamamlanır',async()=>{
    await clickAndWait(hosts()[1]);const item=quickTest.store['favorite:sahibinden:1353880984'];
    assert(item.year==='2016'&&item.km==='221.000'&&item.location==='İstanbul, Ataşehir','Detay alanları eksik');
    assert(Object.keys(quickTest.store).length===2,'Kısa/tam URL mükerrer kayıt oluşturdu');
  });
  await check('Tekrar tarama yeni buton veya kendiliğinden ağ isteği oluşturmaz',async()=>{
    const before=quickTest.requests.length;document.body.append(document.createElement('div'));await new Promise(r=>setTimeout(r,300));
    assert(hosts().length===2,'Buton çoğaldı');assert(quickTest.requests.length===before,'Otomatik ağ isteği yapıldı');
  });
  await check('İlan erişimi başarısızsa hızlı kayıt korunur ve açıklama görünür',async()=>{
    quickTest.failDetails=true;await clickAndWait(hosts()[1]);
    assert(quickTest.store['favorite:sahibinden:1353880984'],'Kayıt kayboldu');
    assert(hosts()[1].shadowRoot.querySelector('.status').textContent.includes('Kaydedildi, güncellenemedi:'),'Eksik bilgi açıklaması yok');
  });
  await check('Sanal listede değişen ilan bağlantısı doğru kayda bağlanır',async()=>{
    const row=document.querySelector('tr.searchResultsItem');row.querySelector('.classifiedTitle').href='https://www.sahibinden.com/ilan/vasita-otomobil-skoda-test-1353758341/detay';
    await new Promise(r=>setTimeout(r,300));await clickAndWait(hosts()[0]);assert(quickTest.store['favorite:sahibinden:1353758341'],'Yeni satır kimliği kaydedilmedi');
  });
  document.getElementById('results').textContent=JSON.stringify({passed:results.filter(r=>r.pass).length,total:results.length,results},null,2);
})();
