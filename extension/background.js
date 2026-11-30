'use strict';
importScripts('favorites-core.js');
const F = KaportaFavorites;
let writes = Promise.resolve();
let searches = Promise.resolve();
let refreshes = Promise.resolve();
const keyFor = id => 'favorite:' + id;
const validId = id => /^(sahibinden|arabam):\d{6,}$/.test(id);
const trackingStatuses = new Set(['new', 'contact', 'contacted', 'viewed', 'rejected']);
async function searchLocation(query) {
  query = F.clean(query, 250);
  if (query.length < 3) throw Error('En az 3 karakterlik konum yazın.');
  const key = 'geocode:' + query.toLocaleLowerCase('tr-TR');
  const cached = (await chrome.storage.local.get(key))[key];
  if (cached?.expires > Date.now()) return cached.results;
  // Serialize requests and cache results across map tabs and worker restarts.
  const previous = (await chrome.storage.local.get('geocodeLastRequest')).geocodeLastRequest || 0;
  await new Promise(resolve => setTimeout(resolve, Math.max(0, 1100 - (Date.now() - previous))));
  await chrome.storage.local.set({geocodeLastRequest: Date.now()});
  const params = new URLSearchParams({q: query + ', Türkiye', limit: '5'});
  const response = await fetch('https://photon.komoot.io/api/?' + params, {signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw Error('Konum servisine ulaşılamadı. Biraz sonra tekrar deneyin veya haritada işaretleyin.');
  const results = F.candidates(await response.json());
  await chrome.storage.local.set({[key]: {results, expires: Date.now() + 30 * 86400000}});
  return results;
}
function enqueueSearch(query) {
  const result = searches.then(() => searchLocation(query));
  searches = result.catch(() => {});
  return result;
}
async function write(message) {
  if (message.type === 'saveFavorite' || message.type === 'saveQuickFavorite') {
    const listing = F.sanitize(message.listing);
    const key = keyFor(listing.id);
    const previous = (await chrome.storage.local.get(key))[key];
    if (message.type === 'saveQuickFavorite' && previous) {
      for (const field of ['title','price','year','km','model','body','location','city']) if (!listing[field]) listing[field] = previous[field] || '';
    }
    const location = previous?.coords?.kind === 'manual' ? previous.location : listing.location || previous?.location || '';
    const coords = previous?.coords?.kind === 'manual' ? previous.coords : listing.coords || (previous?.location === location ? previous?.coords : null);
    const record = {...previous, ...listing, location, coords, createdAt: previous?.createdAt || Date.now(), updatedAt: Date.now()};
    if (message.type === 'saveFavorite') {record.detailsUpdatedAt=Date.now();record.refreshStatus=['location','year','km'].every(field=>listing[field])?'updated':'partial';record.refreshError='';}
    await chrome.storage.local.set({[key]: record});
    return record;
  }
  if (!validId(message.id)) throw Error('Geçersiz ilan.');
  const key = keyFor(message.id);
  const record = (await chrome.storage.local.get(key))[key];
  if (!record) throw Error('İlan favorilerde bulunamadı.');
  if (message.type === 'completeFavorite') {
    const listing = F.sanitize(message.listing);
    const merged = {...record};
    for (const field of ['title','price','year','km','model','body','location','city']) {
      if (listing[field] && !(field === 'title' && listing.title === 'Araç ilanı') && !(record.coords?.kind === 'manual' && ['location','city'].includes(field))) merged[field] = listing[field];
    }
    if (record.coords?.kind !== 'manual') merged.coords = listing.coords || (merged.location === record.location ? record.coords : null);
    merged.locationState = merged.coords ? 'located' : merged.location ? 'unresolved' : 'missing';
    merged.url = listing.url;
    merged.updatedAt = Date.now();
    merged.detailsUpdatedAt = Date.now();
    merged.refreshError = '';
    const missing = ['location','year','km'].filter(field=>!listing[field]);
    merged.refreshStatus = missing.length ? 'partial' : 'updated';
    await chrome.storage.local.set({[key]:merged});
    return {record:merged,complete:!missing.length,missing};
  }
  if (message.type === 'refreshFailed') {
    const updated = {...record,refreshStatus:'failed',refreshError:F.clean(message.error,300)};
    await chrome.storage.local.set({[key]:updated});
    return updated;
  }
  if (message.type === 'removeFavorite') {
    await chrome.storage.local.remove(key);
    return record;
  }
  if (message.type === 'patchFavorite') {
    const patch = {};
    if ('planned' in message.patch) {
      patch.planned = Boolean(message.patch.planned);
      patch.visitOrder = message.patch.planned ? record.visitOrder || Date.now() : null;
    }
    if ('visitOrder' in message.patch && Number.isFinite(message.patch.visitOrder)) patch.visitOrder = message.patch.visitOrder;
    if ('coords' in message.patch && message.patch.coords?.kind !== 'manual' && (record.coords?.kind === 'manual' || ('expectedLocation' in message.patch && record.location !== message.patch.expectedLocation))) return record;
    if ('coords' in message.patch) {
      patch.coords = F.point(message.patch.coords);
      if (!patch.coords) throw Error('Geçerli harita konumu gerekli.');
      patch.locationState = 'located';
    }
    if ('location' in message.patch) patch.location = F.clean(message.patch.location);
    if ('trackingStatus' in message.patch) {
      if (!trackingStatuses.has(message.patch.trackingStatus)) throw Error('Geçersiz araç durumu.');
      patch.trackingStatus = message.patch.trackingStatus;
    }
    if ('note' in message.patch) patch.note = F.clean(message.patch.note, 2000);
    await chrome.storage.local.set({[key]: {...record, ...patch, updatedAt: Date.now()}});
    return {...record, ...patch};
  }
  throw Error('İşlem desteklenmiyor.');
}
function enqueueWrite(message) {
  const task = writes.then(()=>write(message));
  writes = task.catch(()=>{});
  return task;
}
async function readListingTab(target) {
  let tab;
  try {
    // Only this temporary tab is closed; the user's existing listing tabs are untouched.
    tab = await chrome.tabs.create({url:target.url,active:false});
    const deadline = Date.now()+32000;
    while (Date.now()<deadline) {
      const current = await chrome.tabs.get(tab.id);
      if (current.status === 'complete') {
        const actual = F.identity(current.url);
        if (actual && actual.id !== target.id) throw Error('İlan başka bir sayfaya yönlendirildi.');
        if (actual?.id === target.id) {
          let response;
          try { response = await chrome.tabs.sendMessage(tab.id,{type:'readFavoriteListing',id:target.id}); }
          catch { /* Content scripts may still be initializing after navigation. */ }
          if (response?.ok && F.identity(response.value?.url)?.id === target.id) return response.value;
          if (response && !response.ok) throw Error(response.error || 'İlan okunamadı.');
        }
      }
      await new Promise(resolve=>setTimeout(resolve,600));
    }
    throw Error('İlan süresinde yüklenemedi. Site doğrulaması veya erişim engeli olabilir.');
  } finally {
    if (tab?.id != null) await chrome.tabs.remove(tab.id).catch(()=>{});
  }
}
async function refreshFavorite(target) {
  const exists = (await chrome.storage.local.get(keyFor(target.id)))[keyFor(target.id)];
  if (!exists) throw Error('İlan favorilerde bulunamadı.');
  try {
    const listing = await readListingTab(target);
    const result = await enqueueWrite({type:'completeFavorite',id:target.id,listing});
    let record = result.record;
    if (!record.coords && record.location && record.city) {
      try {
        const normalize = value => F.clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i');
        const parts = record.location.split(',').map(s=>s.trim()).filter(Boolean);
        const queries = [...new Set([record.location, ...(record.site==='sahibinden' ? [parts.slice(0,2).reverse().join(', '),record.city] : [record.city])])];
        for (const query of queries) {
          const results = await enqueueSearch(query);
          const point = results.find(candidate=>normalize(candidate.label).includes(normalize(record.city)));
          if (!point) continue;
          record = await enqueueWrite({type:'patchFavorite',id:target.id,patch:{coords:point,expectedLocation:record.location}});
          break;
        }
      } catch(error) {
        // Keep the listing update and expose geocoding failure separately.
        result.locationError = error.message;
      }
    }
    return {...result,record,mapped:Boolean(record.coords),complete:result.complete && Boolean(record.coords)};
  } catch (error) {
    await enqueueWrite({type:'refreshFailed',id:target.id,error:error.message}).catch(()=>{});
    throw error;
  }
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  const page = sender.url?.startsWith(chrome.runtime.getURL('favorites.html'));
  const source = F.identity(sender.url);
  let task;
  if (message.type === 'openFavorites') task = chrome.runtime.openOptionsPage();
  else if (message.type === 'searchLocation' && page) task = enqueueSearch(message.query);
  else if (message.type === 'refreshFavorite' && (page || F.listPage(sender.url))) {
    const target = F.identity(message.url);
    if (!target || (!page && target.site !== 'sahibinden')) return;
    task = refreshes.then(() => refreshFavorite(target));
    refreshes = task.catch(() => {});
  }
  else if (message.type === 'saveQuickFavorite' && F.listPage(sender.url) && F.identity(message.listing?.url)?.site === 'sahibinden') {
    task = writes.then(() => write(message));
    writes = task.catch(() => {});
  }
  else if (['saveFavorite', 'patchFavorite', 'removeFavorite'].includes(message.type)) {
    if (!page && (message.type !== 'saveFavorite' || source?.id !== F.identity(message.listing?.url)?.id)) return;
    task = writes.then(() => write(message));
    writes = task.catch(() => {});
  } else return;
  Promise.resolve(task).then(value => respond({ok: true, value})).catch(error => respond({ok: false, error: error.message || 'İşlem tamamlanamadı.'}));
  return true;
});
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
