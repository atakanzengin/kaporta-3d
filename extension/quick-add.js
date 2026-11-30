(() => {
  'use strict';
  const F = globalThis.KaportaFavorites;
  if (!F || !F.listPage(location.href) || !globalThis.chrome?.runtime?.id || document.documentElement.dataset.kaportaQuickAdd) return;
  document.documentElement.dataset.kaportaQuickAdd = 'true';
  let saved = new Set();
  let timer;
  const mounts = new Map();
  async function request(message) {
    const response = await chrome.runtime.sendMessage(message);
    if (!response?.ok) throw Error(response?.error || 'Eklentiyi ve bu sayfayı yenileyin.');
    return response.value;
  }
  function sourceFor(row) {
    for (const link of row.querySelectorAll('a[href]')) {
      const source = F.identity(link.href);
      if (source?.site === 'sahibinden') return source;
    }
    return null;
  }
  function update(mount) {
    if (mount.busy) return;
    const exists = saved.has(mount.id);
    mount.button.textContent = exists ? '✓ Kaporta' : '+ Kaporta';
    mount.button.title = mount.lastMessage || (exists ? 'Kaporta’da kayıtlı · Bilgilerini güncelle' : 'Kaporta 3D favorilerine ekle');
    mount.button.setAttribute('aria-label',exists ? 'Kaporta’da kayıtlı, güncelle' : 'Kaporta 3D favorilerine ekle');
    mount.button.dataset.saved = String(exists);
  }
  function mount(row, source) {
    const old = mounts.get(row);
    if (old?.id === source.id && old.host.isConnected) return;
    old?.host.remove();
    const target = row.querySelector('.searchResultsTitleValue, .favorite-classified-list-card__right, .favorite-classified-list-card__mobile-actions') || row;
    const host = document.createElement('span');
    host.className = 'kaporta-quick-add';
    const shadow = host.attachShadow({mode:'open'});
    const style = document.createElement('style');
    style.textContent = `:host{display:inline-flex;vertical-align:middle;position:relative;margin:0 0 0 6px;line-height:1;max-width:100%}button{font:500 10px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-sizing:border-box;width:68px;height:21px;border:1px solid #dce4de;border-radius:5px;padding:0 5px;background:#f7faf7;color:#52735b;white-space:nowrap;cursor:pointer;vertical-align:middle}button:hover{background:#eaf2ec;border-color:#a8c5b1;color:#315b40}button:focus-visible{outline:2px solid #386d4b;outline-offset:2px}button:disabled{opacity:.65;cursor:wait}button[data-saved=true]{background:transparent;color:#7a8a7d;border-color:transparent}.status{position:absolute;z-index:9999;top:27px;left:0;box-sizing:border-box;width:220px;padding:8px 10px;border:1px solid #dce5df;border-radius:7px;background:#fff;box-shadow:0 4px 16px #173c2322;white-space:normal;text-align:left;font:11px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#506757;pointer-events:none}.status:empty,.status[hidden]{display:none}:host([data-align=end]) .status{left:auto;right:0}`;
    const button = document.createElement('button');
    button.type = 'button';
    const status = document.createElement('span');
    status.className = 'status';
    status.setAttribute('role','status');
    shadow.append(style,button,status);
    if(target.matches('.favorite-classified-list-card__right, .favorite-classified-list-card__mobile-actions'))host.dataset.align='end';
    target.append(host);
    const state = {host,button,status,id:source.id,busy:false,lastMessage:'',toastTimer:null};
    mounts.set(row,state);
    update(state);
    // Cards often navigate on their own click handler. Keep this action local.
    host.addEventListener('click', event => event.stopPropagation());
    button.addEventListener('click', async event => {
      event.preventDefault();
      event.stopPropagation();
      if (state.busy) return;
      const current = sourceFor(row);
      if (!current || current.id !== state.id) { scan(); return; }
      state.busy = true;
      button.disabled = true;
      button.textContent = '··· Kaporta';
      clearTimeout(state.toastTimer);
      status.hidden=false;
      status.textContent = '';
      state.lastMessage='';
      try {
        const listing = F.cardListing(row,current.url);
        await request({type:'saveQuickFavorite',listing});
        saved.add(current.id);
        button.textContent = '··· Kaporta';
        try {
          const result = await request({type:'refreshFavorite',url:current.url});
          status.textContent = result.complete ? 'Bilgileri ve harita konumu tamamlandı.' : 'Kaydedildi. İlanda bazı bilgiler bulunamadı; harita ekranından topluca yeniden deneyebilirsin.';
        } catch (error) {
          status.textContent = 'Kaydedildi, güncellenemedi: ' + error.message;
        }
      } catch (error) {
        status.textContent = error.message || 'Kaydedilemedi. Tekrar deneyin.';
      } finally {
        state.busy = false;
        button.disabled = false;
        state.lastMessage=status.textContent;
        update(state);
        state.toastTimer=setTimeout(()=>{status.hidden=true;},4500);
      }
    });
  }
  function scan() {
    if (!F.listPage(location.href)) {
      for (const state of mounts.values()) state.host.remove();
      mounts.clear();
      return;
    }
    for (const [row,state] of mounts) if (!row.isConnected) {state.host.remove();mounts.delete(row);}
    const favorites = [...document.querySelectorAll('.favorite-classified-list-card')];
    const carIds = new Set(favorites.filter(row => /Otomobil|Arazi.*SUV|Minivan/i.test(row.querySelector('.favorite-classified-list-card__breadcrumb')?.textContent || '')).map(sourceFor).filter(Boolean).map(source => source.id));
    const eligible = new Set();
    for (const row of document.querySelectorAll('tr.searchResultsItem, .favorite-classified-list-card')) {
      const source = sourceFor(row);
      if (!source) continue;
      if (!/\/ilan\/vasita-(otomobil|arazi-suv-pickup|minivan-panelvan)-/.test(source.url) && !carIds.has(source.id)) continue;
      eligible.add(row);
      mount(row,source);
    }
    for (const [row,state] of mounts) if (!eligible.has(row)) {state.host.remove();mounts.delete(row);}
  }
  chrome.storage.local.get(null).then(storage => {
    saved = new Set(Object.entries(storage).filter(([key,value]) => key.startsWith('favorite:') && F.identity(value?.url)?.id === value.id).map(([,value]) => value.id));
    for (const state of mounts.values()) update(state);
  }).catch(() => {});
  chrome.storage.onChanged.addListener((changes,area) => {
    if (area !== 'local') return;
    for (const [key,change] of Object.entries(changes)) {
      if (!key.startsWith('favorite:')) continue;
      const id = key.slice('favorite:'.length);
      if (change.newValue) saved.add(id); else saved.delete(id);
    }
    for (const state of mounts.values()) update(state);
  });
  new MutationObserver(() => {clearTimeout(timer);timer=setTimeout(scan,180);}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
  scan();
})();
