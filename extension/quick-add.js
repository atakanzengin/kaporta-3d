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
    mount.button.textContent = exists ? '✓ Kaporta’da kayıtlı' : '+ Kaporta’ya ekle';
    mount.button.title = exists ? 'Kaydı güncellemek ve eksik bilgileri tamamlamak için tıkla' : 'Kaporta 3D favorilerine ekle';
    mount.button.setAttribute('aria-label', mount.button.textContent);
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
    style.textContent = `:host{display:block;margin-top:6px;max-width:100%;line-height:1.3}button{font:500 11px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-sizing:border-box;border:1px solid #c7dace;border-radius:6px;padding:5px 8px;background:#f1f7f2;color:#315b40;white-space:nowrap;cursor:pointer}button:hover{background:#e3eee6}button:focus-visible{outline:2px solid #386d4b;outline-offset:2px}button:disabled{opacity:.65;cursor:wait}button[data-saved=true]{background:#fff;color:#557563;border-color:#dbe5de}.status{display:block;max-width:230px;white-space:normal;font:10px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#65796c;margin-top:3px}.status:empty{display:none}`;
    const button = document.createElement('button');
    button.type = 'button';
    const status = document.createElement('span');
    status.className = 'status';
    status.setAttribute('role','status');
    shadow.append(style,button,status);
    target.append(host);
    const state = {host,button,status,id:source.id,busy:false};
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
      button.textContent = 'Ekleniyor…';
      status.textContent = '';
      try {
        const listing = F.cardListing(row,current.url);
        await request({type:'saveQuickFavorite',listing});
        saved.add(current.id);
        if (!listing.location || !listing.year || !listing.km) {
          button.textContent = '✓ Eklendi · Bilgiler alınıyor…';
          try {
            const detail = await request({type:'fetchQuickListing',url:current.url});
            const doc = new DOMParser().parseFromString(detail.html,'text/html');
            const data = KaportaParser.read(doc);
            const extra = F.listing(doc,data,detail.url);
            if (!extra?.location && !extra?.year && !extra?.km) throw Error('Eksik ilan bilgisi');
            const complete = {...listing};
            for (const field of ['title','price','year','km','model','body','location','city']) {
              if (extra[field] && (field !== 'title' || extra.title !== 'Araç ilanı')) complete[field] = extra[field];
            }
            await request({type:'saveQuickFavorite',listing:complete});
            status.textContent = 'Favorilere eklendi.';
          } catch {
            status.textContent = 'Kaydedildi. Eksik bilgileri ilanı açarak güncelleyebilir, konumu haritada ekleyebilirsin.';
          }
        } else status.textContent = 'Favorilere eklendi.';
      } catch (error) {
        status.textContent = error.message || 'Kaydedilemedi. Tekrar deneyin.';
      } finally {
        state.busy = false;
        button.disabled = false;
        update(state);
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
