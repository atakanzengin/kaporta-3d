const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../extension/parser.js');
require('../extension/models.js');
require('../extension/renderer.js');
const P=globalThis.KaportaParser,G=globalThis.Kaporta3D;
test('Türkçe parça adları ve CSS adları aynı parçaya eşlenir',()=>{
  for(const p of P.PARTS) assert.equal(P.partId(p.label.toLocaleUpperCase('tr-TR')),p.id);
  assert.equal(P.partId('front-left-mudguard'),'leftFrontFender');
  assert.equal(P.partId('rear-hood'),'trunk');
  assert.equal(P.partId('Ön Sağ Çamurluk'),'rightFrontFender');
  assert.equal(P.partId('Sağ Ön Kapı boyalı olabilir'),undefined);
});
test('lokal boya, boya ve değişen durumları karışmaz',()=>{
  assert.equal(P.statusId('local-painted-parts'),'local');
  assert.equal(P.statusId('Lokal Boyalı Parçalar'),'local');
  assert.equal(P.statusId('painted'),'painted');
  assert.equal(P.statusId('changed'),'replaced');
  assert.equal(P.statusId('Değişen Parçalar'),'replaced');
  assert.equal(P.statusId('original'),'original');
  assert.equal(P.statusId('not-specified'),null);
});
test('kasa tipleri doğru modele eşlenir',()=>{
  const pairs={'Sedan':'sedan','Hatchback 3 kapı':'hatch3','Hatchback 5 kapı':'hatch','SUV':'suv','Arazi, SUV & Pickup':'pickup','Station Wagon':'wagon','Coupe':'coupe','Cabrio':'cabrio','Pick-up (Çift Kabin)':'pickup','Camlı Van':'van','Minivan':'van'};
  for(const [value,expected]of Object.entries(pairs))assert.equal(P.bodyType(value),expected,value);
  assert.equal(P.bodyType(''),null);assert.equal(P.bodyType('Motosiklet'),null);
});
test('tüm kasa tipleri farklı, sonlu 3D geometri üretir',()=>{
  const geometries=new Set();
  for(const type of Object.keys(G.BODY_LABELS)){
    const mesh=G.buildModel(type);assert.ok(mesh.length>100);
    geometries.add(JSON.stringify(mesh));
    for(const face of mesh){assert.ok(face.v.length>=3);for(const v of face.v){assert.equal(v.length,3);assert.ok(v.every(Number.isFinite));}if(face.part)assert.ok(P.PARTS.some(p=>p.id===face.part));}
  }
  assert.equal(geometries.size,Object.keys(G.BODY_LABELS).length);
});
test('iki kapılı kasalar arka kapı, cabrio tavan içermez',()=>{
  for(const type of ['coupe','cabrio','hatch3']){
    assert.ok(G.activeParts(type).every(p=>!p.id.includes('RearDoor')));
    assert.ok(G.buildModel(type).every(f=>!f.part?.includes('RearDoor')));
  }
  assert.ok(G.activeParts('cabrio').every(p=>p.id!=='roof'));
  assert.equal(G.activeParts('sedan').length,13);
});
test('kamera üstteyken tavan yakın, zemin uzak görünür',()=>{
  const project=G.Viewer.prototype.project;
  const view={yaw:0,pitch:.5,zoom:1};
  const roof=project.call(view,[0,1.7,0],354,238),ground=project.call(view,[0,0,0],354,238);
  assert.ok(roof.y<ground.y);assert.ok(roof.z<ground.z);
});
test('eklenti ilan, arama ve favori sayfalarında dar kapsamlı izinler kullanır',()=>{
  const manifest=require('../extension/manifest.json');
  assert.equal(manifest.manifest_version,3);
  assert.deepEqual(manifest.content_scripts[0].matches,['https://*.sahibinden.com/ilan/*','https://*.arabam.com/ilan/*']);
  assert.deepEqual(manifest.permissions,['storage']);assert.deepEqual(manifest.host_permissions,['https://photon.komoot.io/*','https://www.sahibinden.com/*','https://www.arabam.com/ilan/*']);
  assert.deepEqual(manifest.content_scripts[1].matches,['https://www.sahibinden.com/*','https://banaozel.sahibinden.com/favori-ilanlar*']);
  for(const f of manifest.content_scripts[0].js)assert.ok(require('node:fs').existsSync(require('node:path').join(__dirname,'../extension',f)));
});
test('durum vurgusu yalnızca eşleşen parçaları öne çıkarır ve kapatılabilir',()=>{
  const view=Object.create(G.Viewer.prototype);
  view.states={hood:'replaced',leftFrontDoor:'painted',rightFrontFender:'local'};
  view.draw=()=>{};
  for(const [status,part] of [['replaced','hood'],['painted','leftFrontDoor'],['local','rightFrontFender']]){
    view.highlight(null);const normal=view.faceColor({part});
    view.highlight(status);const highlighted=view.faceColor({part});
    assert.ok(highlighted.every((value,i)=>value>=normal[i]));
    assert.deepEqual(view.faceColor({part:'roof'}),P.STATUSES.unknown.color.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255*.24));
    assert.deepEqual(view.faceColor({color:'#ffffff'}),[.24,.24,.24]);
    view.highlight(null);assert.deepEqual(view.faceColor({part}),normal);
  }
});
test('yakınlaştırma sınırları ve görünümü sıfırlama çalışır',()=>{
  const view=Object.create(G.Viewer.prototype);
  view.draw=()=>{};view.zoom=1;
  view.zoomBy(.15);assert.equal(view.zoom,1.15);
  view.zoomBy(10);assert.equal(view.zoom,1.5);
  view.zoomBy(-10);assert.equal(view.zoom,.75);
  view.yaw=2;view.pitch=1;view.selected='hood';view.highlightStatus='painted';
  view.resetView();
  assert.equal(view.zoom,1);assert.equal(view.yaw,-.72);assert.equal(view.pitch,.32);
  assert.equal(view.selected,null);assert.equal(view.highlightStatus,null);
});
test('yıllık kilometre ve 15.000 km referans puanı hesaplanır',()=>{
  assert.deepEqual(P.mileageSummary({yil:'2020',km:'105.000'},2027),{year:2020,km:105000,years:7,annualKm:15000,score:100});
  assert.equal(P.mileageSummary({yil:'2020',km:'210,000 km'},2027).score,50);
  assert.equal(P.mileageSummary({yil:'2027',km:'30 000'},2027).annualKm,30000);
  assert.equal(P.mileageSummary({yil:'2020',km:'0'},2027).score,100);
  assert.equal(P.mileageSummary({yil:'2020',kilometre:'52.500'},2027).score,100);
  for(const specs of [{},{yil:'2020',km:''},{yil:'2028',km:'1000'},{yil:'2020',km:'12.5'},{yil:'2020',km:'-500'},{yil:'foo',km:'500'}]) assert.equal(P.mileageSummary(specs,2027),null);
});
