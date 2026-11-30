(() => {
  'use strict';
  if (document.getElementById('kaporta-3d-host')) return;
  const P=globalThis.KaportaParser, G=globalThis.Kaporta3D;
  let host,root,viewer,data,manual='',signature='',lastPath=location.pathname,collapsed=false,carOnly=false,selected=null,highlightStatus=null,timer,position=null,panelResize;
  const style=`
    :host{all:initial;position:fixed;right:18px;top:80px;z-index:2147483600;color:#e8edf3;font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color-scheme:dark}
    *{box-sizing:border-box}button,select{font:inherit}button{cursor:pointer}button:focus-visible,select:focus-visible,canvas:focus-visible,summary:focus-visible{outline:2px solid #a8c8e8;outline-offset:3px}
    .panel{width:336px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 100px);overflow:auto;background:#171d25;border:1px solid #ffffff17;border-radius:16px;box-shadow:0 12px 40px #0005;scrollbar-width:thin;scrollbar-color:#45505e transparent}
    header{cursor:grab;touch-action:none;user-select:none;display:flex;align-items:center;gap:9px;padding:14px 16px 9px}header strong{font-size:14px;font-weight:600;letter-spacing:-.3px}.logo{color:#aabed1;font-size:11px;font-weight:600;border:1px solid #ffffff20;border-radius:6px;padding:2px 5px}.grow{flex:1}.icon{background:transparent;border:0;color:#94a1af;border-radius:6px;width:28px;height:28px;padding:0;font-size:20px}.icon:hover{background:#ffffff0b;color:#fff}
    .favorite-bar{display:flex;gap:6px;padding:0 16px 12px}.favorite-bar button{border:1px solid #ffffff18;border-radius:7px;padding:6px 8px;background:#ffffff06;color:#aebfcc;font-size:11px}.favorite-bar .save-favorite{flex:1;color:#c7decf}.favorite-bar button:disabled{opacity:.5;cursor:default}.favorite-message{margin:0 16px 9px;color:#9bb7a7;font-size:11px}.favorite-message:empty{display:none}
    .meta{padding:0 16px 8px}.title{color:#8592a1;font-size:11px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin:0 0 5px}.bodyline{display:flex;align-items:center;gap:8px}.bodyline strong{font-size:12px;font-weight:500;color:#c0ccd8}.source{font-size:11px;color:#8592a1;margin-top:3px}
    .scene{position:relative;background:radial-gradient(ellipse at 50% 43%,#2b3946 0%,#202a35 48%,#171d25 82%)}.scene:before{content:"";position:absolute;left:11%;right:11%;top:61%;height:23%;border-radius:50%;background:#02081270;filter:blur(12px);pointer-events:none}canvas{position:relative;display:block;width:100%;height:222px;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}.hint{position:absolute;z-index:1;bottom:7px;left:0;right:0;text-align:center;color:#8392a1;font-size:11px;pointer-events:none}
    .camera-tools{position:absolute;z-index:2;right:12px;top:10px;display:flex;gap:4px}.camera-tools button{display:grid;place-items:center;width:27px;height:27px;padding:0;border:1px solid #ffffff18;border-radius:6px;background:#171d25cc;color:#b7c6d5;font-size:17px;line-height:1}.camera-tools button:hover{background:#303e4e;color:#fff}.camera-tools .reset-view{font-size:18px;margin-left:3px}
    .views{display:flex;justify-content:center;gap:3px;padding:7px 16px 12px}.views button{flex:1;font-size:11px;background:transparent;color:#8e9cac;border:0;border-radius:6px;padding:5px 6px}.views button:hover{background:#ffffff08;color:#d6e0ea}.views button.active{background:#ffffff0d;color:#e8edf3}
    .stats{display:grid;grid-template-columns:repeat(3,1fr);margin:0 16px 10px;padding:10px 0;border-top:1px solid #ffffff0c;border-bottom:1px solid #ffffff0c}.stat{text-align:center;background:transparent;border:0;border-radius:7px;padding:5px 0;color:inherit}.stat:hover{background:#ffffff06}.stat[aria-pressed=true]{background:#ffffff0d;box-shadow:inset 0 0 0 1px #ffffff25}.stat+.stat{border-left:1px solid #ffffff0c}.stat strong{display:block;font-size:21px;font-weight:500;line-height:1.2;margin-bottom:3px}.stat span{font-size:11px;color:#93a1b0}.local{color:#f4bd53}.painted{color:#6ca8ff}.replaced{color:#ff7c8b}
    .mileage{margin:0 16px 12px;padding:10px 11px;border:1px solid #ffffff12;border-radius:9px}.mileage-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.mileage-label{color:#8e9cac;font-size:11px}.annual-km{display:block;font-size:17px;font-weight:500;color:#d9e4ef}.mileage-score{font-size:13px;color:#c6dbed;background:#ffffff08;border-radius:6px;padding:5px 7px}.mileage-basis{margin-top:4px;font-size:11px;color:#8292a2}.mileage-note{margin-top:5px;font-size:11px;color:#8292a2}
    .legend{display:flex;justify-content:center;flex-wrap:wrap;gap:15px;padding:0 16px 12px;font-size:11px;color:#8e9cac}.dot{display:inline-block;flex:none;width:6px;height:6px;border-radius:50%;margin-right:6px}.notice{font-size:11px;color:#bcc7d2;background:#ffffff06;margin:0 16px 10px;border-radius:7px;padding:8px 10px}.notice:empty{display:none}.selection{margin:0 16px 10px;padding:8px 10px;border:1px solid #ffffff25;border-radius:7px;font-size:11px;color:#c8d6e4}.selection:empty{display:none}
    .details{border-top:1px solid #ffffff0c}.details summary{list-style:none;display:flex;align-items:center;gap:8px;padding:12px 16px;cursor:pointer;color:#c1ccd7;font-size:11px}.details summary::-webkit-details-marker{display:none}.coverage{margin-left:auto;color:#788899;font-size:11px}.chevron{width:6px;height:6px;border-right:1px solid #8e9cac;border-bottom:1px solid #8e9cac;transform:rotate(45deg);margin:0 2px 3px 5px}.details[open] .chevron{transform:rotate(225deg);margin-bottom:-3px}.parts{padding:0 10px 9px;max-height:210px;overflow:auto;scrollbar-width:thin}.part{display:flex;align-items:center;width:100%;text-align:left;padding:8px 6px;background:transparent;border:0;border-radius:5px;color:#c2cdd8;font-size:11px}.part:hover,.part[aria-pressed=true]{background:#ffffff08}.part .name{flex:1}.part .state{font-size:11px;color:#8e9cac}
    footer{padding:10px 16px 12px;border-top:1px solid #ffffff0c;color:#778695;font-size:11px}.tools{display:flex;align-items:center;gap:6px;margin-bottom:8px}select{min-width:0;flex:1;width:100%;background:#1c242e;border:1px solid #ffffff12;color:#aebdcc;padding:5px 6px;border-radius:6px;font-size:11px}.refresh{background:transparent;color:#8e9cac;border:1px solid #ffffff12;border-radius:6px;padding:5px 8px;font-size:11px}.refresh:hover{color:#fff}.jump{background:transparent;border:0;padding:0;color:#a4b8cb;font-size:11px;margin-left:6px}
    .pill{display:flex;align-items:center;gap:9px;background:#171d25;border:1px solid #ffffff20;color:#d5dfe9;border-radius:10px;padding:11px 14px;box-shadow:0 8px 28px #0004;font-size:12px}.pill b{color:#aabed1;font-size:11px}.hidden{display:none!important}
    header:active,.drag-handle:active{cursor:grabbing}.drag-handle{display:none;position:absolute;z-index:3;top:11px;left:calc(50% - 13px);width:26px;height:25px;padding:0;border:0;border-radius:5px;background:#171d2599;color:#8fa0b1;cursor:grab;touch-action:none;font-size:16px}.car-only .drag-handle{display:block}
    .mode-toggle{border:1px solid #ffffff18;border-radius:6px;padding:4px 7px;background:transparent;color:#aabed1;font-size:11px}.mode-toggle:hover{background:#ffffff0b;color:#fff}.full-panel{display:none}
    .panel.car-only{width:270px;overflow:hidden}.car-only>header,.car-only>.meta,.car-only>.favorite-bar,.car-only>.favorite-message,.car-only>.views,.car-only>.stats,.car-only>.mileage,.car-only>.legend,.car-only>.notice,.car-only>.selection,.car-only>.details,.car-only>footer{display:none}.car-only canvas{height:194px}.car-only .hint{display:none}.car-only .full-panel{display:block;position:absolute;z-index:2;left:10px;top:10px;background:#171d25cc}.car-only .camera-tools{opacity:0;transition:opacity .15s}.car-only:hover .camera-tools,.car-only:focus-within .camera-tools{opacity:1}
    @media(hover:none){.car-only .camera-tools{opacity:1}}
    @media(max-width:600px){:host{top:62px;right:10px}.panel{max-height:calc(100dvh - 76px);width:318px}canvas{height:205px}.parts{max-height:160px}}
    @media(max-height:760px){:host{top:18px}.panel{max-height:calc(100dvh - 36px)}canvas{height:190px}.parts{max-height:145px}}
  `;
  function mount(){
    host=document.createElement('div');host.id='kaporta-3d-host';root=host.attachShadow({mode:'open'});
    // Constant markup only. All listing-provided strings are assigned with textContent.
    root.innerHTML=`<style>${style}</style><button class="pill hidden" title="3D şemayı aç"><b>3D</b><span>Kaporta şeması</span><span class="mini"></span></button>
      <section class="panel" role="region" aria-label="3D kaporta şeması"><header title="Paneli taşımak için sürükle"><div class="logo">3D</div><div class="grow"><strong>Kaporta</strong></div><button class="mode-toggle car-mode" aria-pressed="false" title="Yalnızca 3D aracı göster">Sadece 3D</button><button class="icon minimize" title="Küçült" aria-label="Paneli küçült">−</button></header>
      <div class="meta"><p class="title"></p><div class="bodyline"><strong class="bodyname"></strong></div><div class="source"></div></div>
      <div class="favorite-bar hidden"><button class="save-favorite">♡ Listeme ekle</button><button class="open-favorites">Favorilerim ve Harita ↗</button></div><p class="favorite-message" role="status"></p>
      <div class="scene"><button class="drag-handle" aria-label="Paneli taşı. Yön tuşlarıyla da taşıyabilirsiniz." title="Taşımak için sürükle">⠿</button><button class="mode-toggle full-panel" aria-label="Tam paneli göster" title="Tam paneli göster">↗ Panel</button><span class="hint">Döndürmek için sürükle · Parçayı seç</span><canvas></canvas><div class="camera-tools" role="group" aria-label="Görünüm kontrolleri"><button class="zoom-out" title="Uzaklaştır" aria-label="Uzaklaştır">−</button><button class="zoom-in" title="Yakınlaştır" aria-label="Yakınlaştır">+</button><button class="reset-view" title="Görünümü sıfırla" aria-label="Görünümü sıfırla">↺</button></div></div>
      <div class="views"><button data-view="front" class="active">Ön</button><button data-view="rear">Arka</button><button data-view="left">Sol</button><button data-view="right">Sağ</button><button data-view="top">Üst</button></div>
      <div class="stats"><button class="stat" data-status-filter="painted" aria-pressed="false" title="Boyalı parçaları vurgula"><strong class="painted count-painted">0</strong><span>Boyalı</span></button><button class="stat" data-status-filter="local" aria-pressed="false" title="Lokal boyalı parçaları vurgula"><strong class="local count-local">0</strong><span>Lokal boyalı</span></button><button class="stat" data-status-filter="replaced" aria-pressed="false" title="Değişen parçaları vurgula"><strong class="replaced count-replaced">0</strong><span>Değişen</span></button></div>
      <div class="mileage"><div class="mileage-top"><div><span class="mileage-label">Ortalama yıllık kullanım</span><strong class="annual-km"></strong></div><span class="mileage-score"></span></div><div class="mileage-basis"></div><div class="mileage-note">15.000 km/yıl referansı · Kullanım puanı</div></div><div class="legend"></div><div class="notice" role="status"></div><div class="selection" aria-live="polite"></div><details class="details"><summary><span>Parça durumu</span><span class="coverage"></span><i class="chevron" aria-hidden="true"></i></summary><div class="parts"></div></details>
      <footer><div class="tools"><select aria-label="Kasa tipi"><option value="">Otomatik kasa tipi</option></select><button class="refresh">Yenile</button></div>İlan beyanı · Temsili model<button class="jump">İlandaki şema ↗</button></footer></section>`;
    document.documentElement.append(host);
    for(const handle of [root.querySelector('header'),root.querySelector('.drag-handle')]){
      handle.addEventListener('pointerdown',event=>{
        const button=event.target.closest('button');
        if(event.button!==0||(button&&button!==handle))return;
        const rect=host.getBoundingClientRect();
        const drag={x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
        handle.setPointerCapture(event.pointerId);
        const move=e=>movePanel(drag.left+e.clientX-drag.x,drag.top+e.clientY-drag.y);
        const stop=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop);};
        handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop);
      });
    }
    root.querySelector('.drag-handle').addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
      event.preventDefault();const rect=host.getBoundingClientRect(),step=event.shiftKey?40:10;
      movePanel(rect.left+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0),rect.top+(event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0));
    });
    panelResize=new ResizeObserver(()=>{if(position)movePanel(position.x,position.y);});panelResize.observe(host);
    if(position)movePanel(position.x,position.y);
    viewer=new G.Viewer(root.querySelector('canvas'),select);
    for(const [id,label]of Object.entries(G.BODY_LABELS)){const option=document.createElement('option');option.value=id;option.textContent=label;root.querySelector('select').append(option);}
    root.querySelector('select').addEventListener('change',e=>{manual=e.target.value;render();});
    root.querySelectorAll('[data-status-filter]').forEach(button=>button.addEventListener('click',()=>{
      highlightStatus=highlightStatus===button.dataset.statusFilter?null:button.dataset.statusFilter;
      selected=null;viewer.highlight(highlightStatus);render();
    }));
    root.querySelector('.zoom-in').addEventListener('click',()=>viewer.zoomBy(.15));
    root.querySelector('.zoom-out').addEventListener('click',()=>viewer.zoomBy(-.15));
    root.querySelector('.reset-view').addEventListener('click',()=>{
      selected=null;highlightStatus=null;viewer.resetView();
      root.querySelectorAll('[data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view==='front'));
      render();
    });
    if(globalThis.KaportaFavorites&&globalThis.chrome?.runtime?.id){
      root.querySelector('.favorite-bar').classList.remove('hidden');
      root.querySelector('.save-favorite').addEventListener('click',async()=>{
        const currentRoot=root,button=currentRoot.querySelector('.save-favorite');
        button.disabled=true;
        try{
          const listing=KaportaFavorites.listing(document,data,location.href);
          const response=await chrome.runtime.sendMessage({type:'saveFavorite',listing});
          if(!response?.ok)throw Error(response?.error||'Kaydedilemedi.');
          if(root===currentRoot)currentRoot.querySelector('.favorite-message').textContent=response.value?.coords?'Favorilere eklendi · İlanın harita konumu kaydedildi.':listing.location?'Favorilere eklendi. Konum haritada aranıyor.':'Kaydedildi. İlan adresi okunamadı.';
          await updateFavoriteButton();
        }catch(error){if(root===currentRoot)currentRoot.querySelector('.favorite-message').textContent=error.message;}
        finally{button.disabled=false;}
      });
      root.querySelector('.open-favorites').addEventListener('click',async()=>{
        try{const response=await chrome.runtime.sendMessage({type:'openFavorites'});if(!response?.ok)throw Error(response?.error||'Harita açılamadı.');}
        catch(error){if(root)root.querySelector('.favorite-message').textContent=error.message;}
      });
    }
    root.querySelector('.refresh').addEventListener('click',()=>scan(true));
    root.querySelector('.car-mode').addEventListener('click',()=>setCarOnly(true));
    root.querySelector('.full-panel').addEventListener('click',()=>setCarOnly(false));
    setCarOnly(carOnly);
    root.querySelector('.minimize').addEventListener('click',()=>collapse(true));
    root.querySelector('.pill').addEventListener('click',()=>collapse(false));
    root.querySelector('.jump').addEventListener('click',()=>document.querySelector('.car-damage-info, .car-damage-info-list, .car-damage-info-wrapper, #car-damage-info, #classifiedDamage, [data-testid="car-damage"], [data-car-damage]')?.scrollIntoView({behavior:'smooth',block:'center'}));
    root.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{viewer.view(b.dataset.view);root.querySelectorAll('[data-view]').forEach(v=>v.classList.toggle('active',v===b));}));
    root.querySelector('.parts').addEventListener('click',e=>{const b=e.target.closest('[data-part]');if(b){select(b.dataset.part);viewer.select(b.dataset.part);}});
  }
  async function updateFavoriteButton(){
    if(!root||!globalThis.KaportaFavorites||!globalThis.chrome?.runtime?.id)return;
    const currentRoot=root,source=KaportaFavorites.identity(location.href);
    if(!source)return;
    try{
      const key='favorite:'+source.id,saved=(await chrome.storage.local.get(key))[key];
      if(root===currentRoot&&KaportaFavorites.identity(location.href)?.id===source.id){
        const button=currentRoot.querySelector('.save-favorite');
        button.textContent=saved?'♥ Kayıtlı · Güncelle':'♡ Listeme ekle';
        button.setAttribute('aria-label',saved?'Favori ilanı güncelle':'Listeme ekle');
      }
    }catch{if(root===currentRoot)currentRoot.querySelector('.favorite-message').textContent='Favoriler için eklentiyi ve ilanı yenileyin.';}
  }
  if(globalThis.chrome?.runtime?.id)chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&Object.keys(changes).some(key=>key.startsWith('favorite:')))updateFavoriteButton();
  });
  function movePanel(x,y){
    const rect=host.getBoundingClientRect();
    position={x:Math.max(8,Math.min(x,innerWidth-rect.width-8)),y:Math.max(8,Math.min(y,innerHeight-rect.height-8))};
    host.style.left=position.x+'px';host.style.top=position.y+'px';host.style.right='auto';
  }
  function keepInWindow(){if(host&&position)movePanel(position.x,position.y);}
  window.addEventListener('resize',keepInWindow);
  function setCarOnly(value){
    carOnly=value;
    root.querySelector('.panel').classList.toggle('car-only',value);
    root.querySelector('.car-mode').setAttribute('aria-pressed',String(value));
    viewer.draw();
  }
  function collapse(value){collapsed=value;root.querySelector('.panel').classList.toggle('hidden',value);root.querySelector('.pill').classList.toggle('hidden',!value);if(!value)viewer.draw();}
  function select(id){
    if(highlightStatus){highlightStatus=null;viewer.highlight(null);updateFilterButtons();}
    selected=id;const p=P.PARTS.find(p=>p.id===id);if(!p)return;
    root.querySelector('.selection').textContent=p.label+' · '+P.STATUSES[data.states[id]].label;
    root.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)));
  }
  function updateFilterButtons(){
    root.querySelectorAll('[data-status-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.statusFilter===highlightStatus)));
  }
  function render(){
    const body=manual||data.body||'sedan',parts=G.activeParts(body);
    const text=(s,v)=>root.querySelector(s).textContent=v;
    updateFavoriteButton();
    text('.title',data.title);root.querySelector('.title').title=data.title;
    text('.bodyname',G.BODY_LABELS[body]);
    const mileage=P.mileageSummary(data.specs),format=value=>Math.round(value).toLocaleString('tr-TR');
    text('.annual-km',mileage?format(mileage.annualKm)+' km/yıl':'Hesaplanamadı');
    text('.mileage-score',mileage?mileage.score+' / 100':'—');
    text('.mileage-basis',mileage?mileage.year+' model · '+format(mileage.km)+' km / '+mileage.years+' yıl':'İlandaki yıl ve kilometre bilgisi gerekli.');
    root.querySelector('.mileage').title='Yıllık km = kilometre / (bu yıl − model yılı). En az 1 yıl kabul edilir. Puan = min(100, 15.000 / yıllık km × 100).';
    text('.source',manual?'Kasa tipi elle seçildi':data.body?'':'Kasa tipi okunamadı · Temsili sedan');
    const counts={};Object.keys(P.STATUSES).forEach(s=>counts[s]=parts.filter(p=>data.states[p.id]===s).length);
    for(const s of ['painted','local','replaced'])text('.count-'+s,counts[s]);
    updateFilterButtons();
    const known=parts.length-counts.unknown;
    text('.coverage',known+' / '+parts.length+' okundu');
    text('.mini',(counts.painted+counts.local+counts.replaced)+' işlem');
    const warnings=[];
    if(!data.known) warnings.push('Boya/değişen verisi okunamadı. Parçalar belirtilmemiş olarak gösteriliyor.');
    else if(counts.unknown) warnings.push(counts.unknown+' parçanın durumu belirtilmemiş veya okunamadı.');
    if(!data.body&&!manual)warnings.push('Doğru kasa tipini aşağıdan seçebilirsin.');
    if(data.conflicts.length)warnings.push('Çelişkili parça bilgisi var; ilgili parçalar belirtilmemiş gösterildi.');
    const excluded=P.PARTS.filter(p=>!parts.includes(p)&&data.states[p.id]!=='unknown');
    if(excluded.length)warnings.push('Bu kasa ile eşleşmeyen ilan parçaları: '+excluded.map(p=>p.label).join(', ')+'.');
    text('.notice',warnings.join(' '));
    const legend=root.querySelector('.legend');legend.replaceChildren();
    for(const s of ['original','unknown']){const span=document.createElement('span'),dot=document.createElement('i');dot.className='dot';dot.style.background=P.STATUSES[s].color;span.append(dot,document.createTextNode(P.STATUSES[s].label+' '+counts[s]));legend.append(span);}
    const list=root.querySelector('.parts');list.replaceChildren();
    const order={replaced:0,painted:1,local:2,unknown:3,original:4};
    [...parts].sort((a,b)=>order[data.states[a.id]]-order[data.states[b.id]]).forEach(p=>{
      const s=data.states[p.id],button=document.createElement('button');button.className='part';button.dataset.part=p.id;button.setAttribute('aria-pressed',String(selected===p.id));
      const dot=document.createElement('i');dot.className='dot';dot.style.background=P.STATUSES[s].color;
      const name=document.createElement('span');name.className='name';name.textContent=p.label;
      const state=document.createElement('span');state.className='state';state.textContent=P.STATUSES[s].label;
      button.title=data.evidence[p.id]||'Bu parça için açık beyan okunamadı';button.append(dot,name,state);list.append(button);
    });
    viewer.update(body,data.states);if(selected&&parts.some(p=>p.id===selected))select(selected);else{selected=null;viewer.select(null);text('.selection',highlightStatus?P.STATUSES[highlightStatus].label+' · '+counts[highlightStatus]+' parça vurgulanıyor':'');}
  }
  function scan(force=false){
    const next=P.read(document);
    const demo=document.querySelector('meta[name="kaporta-demo"]');
    const car=next.body||next.hasDamageSection||(/\/ilan\/vasita-(otomobil|arazi|minivan|ticari-arac)/.test(location.pathname)&&Object.keys(next.specs).length);
    if(!demo&&!car){if(host){viewer.destroy();panelResize?.disconnect();host.remove();host=root=viewer=null;signature='';}return;}
    if(location.pathname!==lastPath){manual='';selected=null;highlightStatus=null;viewer?.highlight(null);signature='';lastPath=location.pathname;if(root)root.querySelector('select').value='';}
    data=next;const sig=JSON.stringify(next);
    if(!host)mount();if(!force&&sig===signature)return;signature=sig;render();
  }
  const observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;scan();},240);});
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','data-status','data-state','data-part']});
  const navTimer=setInterval(()=>{if(location.pathname!==lastPath)scan(true);},1500);
  window.addEventListener('pagehide',()=>{observer.disconnect();panelResize?.disconnect();window.removeEventListener('resize',keepInWindow);clearInterval(navTimer);clearTimeout(timer);viewer?.destroy();});
  scan();
})();
