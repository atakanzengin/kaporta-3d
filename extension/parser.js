/* Kaporta 3D — explicit listing declarations only. No network or description inference. */
(() => {
  'use strict';
  const normalize = s => String(s || '').replace(/İ/g, 'I').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const PARTS = [
    ['frontBumper', 'Ön tampon', ['front bumper']],
    ['hood', 'Motor kaputu', ['motor kaput', 'on kaput', 'kaput', 'front hood', 'bonnet']],
    ['leftFrontFender', 'Sol ön çamurluk', ['on sol camurluk', 'front left mudguard', 'left front fender']],
    ['rightFrontFender', 'Sağ ön çamurluk', ['on sag camurluk', 'front right mudguard', 'right front fender']],
    ['leftFrontDoor', 'Sol ön kapı', ['on sol kapi', 'front left door']],
    ['rightFrontDoor', 'Sağ ön kapı', ['on sag kapi', 'front right door']],
    ['roof', 'Tavan', ['roof']],
    ['leftRearDoor', 'Sol arka kapı', ['arka sol kapi', 'rear left door']],
    ['rightRearDoor', 'Sağ arka kapı', ['arka sag kapi', 'rear right door']],
    ['leftRearFender', 'Sol arka çamurluk', ['arka sol camurluk', 'rear left mudguard', 'left rear fender']],
    ['rightRearFender', 'Sağ arka çamurluk', ['arka sag camurluk', 'rear right mudguard', 'right rear fender']],
    ['trunk', 'Bagaj kapağı', ['bagaj kaput', 'bagaj kaputu', 'arka kaput', 'rear hood', 'trunk', 'boot', 'tailgate']],
    ['rearBumper', 'Arka tampon', ['rear bumper']]
  ].map(([id, label, aliases]) => ({id, label, aliases: [normalize(label), ...aliases]}));
  const STATUSES = {
    unknown: {label:'Belirtilmemiş', color:'#687386'},
    original: {label:'Orijinal', color:'#e4eaf2'},
    local: {label:'Lokal boyalı', color:'#f4bd53'},
    painted: {label:'Boyalı', color:'#589bff'},
    replaced: {label:'Değişen', color:'#ff687d'}
  };
  function partId(value) {
    const n = normalize(value);
    return PARTS.find(p => p.id === value || p.aliases.includes(n))?.id;
  }
  function statusId(value) {
    const n = normalize(value);
    if (/\b(local|lokal|localized|partial)\b/.test(n) && /\b(paint|painted|boya|boyali|boyanmis)\b/.test(n)) return 'local';
    if (/\b(replaced|changed|degisen|degismis)\b/.test(n)) return 'replaced';
    if (/\b(painted|boyali)\b/.test(n)) return 'painted';
    if (/\b(original|orijinal|orjinal|orginal)\b/.test(n)) return 'original';
    return null;
  }
  function bodyType(value) {
    const n = normalize(value);
    if (/pick up|pickup|kamyonet/.test(n)) return 'pickup';
    if (/cabrio|convertible|roadster/.test(n)) return 'cabrio';
    if (/station|estate|sw\b/.test(n)) return 'wagon';
    if (/minivan|panelvan|van\b|mpv/.test(n)) return 'van';
    if (/suv|crossover|arazi/.test(n)) return 'suv';
    if (/coupe|kupe/.test(n)) return 'coupe';
    if (/hatchback|hatch back/.test(n)) return /3/.test(n) ? 'hatch3' : 'hatch';
    if (/sedan|liftback/.test(n)) return 'sedan';
    return null;
  }
  function mileageSummary(specs, currentYear = new Date().getFullYear()) {
    const yearText = String(specs.yil || '').trim();
    const kmText = String(specs.km || specs.kilometre || '').replace(/\s*km\s*$/i, '').trim();
    if (!/^\d{4}$/.test(yearText) || !/^(?:\d+|\d{1,3}(?:[., \u00a0]\d{3})+)$/.test(kmText)) return null;
    const year = Number(yearText);
    const km = Number(kmText.replace(/[., \u00a0]/g, ''));
    if (year < 1886 || year > currentYear || !Number.isSafeInteger(km)) return null;
    const years = Math.max(1, currentYear - year);
    const annualKm = km / years;
    const score = annualKm === 0 ? 100 : Math.round(Math.min(1, 15000 / annualKm) * 100);
    return {year, km, years, annualKm, score};
  }
  function read(doc) {
    const states = Object.fromEntries(PARTS.map(p => [p.id, 'unknown']));
    const evidence = {};
    const conflicts = new Set();
    function set(id, status, source) {
      if (!id || !status || conflicts.has(id)) return;
      if (evidence[id] && states[id] !== status) {
        states[id] = 'unknown'; conflicts.add(id); evidence[id] = 'İlandaki kaynaklar çelişiyor';
      } else { states[id] = status; evidence[id] = source; }
    }
    const specs = {};
    for (const row of doc.querySelectorAll('.classifiedInfoList li, .classifiedInfoList .classifiedInfoItem, .classified-info-list li, [data-testid="classified-info"] li')) {
      const key = row.querySelector('strong, dt, .label');
      const val = row.querySelector('span, dd, .value');
      if (key && val) specs[normalize(key.textContent)] = val.textContent.trim();
    }
    for (const row of doc.querySelectorAll('.property-item')) {
      const key = row.querySelector('.property-key');
      const val = row.querySelector('.property-value');
      if (key && val) specs[normalize(key.textContent)] = val.textContent.trim();
    }
    // Current listing layout is a definition list; older listings used strong/span rows.
    for (const key of doc.querySelectorAll('.classifiedInfoList dt, .classified-info-list dt')) {
      const val = key.nextElementSibling;
      if (val?.tagName === 'DD') specs[normalize(key.textContent)] = val.textContent.trim();
    }
    let rawBody = specs['kasa tipi'] || '';
    if (!rawBody) {
      const categories = [...doc.querySelectorAll('.classifiedBreadCrumb li, .breadcrumb li, [data-testid="breadcrumb"] a')].map(e=>e.textContent.trim());
      rawBody = categories.find(t => /^(suv|arazi|crossover|minivan|panelvan|pick.?up)/i.test(normalize(t))) || '';
    }
    const scopes = [...doc.querySelectorAll('.car-damage-info, .car-damage-info-list, .car-damage-info-wrapper, #car-damage-info, #classifiedDamage, [data-testid="car-damage"], [data-car-damage]')];
    for (const scope of scopes) {
      // arabam.com explicitly groups each part below a status heading.
      for (const group of scope.querySelectorAll('.car-damage-info-item')) {
        const heading = group.querySelector('p');
        const status = statusId(heading?.textContent);
        const unspecified = normalize(heading?.textContent) === 'belirtilmemis';
        for (const item of group.querySelectorAll('li')) {
          set(partId(item.textContent), unspecified ? 'unknown' : status, 'İlan parça listesi');
        }
      }
      for (const el of [scope, ...scope.querySelectorAll('*')]) {
        const cls = el.getAttribute('class') || '';
        const attr = ['data-part', 'data-part-name', 'data-name', 'id', 'aria-label', 'title'].map(a=>el.getAttribute(a)||'');
        const id = [...attr, ...cls.split(/\s+/)].map(partId).find(Boolean);
        if (!id) continue;
        const status = statusId(el.getAttribute('data-status') || el.getAttribute('data-state') || cls) || statusId(el.getAttribute('aria-label'));
        set(id, status, 'İlan parça şeması');
      }
      for (const li of scope.querySelectorAll('li')) {
        const id = partId(li.textContent);
        if (!id) continue;
        let status = statusId(li.getAttribute('data-status') || li.getAttribute('class'));
        let node = li.parentElement;
        while (!status && node && node !== scope.parentElement) {
          status = statusId(node.getAttribute('class'));
          const heading = [...node.children].find(e => /^(H[1-6]|STRONG|B|DT)$/.test(e.tagName) || e.classList.contains('pair-title'));
          if (!status && heading) status = statusId(heading.getAttribute('class')) || statusId(heading.textContent);
          const prev = node.previousElementSibling;
          if (!status && prev && /^(H[1-6]|STRONG|B|DT|DIV|SPAN)$/.test(prev.tagName) && prev.textContent.length < 90) status = statusId(prev.textContent);
          if (node === scope) break;
          node = node.parentElement;
        }
        set(id, status, 'İlan parça listesi');
      }
    }
    const title = doc.querySelector('.classifiedDetailTitle h1, .classified-title h1, .product-name-container, h1')?.textContent.trim() || 'Araç ilanı';
    return {title, rawBody, body:bodyType(rawBody), specs, states, evidence, conflicts:[...conflicts], known:Object.values(states).filter(s=>s!=='unknown').length, hasDamageSection:scopes.length>0};
  }
  globalThis.KaportaParser = {normalize, PARTS, STATUSES, partId, statusId, bodyType, mileageSummary, read};
})();
