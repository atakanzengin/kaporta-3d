(async()=>{
  const results=[];const P=KaportaParser;
  const check=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.message});}};
  const equal=(a,b)=>{if(a!==b)throw Error(JSON.stringify({actual:a,expected:b}));};
  const parse=html=>P.read(new DOMParser().parseFromString(html,'text/html'));
  check('Sibling heading lists + unknown remains unknown',()=>{const d=P.read(document);equal(d.body,'sedan');equal(d.states.leftFrontDoor,'painted');equal(d.states.rightFrontFender,'local');equal(d.states.hood,'replaced');equal(d.states.roof,'unknown');equal(d.known,3);});
  check('CSS diagram statuses',()=>{const d=parse('<div class="car-damage-info"><div class="front-bumper original"></div><div class="rear-hood changed"></div><div class="front-left-mudguard local-painted"></div></div>');equal(d.states.frontBumper,'original');equal(d.states.trunk,'replaced');equal(d.states.leftFrontFender,'local');equal(d.known,3);});
  check('Data attributes and duplicate nested scopes',()=>{const d=parse('<div class="car-damage-info"><div class="car-damage-info-list"><i data-part="Tavan" data-status="Boyalı"></i></div></div>');equal(d.states.roof,'painted');equal(d.conflicts.length,0);});
  check('Conflicting sources are never guessed',()=>{const d=parse('<div class="car-damage-info"><i class="roof original"></i><div class="painted-parts"><h3>Boyalı Parçalar</h3><ul><li>Tavan</li></ul></div></div>');equal(d.states.roof,'unknown');equal(d.conflicts.length,1);});
  check('Description text never becomes paint declaration',()=>{const d=parse('<div id="classifiedDescription">Sol Ön Kapı Boyalı. Hatasız boyasız.</div>');equal(d.known,0);equal(d.states.leftFrontDoor,'unknown');});
  check('Empty section never means all original',()=>{equal(parse('<div class="car-damage-info"></div>').known,0);});
  check('Current live listing DL fields and pair-title list headings',()=>{
    const d=parse('<dl class="classifiedInfoList"><div class="classifiedInfoItem"><dt>Kasa Tipi</dt><dd>Hatchback 5 kapı</dd></div></dl><div class="car-damage-info"><div class="car-damage-info-list"><ul><li class="pair-title painted-new">Boyalı Parçalar</li><li class="selected-damage">Sağ Ön Çamurluk</li></ul><ul><li class="pair-title changed-new">Değişen Parçalar</li><li class="selected-damage">Motor Kaputu</li><li class="selected-damage">Sol Ön Çamurluk</li></ul></div></div>');
    equal(d.body,'hatch');equal(d.states.rightFrontFender,'painted');equal(d.states.hood,'replaced');equal(d.states.leftFrontFender,'replaced');equal(d.known,3);
  });
  check('Observed live diagram classes give 13 explicit declarations',()=>{
    const classes='front-bumper original-new|front-hood changed-new|roof original-new|front-right-mudguard painted-new|front-right-door original-new|rear-right-door original-new|rear-right-mudguard original-new|front-left-mudguard changed-new|front-left-door original-new|rear-left-door original-new|rear-left-mudguard original-new|rear-hood original-new|rear-bumper original-new';
    const d=parse('<div class="car-damage-info"><div class="car-parts">'+classes.split('|').map(c=>'<div class="'+c+'"><span></span></div>').join('')+'</div></div>');
    equal(d.known,13);equal(Object.values(d.states).filter(s=>s==='replaced').length,2);equal(Object.values(d.states).filter(s=>s==='painted').length,1);equal(d.states.roof,'original');
  });
  check('arabam.com properties, title and explicit part groups',()=>{
    const d=parse('<div class="product-name-container">Örnek arabam ilanı</div><div class="property-item"><div class="property-key">Kasa tipi</div><div class="property-value">Hatchback/5</div></div><div class="property-item"><div class="property-key">Yıl</div><div class="property-value">2016</div></div><div class="property-item"><div class="property-key">Kilometre</div><div class="property-value">168.200 KM</div></div><div class="car-damage-info"><div class="car-damage-info-item"><p>Orjinal</p><ul><li>Arka Kaput</li><li>Tavan</li></ul></div><div class="car-damage-info-item"><p>Lokal boyalı</p><ul><li>Motor Kaputu</li></ul></div><div class="car-damage-info-item"><p>Boyalı</p><ul><li>Sağ Ön Kapı</li></ul></div><div class="car-damage-info-item"><p>Değişmiş</p><ul><li>Sol Ön Çamurluk</li></ul></div><div class="car-damage-info-item"><p>Belirtilmemiş</p><ul><li>Ön Tampon</li></ul></div></div>');
    equal(d.title,'Örnek arabam ilanı');equal(d.body,'hatch');equal(d.states.trunk,'original');equal(d.states.hood,'local');equal(d.states.rightFrontDoor,'painted');equal(d.states.leftFrontFender,'replaced');equal(d.states.frontBumper,'unknown');equal(d.known,5);equal(P.mileageSummary(d.specs,2026).annualKm,16820);
  });
  check('arabam summary and description never imply specific original parts',()=>{
    const d=parse('<div class="property-item"><div class="property-key">Boya-değişen</div><div class="property-value">Hatasız boyasız</div></div><div class="description">Motor Kaputu Boyalı</div><div class="car-damage-info"><div class="car-damage-info-item"><p>Orjinal</p><ul><li>-</li></ul></div></div>');equal(d.known,0);
  });
  check('Favorite metadata from Sahibinden location and price',()=>{
    const doc=new DOMParser().parseFromString('<h1>Rapid</h1><div class="classifiedInfo"><h3>605.000 TL</h3></div><p class="classifiedLocation"><a>Samsun</a><a>Tekkeköy</a><a>Kurtuluş Mh.</a></p><dl class="classifiedInfoList"><dt>Yıl</dt><dd>2014</dd><dt>KM</dt><dd>620.000</dd></dl>','text/html');
    const favorite=KaportaFavorites.listing(doc,P.read(doc),'https://www.sahibinden.com/ilan/vasita-otomobil-skoda-test-1353758339/detay');equal(favorite.location,'Samsun, Tekkeköy, Kurtuluş Mh.');equal(favorite.city,'Samsun');equal(favorite.price,'605.000 TL');equal(favorite.year,'2014');
  });
  check('Favorite metadata from arabam location and structured offer',()=>{
    const doc=new DOMParser().parseFromString('<div class="product-name-container">Octavia</div><span class="product-location"><span>Barbaros Mh. Başiskele, Kocaeli</span></span><script type="application/ld+json">{"@type":"Car","offers":{"price":1175000,"priceCurrency":"TRY"}}<'+ '/script>','text/html');
    const favorite=KaportaFavorites.listing(doc,P.read(doc),'https://www.arabam.com/ilan/galeriden-skoda-test/octavia/44266491');equal(favorite.city,'Kocaeli');equal(favorite.title,'Octavia');equal(favorite.price,'1.175.000 TL');
  });
  check('Listing map coordinates are read directly from observed gmap attributes',()=>{
    const doc=new DOMParser().parseFromString('<p class="classifiedLocation"><a>Bursa</a><a>Nilüfer</a><a>Dumlupınar Mh.</a></p><div id="gmap" data-classified-id="1353880984" data-lat="40.2282175" data-lon="28.8299749"></div>','text/html');
    const item=KaportaFavorites.listing(doc,P.read(doc),'https://www.sahibinden.com/ilan/vasita-otomobil-skoda-test-1353880984/detay');
    equal(item.coords.lat,40.2282175);equal(item.coords.lng,28.8299749);equal(item.coords.kind,'approximate');equal(item.city,'Bursa');
  });
  check('Map coordinates from another listing or empty attributes are rejected',()=>{
    for(const attrs of ['data-classified-id="1353880985" data-lat="40.2" data-lon="28.8"','data-lat="" data-lon=""','data-lat="NaN" data-lon="28.8"']){
      const doc=new DOMParser().parseFromString('<div id="gmap" '+attrs+'></div>','text/html');equal(KaportaFavorites.listing(doc,P.read(doc),'https://www.sahibinden.com/1353880984').coords,null);
    }
  });
  check('Property pages contain no vehicle data',()=>{equal(parse('<ul class="classifiedInfoList"><li><strong>Oda Sayısı</strong><span>3+1</span></li></ul>').body,null);});
  check('Panel counts and actual canvas draw',()=>{const r=document.getElementById('kaporta-3d-host').shadowRoot;equal(r.querySelector('.count-painted').textContent,'1');equal(r.querySelector('.count-local').textContent,'1');equal(r.querySelector('.count-replaced').textContent,'1');equal(r.querySelectorAll('.part').length,13);if(!r.querySelector('canvas').width)throw Error('Canvas not rendered');});
  const r=document.getElementById('kaporta-3d-host').shadowRoot;
  check('Selection and view controls',()=>{r.querySelector('[data-part="hood"]').click();if(!r.querySelector('.selection').textContent.includes('Değişen'))throw Error('Selection missing');for(const b of r.querySelectorAll('[data-view]'))b.click();});
  check('Minimize / restore',()=>{r.querySelector('.minimize').click();equal(r.querySelector('.panel').classList.contains('hidden'),true);r.querySelector('.pill').click();equal(r.querySelector('.panel').classList.contains('hidden'),false);});
  check('Manual body changes geometry and parts',()=>{const s=r.querySelector('select');s.value='cabrio';s.dispatchEvent(new Event('change'));equal(r.querySelectorAll('.part').length,10);equal(r.querySelector('[data-part="roof"]'),null);s.value='';s.dispatchEvent(new Event('change'));});
  // Drive delayed DOM updates and verify the real MutationObserver path.
  document.querySelector('.classifiedInfoList span').textContent='SUV';
  await new Promise(resolve=>setTimeout(resolve,700));
  check('Asynchronous body changes update panel',()=>equal(r.querySelector('.bodyname').textContent,'SUV / Crossover'));
  const group=document.createElement('div');group.className='original-parts';group.innerHTML='<ul><li>Tavan</li></ul>';document.querySelector('.car-damage-info-list').append(group);
  await new Promise(resolve=>setTimeout(resolve,700));
  check('Lazy damage declaration updates without reload',()=>equal(r.querySelector('[data-part="roof"] .state').textContent,'Orijinal'));
  const gl=r.querySelector('canvas').getContext('webgl');
  check('All body types render without graphics errors',()=>{const s=r.querySelector('select');for(const body of Object.keys(Kaporta3D.BODY_LABELS)){s.value=body;s.dispatchEvent(new Event('change'));if(gl)equal(gl.getError(),gl.NO_ERROR);}s.value='';s.dispatchEvent(new Event('change'));});
  const report=document.createElement('pre');report.id='test-results';report.textContent=JSON.stringify({renderer:gl?'WebGL':'Canvas 2D',passed:results.filter(r=>r.pass).length,total:results.length,results});document.body.append(report);
})();
