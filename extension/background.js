'use strict';
importScripts('favorites-core.js');
const F = KaportaFavorites;
let writes = Promise.resolve();
let searches = Promise.resolve();
const keyFor = id => 'favorite:' + id;
const validId = id => /^(sahibinden|arabam):\d{6,}$/.test(id);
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
    const coords = previous?.coords?.kind === 'manual' || previous?.location === location ? previous?.coords : null;
    const record = {...previous, ...listing, location, coords, createdAt: previous?.createdAt || Date.now(), updatedAt: Date.now()};
    await chrome.storage.local.set({[key]: record});
    return record;
  }
  if (!validId(message.id)) throw Error('Geçersiz ilan.');
  const key = keyFor(message.id);
  const record = (await chrome.storage.local.get(key))[key];
  if (!record) throw Error('İlan favorilerde bulunamadı.');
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
    if ('coords' in message.patch) {
      patch.coords = F.point(message.patch.coords);
      if (!patch.coords) throw Error('Geçerli harita konumu gerekli.');
      patch.locationState = 'located';
    }
    if ('location' in message.patch) patch.location = F.clean(message.patch.location);
    await chrome.storage.local.set({[key]: {...record, ...patch, updatedAt: Date.now()}});
    return {...record, ...patch};
  }
  throw Error('İşlem desteklenmiyor.');
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  const page = sender.url?.startsWith(chrome.runtime.getURL('favorites.html'));
  const source = F.identity(sender.url);
  let task;
  if (message.type === 'openFavorites') task = chrome.runtime.openOptionsPage();
  else if (message.type === 'searchLocation' && page) task = enqueueSearch(message.query);
  else if (message.type === 'fetchQuickListing' && F.listPage(sender.url)) {
    const target = F.identity(message.url);
    if (target?.site !== 'sahibinden') return;
    task = fetch(target.url, {credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(10000)}).then(async response => {
      if (!response.ok || F.identity(response.url)?.id !== target.id) throw Error('İlan bilgileri alınamadı.');
      if (Number(response.headers.get('content-length')) > 3000000) throw Error('İlan sayfası çok büyük.');
      const html = await response.text();
      if (html.length > 3000000) throw Error('İlan sayfası çok büyük.');
      return {html, url:response.url};
    });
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
