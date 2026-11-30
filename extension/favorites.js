(() => {
  'use strict';
  const F = KaportaFavorites;
  const $ = selector => document.querySelector(selector);
  const map = L.map('map').setView([39.1, 34.8], 6);
  maplibregl.setWorkerUrl(chrome.runtime.getURL('vendor/maplibre-gl-csp-worker.js'));
  L.maplibreGL({
    style: 'https://tiles.openfreemap.org/styles/positron',
    attribution: '<a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  const pins = L.layerGroup().addTo(map);
  let items = [];
  let selected = null;
  let editing = null;
  let pending = null;
  let editPin = null;
  let locating = false;
  let searchSequence = 0;
  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function button(text, action, className) {
    const element = node('button', text, className);
    element.type = 'button';
    element.addEventListener('click', () => Promise.resolve().then(action).catch(reportError));
    return element;
  }
  function link(text, url) {
    const element = node('a', text);
    element.href = url;
    element.target = '_blank';
    element.rel = 'noreferrer';
    return element;
  }
  function reportError(error) { $('#message').textContent = error.message || 'İşlem tamamlanamadı.'; }
  async function request(message) {
    const response = await chrome.runtime.sendMessage(message);
    if (!response?.ok) throw Error(response?.error || 'Eklentiyi yeniden yükleyip bu sayfayı yenileyin.');
    return response.value;
  }
  async function patch(id, value) {
    await request({type: 'patchFavorite', id, patch: value});
    await load();
  }
  function plannedItems() {
    return items.filter(item => item.planned).sort((a, b) => (a.visitOrder || a.createdAt) - (b.visitOrder || b.createdAt) || a.id.localeCompare(b.id));
  }
  function visibleItems() {
    const query = $('#search').value.toLocaleLowerCase('tr-TR').trim();
    const source = $('#source').value;
    const view = $('#view').value;
    const filtered = items.filter(item => (!source || item.site === source) && (view !== 'planned' || item.planned) && (view !== 'unlocated' || !F.point(item.coords)) && [item.title, item.model, item.location, item.price].join(' ').toLocaleLowerCase('tr-TR').includes(query));
    return filtered.sort(view === 'planned' ? (a, b) => (a.visitOrder || a.createdAt) - (b.visitOrder || b.createdAt) : (a, b) => b.createdAt - a.createdAt);
  }
  function focus(item) {
    selected = item.id;
    if (item.coords) map.setView([item.coords.lat, item.coords.lng], 13);
    render();
    const card = document.querySelector('[data-id="' + item.id + '"]');
    card?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
  function card(item) {
    const element = node('article', null, 'card' + (selected === item.id ? ' selected' : ''));
    element.dataset.id = item.id;
    element.append(node('span', item.site === 'sahibinden' ? 'Sahibinden' : 'arabam.com', 'site'));
    const heading = node('h2');
    heading.append(link(item.title || item.model || 'Araç ilanı', item.url));
    element.append(heading, node('p', item.price || 'Fiyat okunamadı', 'price'));
    element.append(node('p', [item.year && item.year + ' model', item.km && item.km.replace(/\s*km$/i, '') + ' km', item.body].filter(Boolean).join(' · '), 'specs'));
    element.append(node('p', item.location || 'Konum belirtilmemiş', 'location'));
    element.append(node('p', !item.coords ? 'Haritada konum gerekli' : item.coords.kind === 'manual' ? 'Elle işaretlenen konum' : 'Yaklaşık ilan konumu', 'location-label'));
    const plan = node('label', null, 'plan');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = Boolean(item.planned);
    checkbox.addEventListener('change', async () => {
      checkbox.disabled = true;
      try { await patch(item.id, {planned: checkbox.checked}); }
      catch (error) { checkbox.checked = !checkbox.checked; reportError(error); }
      finally { checkbox.disabled = false; }
    });
    plan.append(checkbox, document.createTextNode('Ziyaret listeme ekle'));
    const actions = node('div', null, 'card-actions');
    const show = button('Haritada göster', () => focus(item));
    show.disabled = !item.coords;
    actions.append(show, button('Konumu düzenle', () => startEditing(item)), link('İlanı aç ↗', item.url));
    actions.append(button('Kaldır', async () => {
      await request({type: 'removeFavorite', id: item.id});
      $('#message').textContent = 'İlan favorilerden kaldırıldı.';
      if (editing === item.id) endEditing();
      await load();
    }, 'remove'));
    element.append(plan, actions);
    return element;
  }
  function renderMap(visible) {
    pins.clearLayers();
    const grouped = new Map();
    for (const item of visible) {
      if (!F.point(item.coords)) continue;
      const key = item.coords.lat.toFixed(5) + ',' + item.coords.lng.toFixed(5);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(item);
    }
    const plan = plannedItems();
    for (const group of grouped.values()) {
      const item = group[0];
      const coordinates = [item.coords.lat, item.coords.lng];
      const planned = group.some(entry => entry.planned);
      const number = group.length > 1 ? group.length : planned ? plan.findIndex(entry => entry.id === item.id) + 1 : '•';
      const iconElement = node('span', String(number));
      const icon = L.divIcon({className: 'pin' + (planned ? ' planned' : ''), html: iconElement, iconSize: [28, 28], iconAnchor: [14, 14]});
      const marker = L.marker(coordinates, {icon, title: group.length > 1 ? group.length + ' ilan aynı konumda' : item.title}).addTo(pins);
      if (group.some(entry => entry.coords.kind !== 'manual')) L.circleMarker(coordinates, {radius: 22, color: '#809d85', dashArray: '3 5', weight: 1, fill: false, interactive: false}).addTo(pins);
      const popup = node('div');
      for (const entry of group) {
        const detail = node('div', null, 'popup-item');
        const title = link(entry.title || 'Araç ilanı', entry.url);
        title.className = 'popup-title';
        detail.append(title, node('div', [entry.price, entry.year, entry.km].filter(Boolean).join(' · '), 'popup-info'));
        detail.append(node('div', entry.coords.kind === 'manual' ? 'Elle işaretlendi' : 'Yaklaşık konum', 'popup-info'), button('Listede göster', () => focus(entry)));
        popup.append(detail);
      }
      marker.bindPopup(popup);
      if (group.some(entry => entry.id === selected)) marker.openPopup();
    }
  }
  async function moveVisit(index, direction) {
    const plan = plannedItems();
    const target = index + direction;
    if (!plan[target]) return;
    [plan[index], plan[target]] = [plan[target], plan[index]];
    for (let i = 0; i < plan.length; i++) await request({type: 'patchFavorite', id: plan[i].id, patch: {visitOrder: i + 1}});
    await load();
  }
  function renderRoute() {
    const plan = plannedItems();
    $('#route-panel').hidden = !plan.length;
    $('#route-list').replaceChildren();
    plan.forEach((item, index) => {
      const row = node('li', item.title || item.model);
      const up = button('↑', () => moveVisit(index, -1));
      up.setAttribute('aria-label', item.title + ' yukarı taşı');
      up.disabled = index === 0;
      const down = button('↓', () => moveVisit(index, 1));
      down.setAttribute('aria-label', item.title + ' aşağı taşı');
      down.disabled = index === plan.length - 1;
      row.append(up, down);
      $('#route-list').append(row);
    });
    $('#route-links').replaceChildren();
    const routes = F.routes(plan);
    for (const route of routes) $('#route-links').append(link(routes.length === 1 ? 'Google Maps’te yol tarifi ↗' : route.first + '–' + route.last + '. ziyaret için yol tarifi ↗', route.url));
    $('#route-warning').textContent = plan.some(item => !item.coords) ? 'Yol tarifi için listedeki tüm araçların konumunu belirle.' : 'Yaklaşık konumları yola çıkmadan önce satıcıdan doğrula.';
  }
  function render() {
    const visible = visibleItems();
    $('#summary').textContent = items.length + ' favori · ' + items.filter(item => item.coords).length + ' konum · ' + plannedItems().length + ' ziyaret';
    $('#empty').hidden = Boolean(items.length);
    $('#list').replaceChildren(...visible.map(card));
    if (items.length && !visible.length) $('#list').append(node('p', 'Bu filtreye uygun ilan bulunamadı.', 'muted'));
    renderRoute();
    renderMap(visible);
    $('#locate-missing').disabled = locating || !items.some(item => !item.coords && item.location);
  }
  async function load() {
    const storage = await chrome.storage.local.get(null);
    items = Object.entries(storage).filter(([key, value]) => key.startsWith('favorite:') && F.identity(value?.url)?.id === value.id).map(([, value]) => ({...value, coords: F.point(value.coords)}));
    if (editing && !items.some(item => item.id === editing)) endEditing();
    render();
  }
  function fit() {
    const points = visibleItems().filter(item => item.coords).map(item => [item.coords.lat, item.coords.lng]);
    if (points.length) map.fitBounds(points, {padding: [50, 50], maxZoom: 13});
    else map.setView([39.1, 34.8], 6);
  }
  function setPoint(value) {
    pending = F.point(value);
    if (!pending) return;
    if (editPin) map.removeLayer(editPin);
    editPin = L.marker([pending.lat, pending.lng], {draggable: true, icon: L.divIcon({className: 'pin planned', html: '<span>✚</span>', iconSize: [28, 28], iconAnchor: [14, 14]})}).addTo(map);
    editPin.on('dragend', () => {
      const coordinates = editPin.getLatLng();
      setPoint({lat: coordinates.lat, lng: coordinates.lng, kind: 'manual', label: $('#location-search').value});
    });
    $('#point-label').textContent = (pending.kind === 'manual' ? 'Elle işaretlendi · ' : 'Yaklaşık adres sonucu · ') + pending.lat.toFixed(5) + ', ' + pending.lng.toFixed(5);
    $('#save-location').disabled = false;
  }
  function startEditing(item) {
    endEditing();
    editing = item.id;
    $('#editor').hidden = false;
    $('#editing-title').textContent = item.title;
    $('#location-search').value = item.location;
    if (item.coords) {
      setPoint(item.coords);
      map.setView([item.coords.lat, item.coords.lng], 14);
    }
    $('#editor').scrollIntoView({block: 'nearest', behavior: 'smooth'});
    $('#location-search').focus();
  }
  function endEditing() {
    editing = null;
    pending = null;
    searchSequence++;
    if (editPin) map.removeLayer(editPin);
    editPin = null;
    $('#editor').hidden = true;
    $('#location-results').replaceChildren();
    $('#point-label').textContent = '';
    $('#save-location').disabled = true;
  }
  $('#location-form').addEventListener('submit', async event => {
    event.preventDefault();
    const sequence = ++searchSequence;
    const current = editing;
    $('#location-results').textContent = 'Konum aranıyor…';
    try {
      const results = await request({type: 'searchLocation', query: $('#location-search').value});
      if (sequence !== searchSequence || editing !== current) return;
      $('#location-results').replaceChildren();
      if (!results.length) $('#location-results').textContent = 'Sonuç bulunamadı. İl/ilçe ekle veya haritada tıklayarak işaretle.';
      for (const result of results) $('#location-results').append(button(result.label, () => {
        setPoint(result);
        map.setView([result.lat, result.lng], 14);
      }));
    } catch (error) {
      if (sequence === searchSequence) $('#location-results').textContent = error.message;
    }
  });
  $('#save-location').addEventListener('click', async () => {
    if (!editing || !pending) return;
    $('#save-location').disabled = true;
    try {
      await patch(editing, {coords: pending, location: $('#location-search').value.trim() || pending.label});
      endEditing();
      $('#message').textContent = 'Konum kaydedildi.';
    } catch (error) { $('#save-location').disabled = false; reportError(error); }
  });
  map.on('click', event => {
    if (!editing) return;
    setPoint({lat: event.latlng.lat, lng: event.latlng.lng, kind: 'manual', label: $('#location-search').value});
  });
  async function locateMissing() {
    if (locating) return;
    locating = true;
    render();
    const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i');
    let found = 0;
    try {
      const missing = items.filter(item => !item.coords && item.location && item.city);
      if (!missing.length) return;
      for (let i = 0; i < missing.length; i++) {
        const item = missing[i];
        $('#message').textContent = 'Konumlar bulunuyor… ' + (i + 1) + ' / ' + missing.length;
        const results = await request({type: 'searchLocation', query: item.location});
        const result = results.find(candidate => normalize(candidate.label).includes(normalize(item.city)));
        if (result) {
          try { await patch(item.id, {coords: result}); found++; }
          catch (error) { if (items.some(current => current.id === item.id)) throw error; }
        }
      }
      $('#message').textContent = found + ' konum haritaya eklendi. Eksik kalanları Konumu düzenle ile işaretleyebilirsin.';
      fit();
    } catch (error) { reportError(error); }
    finally { locating = false; render(); }
  }
  $('#locate-missing').addEventListener('click', locateMissing);
  $('#fit-map').addEventListener('click', fit);
  $('#cancel-edit').addEventListener('click', endEditing);
  for (const selector of ['#search', '#source', '#view']) $(selector).addEventListener(selector === '#search' ? 'input' : 'change', render);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && Object.keys(changes).some(key => key.startsWith('favorite:'))) load().catch(reportError);
  });
  load().then(() => { fit(); return locateMissing(); }).catch(reportError);
})();
