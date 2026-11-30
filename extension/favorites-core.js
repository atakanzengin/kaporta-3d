(() => {
  'use strict';
  const clean = (value, limit = 500) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
  function identity(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || !url.pathname.startsWith('/ilan/')) return null;
      const site = /(^|\.)sahibinden\.com$/.test(url.hostname) ? 'sahibinden' : /(^|\.)arabam\.com$/.test(url.hostname) ? 'arabam' : null;
      if (!site) return null;
      const match = site === 'sahibinden' ? url.pathname.match(/-(\d{6,})(?:\/detay)?\/?$/) : url.pathname.match(/\/(\d{6,})\/?$/);
      if (!match) return null;
      return {id: site + ':' + match[1], site, url: 'https://www.' + site + '.com' + url.pathname.replace(/\/$/, '')};
    } catch { return null; }
  }
  function point(value) {
    if (!value || !Number.isFinite(value.lat) || !Number.isFinite(value.lng)) return null;
    if (value.lat < -85 || value.lat > 85 || value.lng < -180 || value.lng > 180) return null;
    return {lat: value.lat, lng: value.lng, label: clean(value.label), kind: value.kind === 'manual' ? 'manual' : 'approximate'};
  }
  function listing(doc, data, url) {
    const source = identity(url);
    if (!source) return null;
    const text = selector => clean(doc.querySelector(selector)?.textContent);
    let location = text('.product-location > span');
    if (!location) location = [...doc.querySelectorAll('.classifiedLocation a, .classifiedInfo h2 a')].map(e => clean(e.textContent)).filter(Boolean).join(', ');
    let price = text('.classifiedInfo h3');
    for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const parsed = JSON.parse(script.textContent);
        const items = Array.isArray(parsed) ? parsed : [parsed, ...(parsed['@graph'] || [])];
        const car = items.find(item => ['Car', 'Vehicle', 'Product'].includes(item?.['@type']));
        const offer = Array.isArray(car?.offers) ? car.offers[0] : car?.offers;
        if (offer?.price != null && Number.isFinite(Number(offer.price))) price = Number(offer.price).toLocaleString('tr-TR') + ' ' + (offer.priceCurrency === 'TRY' ? 'TL' : clean(offer.priceCurrency, 10));
      } catch { /* A listing can contain unrelated or incomplete JSON-LD. */ }
    }
    const city = source.site === 'sahibinden' ? location.split(',')[0].trim() : location.split(',').at(-1).trim();
    return {...source, city, title: clean(data.title), price: clean(price, 80), year: clean(data.specs.yil, 10), km: clean(data.specs.km || data.specs.kilometre, 40), model: clean([data.specs.marka, data.specs.seri, data.specs.model].filter(Boolean).join(' ')), body: clean(data.rawBody), location};
  }
  function sanitize(value) {
    const source = identity(value?.url);
    if (!source) throw Error('Geçerli bir Sahibinden veya arabam.com ilanı gerekli.');
    const result = {...source};
    for (const field of ['title', 'price', 'year', 'km', 'model', 'body', 'location', 'city']) result[field] = clean(value[field]);
    return result;
  }
  function candidates(response) {
    return (response?.features || []).filter(feature => String(feature.properties?.countrycode).toUpperCase() === 'TR').map(feature => {
      const p = feature.properties;
      const [lng, lat] = feature.geometry?.coordinates || [];
      return point({lat, lng, kind: 'approximate', label: [...new Set([p.name, p.street, p.district, p.city, p.state].filter(Boolean))].join(', ')});
    }).filter(Boolean);
  }
  function routes(items) {
    if (!items.length || items.some(item => !point(item.coords))) return [];
    const urls = [];
    for (let start = 0; start < items.length; start += 4) {
      const chunk = items.slice(start, start + 4);
      const coordinate = item => item.coords.lat + ',' + item.coords.lng;
      const params = new URLSearchParams({api: '1', travelmode: 'driving', destination: coordinate(chunk.at(-1))});
      if (start) params.set('origin', coordinate(items[start - 1]));
      if (chunk.length > 1) params.set('waypoints', chunk.slice(0, -1).map(coordinate).join('|'));
      urls.push({url: 'https://www.google.com/maps/dir/?' + params, first: start + 1, last: start + chunk.length});
    }
    return urls;
  }
  globalThis.KaportaFavorites = {clean, identity, point, listing, sanitize, candidates, routes};
})();
