/* ==========================================================================
   УПП «Микрон» (mikron.by) — Клиентское приложение (SPA + интерактив)
   ========================================================================== */

(() => {
  'use strict';

  const D = window.MIKRON_DATA;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Утилиты и фронтенд-типограф (без разрыва предлогов/единиц) ---------- */
  const esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function typo(text) {
    if (!text) return '';
    let s = String(text);
    // Парные прямые кавычки -> ёлочки
    s = s.replace(/"([^"]+)"/g, '«$1»');
    // Неразрывный пробел перед тире и интерпунктом
    s = s.replace(/ ([—–·])/g, '\u00a0$1');
    // Неразрывный пробел после коротких предлогов и союзов (1–2 буквы)
    s = s.replace(/(^|[\s(«])(в|во|к|ко|с|со|о|об|от|у|и|а|но|по|на|из|за|до|от|не|ни|же|ли|бы|г\.|ул\.|им\.|№) /gi, '$1$2\u00a0');
    // Неразрывный пробел между числом и единицей измерения
    s = s.replace(/(\d) (кВт·ч|кВт|Вт|мВт|кА|кВ|В|А|Ом|МГц|Мбит\/с|Мбит|бод|мм|м|км|г|кг|МБ|ГБ|сут\.|суток|мес\.|ч|с|°C|шт\.|мод\.|года|год|г\.)/g, '$1\u00a0$2');
    return s;
  }

  const tx = (s) => esc(typo(s));

  const IC = {
    arrowR: `<svg class="ic-arrow-r" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    arrowUR: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`,
    dl: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    search: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    compare: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>`,
    check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
    shield: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    grid: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
    list: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
    chevD: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
    pin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`
  };

  /* ---------- Состояние приложения ---------- */
  const state = {
    route: 'home',
    param: '',
    cat: 'all',
    auxSub: 'all',
    catQuery: '',
    catView: 'grid', // 'grid' | 'table'
    mobileSingleCol: false,
    docQuery: '',
    docKind: 'all', // 'all' | 'manual' | 'cert' | 'soft' | 'schema'
    newsYear: 'all',
    topoId: 'industrial',
    compare: [], // slugs (до 4)
    homeCmpPair: ['sem3', 'sem2'],
    modalCmpPair: [0, 1],
    metricsAnimated: false,
    // Эмулятор СЭМ-3
    lcd: {
      mode: 'day', // 'day' | 'month' | 'menu'
      dayIdx: 0,
      chanIdx: 0,
      focusIdx: 3, // 0:day, 1:month, 2:year, 3:chan
      hoverBar: null,
      menuIdx: 1
    }
  };

  let activeMap = null;
  let toastTimer = null;

  /* ---------- Хелперы данных ---------- */
  const getCat = (id) => D.CATEGORIES.find(c => c.id === id);
  const getProd = (slug) => D.PRODUCTS.find(p => p.slug === slug);
  const docsCount = (p) => (p.docs?.length || 0) + (p.inlineDownloads?.length || 0);

  function showToast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = typo(message);
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 3200);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(label || `Скопировано: ${text}`)).catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(label || `Скопировано: ${text}`); } catch (_) {}
    document.body.removeChild(ta);
  }

  /* ---------- Карточка прибора (единый эталон) ---------- */
  function renderProductCard(p, idx = 0) {
    const catObj = getCat(p.cat);
    const inCmp = state.compare.includes(p.slug);
    const dc = docsCount(p);
    const badgeHtml = p.badge
      ? `<span class="badge badge--${esc(p.badgeTone || 'neutral')}">${tx(p.badge)}</span>`
      : '<span></span>';

    return `
      <article class="pcard reveal reveal-delay-${idx % 4}" data-tilt>
        <div class="pcard__top-row">
          ${badgeHtml}
          <button type="button"
            class="pcard__cmp-btn ${inCmp ? 'is-selected' : ''}"
            data-toggle-compare="${esc(p.slug)}"
            aria-label="${inCmp ? 'Убрать из сравнения' : 'Добавить к сравнению'}: ${esc(p.name)}"
            title="${inCmp ? 'В сравнении' : 'Сравнить прибор'}">
            ${inCmp ? IC.check : IC.compare}
          </button>
        </div>

        <a href="#product/${esc(p.slug)}" class="pcard__stage" aria-label="Открыть ${esc(p.name)}">
          <div class="pcard__glare" aria-hidden="true"></div>
          <img
            src="${esc(p.thumb)}"
            alt="${esc(p.fullTitle)}"
            width="560"
            height="560"
            loading="${idx < 4 ? 'eager' : 'lazy'}"
            decoding="async">
        </a>

        <div class="pcard__body">
          <div class="pcard__cat">${tx(catObj ? catObj.short : '')}</div>
          <a href="#product/${esc(p.slug)}">
            <h3 class="pcard__title">${tx(p.name)}</h3>
          </a>
          <p class="pcard__tagline">${tx(p.tagline)}</p>

          ${p.highlights?.length ? `
            <div class="pcard__chips">
              ${p.highlights.slice(0, 3).map(h => `<span class="spec-chip">${tx(h)}</span>`).join('')}
            </div>
          ` : ''}

          <div class="pcard__foot">
            <span class="docs-cnt">${dc ? `${dc}\u00a0файл${dc === 1 ? '' : dc < 5 ? 'а' : 'ов'}` : 'По запросу'}</span>
            <a href="#product/${esc(p.slug)}" class="more-link">Подробнее ${IC.arrowR}</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderDocRow(doc) {
    const ext = (doc.type || 'PDF').toLowerCase();
    return `
      <a href="${esc(doc.url)}" target="_blank" rel="noopener" class="doc-row">
        <div class="doc-row__left">
          <span class="ext-pill ext-pill--${esc(ext)}">${esc(doc.type || 'PDF')}</span>
          <span class="doc-row__title">${tx(doc.title)}${doc.size ? ` <span class="mono" style="font-size:11.5px;color:var(--muted);">(${tx(doc.size)})</span>` : ''}</span>
        </div>
        <span class="doc-row__dl">${ext === 'link' ? 'Открыть ' + IC.arrowUR : IC.dl + ' Скачать'}</span>
      </a>
    `;
  }

  /* ---------- Блок контактов и карты (переиспользуется на Главной и О компании) ---------- */
  function renderContactsBlock(mapId) {
    const C = D.CONTACTS;
    const [lat, lng] = C.coords;
    return `
      <div class="contact-grid">
        <div class="contact-panel reveal">
          <div>
            <div class="sec-eyebrow">Связь с предприятием</div>
            <h3 style="font-size:26px;margin-bottom:8px;">${tx(C.companyShort)}</h3>
            <p style="font-size:14.5px;color:var(--muted);line-height:1.58;">
              ${tx(C.companyFull)}. Консультации по подбору оборудования, поставкам и пуско-наладочным работам АСКУЭ.
            </p>
          </div>

          <div class="phone-list">
            ${C.phones.map(ph => `
              <a href="tel:${esc(ph.tel)}" class="phone-item">
                <strong>${esc(ph.num)}</strong>
                <span>${tx(ph.label)}</span>
              </a>
            `).join('')}
          </div>

          <div class="copy-row">
            <div>
              <div style="font-size:11.5px;font-weight:600;opacity:.75;">Отдел продаж и заявки</div>
              <strong>${esc(C.email)}</strong>
            </div>
            <button type="button" class="btn btn--secondary btn--sm" data-copy="${esc(C.email)}">
              ${IC.copy} Скопировать
            </button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;padding-top:4px;border-top:1px solid var(--line);font-size:13.5px;">
            <div>
              <div style="font-size:11px;font-family:var(--font-mono);text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:4px;">Главный офис</div>
              <strong style="color:var(--ink);">${tx(C.addressShort)}</strong>
            </div>
            <div>
              <div style="font-size:11px;font-family:var(--font-mono);text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:4px;">Отдел разработки</div>
              <strong style="color:var(--ink);">${tx(C.rndAddress)}</strong>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="btn btn--primary" data-open-request="">Оставить заявку ${IC.arrowR}</button>
            <a href="#product/certificate" class="btn btn--secondary">Паспорт «ИИС СЭМ»</a>
          </div>
        </div>

        <div class="map-card reveal reveal-delay-1">
          <div class="map-fallback">
            <div style="width:46px;height:46px;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center;box-shadow:var(--sh-brand);">${IC.pin}</div>
            <strong style="font-size:17px;color:var(--ink);">${tx(C.address)}</strong>
            <span class="mono" style="font-size:12px;color:var(--muted);">${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E</span>
          </div>
          <div class="map-canvas" id="${esc(mapId)}"></div>
          <div class="map-overlay-bar">
            <span style="font-weight:600;color:var(--ink);">${tx(C.addressShort)}</span>
            <div class="map-ext-links">
              <a href="https://yandex.by/maps/?pt=${lng},${lat}&z=16&l=map" target="_blank" rel="noopener">Яндекс Карты ↗</a>
              <a href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" rel="noopener">Google Maps ↗</a>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function initLeafletMap(mapId) {
    if (activeMap) {
      try { activeMap.remove(); } catch (_) {}
      activeMap = null;
    }
    const el = document.getElementById(mapId);
    if (!el || typeof window.L === 'undefined') return;
    try {
      const [lat, lng] = D.CONTACTS.coords;
      const map = window.L.map(el, { scrollWheelZoom: false }).setView([lat, lng], 16);
      map.attributionControl?.setPrefix(false);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19
      }).addTo(map);
      const pinIcon = window.L.divIcon({
        className: 'mikron-map-pin',
        html: `<div style="width:36px;height:36px;border-radius:50%;background:#0a6ed8;border:3px solid #fff;box-shadow:0 6px 18px rgba(10,110,216,.45);display:grid;place-items:center;color:#fff;font-family:Manrope,sans-serif;font-weight:800;font-size:14px;">М</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });
      window.L.marker([lat, lng], { icon: pinIcon })
        .addTo(map)
        .bindPopup(`<strong>УПП «Микрон»</strong><br>ул. Жесткова, 16а<br><small>Главный офис и отдел разработки</small>`)
        .openPopup();
      activeMap = map;
    } catch (_) {
      // В офлайн-режиме остаётся аккуратный fallback с координатами и ссылками
    }
  }

  /* ---------- Интерактивная схема АСКУЭ ---------- */
  function renderTopologyInner(topoId) {
    const t = D.TOPOLOGIES.find(x => x.id === topoId) || D.TOPOLOGIES[0];
    return `
      <div class="topo-meta">
        <p>${tx(t.summary)}</p>
        <span class="topo-metric">${tx(t.metric)}</span>
      </div>
      <div class="topo-flow">
        ${t.stages.map(st => `
          <div class="topo-stage">
            <div class="topo-stage__step">${tx(st.step)}</div>
            <div class="topo-stage__title">${tx(st.title)}</div>
            <div class="topo-stage__proto"><span class="signal-dot" aria-hidden="true"></span> ${tx(st.proto)}</div>
            <div class="topo-nodes">
              ${st.nodes.map(n => {
                if (n.static) {
                  return `
                    <div class="topo-node">
                      <span class="topo-node__name">${tx(n.label)}</span>
                      <span class="topo-node__sub">${tx(n.sub)}</span>
                    </div>
                  `;
                }
                const href = n.slug ? `#product/${n.slug}` : `#${n.route}`;
                return `
                  <a href="${esc(href)}" class="topo-node ${n.primary ? 'is-primary' : ''}">
                    <span class="topo-node__name">${tx(n.label)} ${IC.arrowUR}</span>
                    <span class="topo-node__sub">${tx(n.sub)}</span>
                  </a>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  /* ---------- Эмулятор графического ЖК-экрана СЭМ-3 (320×240) ---------- */
  const LCD_DAYS = ['19 августа 2026', '20 августа 2026', '21 августа 2026'];
  const LCD_CHANNELS = [
    {
      code: 'Канал 61', label: 'РП-9 УЖ-15 А+', unit: '×100 кВт',
      series: [
        [1.80,1.42,1.40,1.32,1.40,1.35,1.28,2.06,1.98,2.95,2.92,2.52,2.46,2.40,2.34,2.38,2.44,2.68,2.18,1.82,2.38,2.46,2.78,2.02],
        [1.64,1.38,1.34,1.29,1.31,1.36,1.45,1.94,2.22,2.76,2.84,2.60,2.35,2.28,2.42,2.50,2.36,2.14,1.96,2.24,2.58,2.64,2.41,1.88],
        [1.52,1.30,1.24,1.22,1.26,1.28,1.38,1.76,2.05,2.48,2.62,2.44,2.20,2.15,2.28,2.32,2.18,2.08,1.90,2.10,2.34,2.40,2.16,1.72]
      ]
    },
    {
      code: 'Канал 12', label: 'ТП-4 Ввод № 1 А+', unit: '×100 кВт',
      series: [
        [0.95,0.92,0.88,0.86,0.90,0.98,1.15,1.62,2.14,2.42,2.38,2.18,1.96,2.02,2.12,2.16,2.04,1.84,1.92,2.26,2.31,2.08,1.65,1.22],
        [1.02,0.96,0.91,0.90,0.94,1.04,1.22,1.74,2.20,2.55,2.48,2.30,2.05,2.10,2.22,2.24,2.12,1.92,2.04,2.36,2.40,2.15,1.70,1.28],
        [0.88,0.82,0.79,0.78,0.80,0.86,1.02,1.40,1.82,2.08,2.02,1.90,1.74,1.78,1.86,1.88,1.76,1.62,1.70,1.96,2.00,1.82,1.44,1.05]
      ]
    },
    {
      code: 'Группа 01', label: 'Предприятие (итого)', unit: '×1 МВт',
      series: [
        [2.45,2.30,2.22,2.18,2.25,2.34,2.60,3.45,4.12,4.85,4.92,4.54,4.28,4.16,4.36,4.48,4.32,4.08,4.22,4.68,4.74,4.38,3.62,2.88],
        [2.38,2.25,2.15,2.12,2.20,2.30,2.52,3.30,4.04,4.66,4.78,4.42,4.18,4.08,4.26,4.38,4.20,3.96,4.10,4.52,4.60,4.22,3.50,2.78],
        [2.10,1.98,1.92,1.88,1.94,2.02,2.24,2.86,3.44,3.92,4.05,3.82,3.60,3.54,3.68,3.74,3.62,3.42,3.55,3.90,3.98,3.66,3.04,2.44]
      ]
    }
  ];
  const LCD_MENU = [
    '1. Текущая мощность и показания',
    '2. График мощности за сутки',
    '3. График энергии по дням',
    '4. Максимумы по тарифным зонам',
    '5. Статус опроса (6×RS485 / GSM)',
    '6. Журнал событий и время ГЛОНАСС'
  ];

  function tariffClass(hour) {
    if (hour < 6 || hour >= 22) return ['night', 'Ночной тариф'];
    if (hour >= 8 && hour <= 10) return ['peak1', 'Утренний пик'];
    if (hour >= 17 && hour <= 20) return ['peak2', 'Вечерний пик'];
    return ['semi', 'Полупик'];
  }

  function renderLcdScreen() {
    const l = state.lcd;
    const ch = LCD_CHANNELS[l.chanIdx];
    const [dNum, dMon, dYr] = LCD_DAYS[l.dayIdx].split(' ');

    if (l.mode === 'menu') {
      return `
        <div class="lcd-titlebar">СЭМ-3 · Главное меню</div>
        <div class="lcd-toolbar">
          <span>${esc(dNum)} ${esc(dMon)} ${esc(dYr)}</span>
          <span class="lcd-pill is-focus">RS485: 6/6 OK · GSM −67 дБм</span>
        </div>
        <div class="lcd-body" style="justify-content:center;gap:4px;">
          ${LCD_MENU.map((item, i) => `
            <button type="button" data-lcd-menu="${i}" style="text-align:left;padding:6px 10px;border-radius:3px;font-size:12px;font-weight:${i === l.menuIdx ? '700' : '500'};background:${i === l.menuIdx ? '#0a2070' : 'transparent'};color:${i === l.menuIdx ? '#fff' : '#0d1726'};">
              ${i === l.menuIdx ? '▸ ' : '  '}${esc(item)}
            </button>
          `).join('')}
        </div>
        <div class="lcd-footer">
          <span>▲▼ выбор · ⏎ открыть</span>
          <span>IP4X · 512 кан.</span>
        </div>
      `;
    }

    if (l.mode === 'month') {
      const vals = ch.series[l.dayIdx].map((v, i) => Number((v * (14.2 + Math.sin(i * 0.7) * 1.6)).toFixed(1)));
      const mx = Math.max(...vals);
      const mn = Math.min(...vals);
      const sum = vals.reduce((a, b) => a + b, 0).toFixed(0);
      const hi = l.hoverBar !== null ? vals[l.hoverBar] : null;
      return `
        <div class="lcd-titlebar">График энергии по дням</div>
        <div class="lcd-toolbar">
          <div style="display:flex;gap:4px;">
            <span class="lcd-pill ${l.focusIdx === 1 ? 'is-focus' : ''}">${esc(dMon)}</span>
            <span class="lcd-pill ${l.focusIdx === 2 ? 'is-focus' : ''}">${esc(dYr)}</span>
          </div>
          <span class="lcd-pill ${l.focusIdx === 3 ? 'is-focus' : ''}">${esc(ch.code)}</span>
        </div>
        <div class="lcd-body">
          <div class="lcd-stats">
            <span>max = ${mx} · min = ${mn}</span>
            <span>Σ = ${sum} МВт·ч</span>
          </div>
          <div class="lcd-bars">
            ${vals.map((v, i) => {
              const pct = Math.max(12, Math.round((v / (mx * 1.08)) * 100));
              const isWknd = i % 7 >= 5;
              return `<div class="lcd-bar ${isWknd ? 'lcd-bar--night' : 'lcd-bar--peak2'} ${l.hoverBar === i ? 'is-hi' : ''}" data-lcd-bar="${i}" style="height:${pct}%;" title="День ${i + 1}: ${v} МВт·ч"></div>`;
            }).join('')}
          </div>
          <div class="lcd-axis"><span>1</span><span>5</span><span>10</span><span>15</span><span>20</span><span>24</span></div>
        </div>
        <div class="lcd-footer">
          <span>${esc(ch.label)}</span>
          <span>${hi !== null ? `День ${l.hoverBar + 1}: ${hi} МВт·ч` : 'Автомасштаб · Вкл.'}</span>
        </div>
      `;
    }

    const vals = ch.series[l.dayIdx];
    const mx = Math.max(...vals);
    const mn = Math.min(...vals);
    const hiVal = l.hoverBar !== null ? vals[l.hoverBar] : null;
    const hiZone = l.hoverBar !== null ? tariffClass(l.hoverBar)[1] : '';

    return `
      <div class="lcd-titlebar">График мощности за сутки</div>
      <div class="lcd-toolbar">
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <span class="lcd-pill ${l.focusIdx === 0 ? 'is-focus' : ''}">${esc(dNum)}</span>
          <span class="lcd-pill ${l.focusIdx === 1 ? 'is-focus' : ''}">${esc(dMon)}</span>
          <span class="lcd-pill ${l.focusIdx === 2 ? 'is-focus' : ''}">${esc(dYr)}</span>
        </div>
        <span class="lcd-pill ${l.focusIdx === 3 ? 'is-focus' : ''}">${esc(ch.code)}</span>
      </div>
      <div class="lcd-body">
        <div class="lcd-stats">
          <span>max = ${mx.toFixed(2)} &nbsp; min = ${mn.toFixed(2)}</span>
          <span>${esc(ch.unit)}</span>
        </div>
        <div class="lcd-bars">
          ${vals.map((v, h) => {
            const pct = Math.max(12, Math.round(((v - mn * 0.6) / (mx - mn * 0.6)) * 96));
            const [cls, zLabel] = tariffClass(h);
            return `<div class="lcd-bar lcd-bar--${cls} ${l.hoverBar === h ? 'is-hi' : ''}" data-lcd-bar="${h}" style="height:${pct}%;" title="${String(h).padStart(2,'0')}:00 — ${v.toFixed(2)} ${ch.unit} (${zLabel})"></div>`;
          }).join('')}
        </div>
        <div class="lcd-axis"><span>0</span><span>4</span><span>8</span><span>12</span><span>16</span><span>20</span><span>24</span></div>
      </div>
      <div class="lcd-footer">
        <span>${esc(ch.label)}</span>
        <span>${hiVal !== null ? `${String(l.hoverBar).padStart(2,'0')}:00 · ${hiVal.toFixed(2)} (${hiZone})` : 'Наведите на столбец'}</span>
      </div>
    `;
  }

  function updateLcdDOM() {
    const el = $('#sem3LcdScreen');
    if (el) el.innerHTML = renderLcdScreen();
    $$('[data-lcd-mode]').forEach(b => b.classList.toggle('is-active', b.dataset.lcdMode === state.lcd.mode));
  }

  /* ---------- СТРАНИЦА 1: ГЛАВНАЯ ---------- */
  function viewHome() {
    const featured = D.PRODUCTS
      .filter(p => p.featured)
      .sort((a, b) => (a.featuredOrder || 99) - (b.featuredOrder || 99));

    const controllers = ['sem3', 'sem2', 'sem2m', 'cub1', 'cub1m', 'ktu1'].map(getProd).filter(Boolean);
    const cmpRows = [
      { k: 'Назначение', f: 'role' },
      { k: 'Каналы / счётчики', f: 'channels' },
      { k: 'Глубина архива', f: 'storage' },
      { k: 'Порты RS485', f: 'rs485' },
      { k: 'Порты RS232', f: 'rs232' },
      { k: 'Связь наверх', f: 'uplink' },
      { k: 'Индикация', f: 'display' },
      { k: 'Питание', f: 'power' },
      { k: 'Исполнение', f: 'mount' }
    ];

    return `
      <div class="view-enter">
        <!-- HERO -->
        <section class="hero" aria-label="Главный баннер">
          <div class="hero__media-wrap" aria-hidden="true">
            <img src="img/editorial/hero-suite.webp" alt="" class="hero__img" id="heroParallaxImg" width="1344" height="756" fetchpriority="high">
            <div class="hero__scrim"></div>
          </div>

          <div class="container hero__body">
            <div class="hero__content">
              <div class="hero__kicker">УПП «Микрон» · Витебск · Собственное производство</div>
              <h1 class="hero__title">${tx('Приборы и системы учёта энергоресурсов')}</h1>
              <p class="hero__lead">
                ${tx('Разрабатываем, производим и сопровождаем оборудование и программное обеспечение АСКУЭ для коммерческого и технического учёта электроэнергии, тепла и воды.')}
              </p>
              <div class="hero__actions">
                <a href="#products" class="btn btn--primary btn--lg" id="heroCatalogBtn">
                  Каталог продукции ${IC.arrowR}
                </a>
                <button type="button" class="btn btn--ghost-dark btn--lg" data-open-request="Подбор оборудования АСКУЭ">
                  Подобрать решение
                </button>
              </div>

              <!-- Интерактивные подписи приборов на десктопе (без перекрытия фото) -->
              <div class="hero__devices-legend" aria-label="Приборы на фото">
                <span class="hero__devices-label">На фото:</span>
                <a href="#product/sem3" class="hero-chip"><b>СЭМ-3</b> 512 кан. ${IC.arrowUR}</a>
                <a href="#product/mk-1" class="hero-chip"><b>МК-1</b> 4G · Wi-Fi ${IC.arrowUR}</a>
                <a href="#product/lr-1" class="hero-chip"><b>LR-1</b> LoRa 433 ${IC.arrowUR}</a>
              </div>
            </div>

            <!-- Чёткий мобильный кадр без перекрытия текстом и бейджами -->
            <div class="hero__mobile-wrap">
              <div class="hero__mobile-stage">
                <img src="img/editorial/hero-suite.webp" alt="Сумматор СЭМ-3, коммуникатор МК-1 и радиомаршрутизатор LR-1" width="1344" height="756" fetchpriority="high">
              </div>
              <div class="hero__mobile-caption" aria-label="Приборы на фото">
                <span class="hero__devices-label">На фото:</span>
                <a href="#product/sem3" class="hero-chip"><b>СЭМ-3</b> ${IC.arrowUR}</a>
                <a href="#product/mk-1" class="hero-chip"><b>МК-1</b> 4G ${IC.arrowUR}</a>
                <a href="#product/lr-1" class="hero-chip"><b>LR-1</b> LoRa ${IC.arrowUR}</a>
              </div>
            </div>
          </div>

          <div class="hero__metrics">
            <div class="container">
              <div class="metrics-grid">
                <div class="metric-item">
                  <div class="metric-item__val" data-count-to="2000" data-count-suffix="+">2\u00a0000+</div>
                  <div class="metric-item__label">${tx('Предприятий в Беларуси и России оснащены СЭМ')}</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__val" data-count-to="1000" data-count-suffix="+">1\u00a0000+</div>
                  <div class="metric-item__label">${tx('Контроллеров КУБ-1 / КУБ-1М в Витебской области')}</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__val" data-count-to="24" data-count-suffix="">24</div>
                  <div class="metric-item__label">${tx('Серийных прибора, шкафа и услуги собственной разработки')}</div>
                </div>
                <div class="metric-item">
                  <div class="metric-item__val">до\u00a02030</div>
                  <div class="metric-item__label">${tx('Продлены сертификаты типа Госстандарта РБ и РФ')}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 5 НАПРАВЛЕНИЙ -->
        <section class="section">
          <div class="container">
            <div class="sec-head sec-head--row reveal">
              <div>
                <div class="sec-eyebrow">Направления</div>
                <h2 class="sec-title">${tx('Полный цикл учёта — от счётчика до отчёта')}</h2>
                <p class="sec-lead">${tx('Все приборы разработаны инженерами УПП «Микрон» и полностью совместимы между собой.')}</p>
              </div>
              <a href="#products" class="btn btn--secondary">Весь каталог (24) ${IC.arrowR}</a>
            </div>

            <div class="solutions-grid">
              ${D.CATEGORIES.map((c, i) => {
                const count = D.PRODUCTS.filter(p => p.cat === c.id).length;
                const heroP = getProd(c.heroSlug);
                return `
                  <a href="#products/${esc(c.id)}" class="sol-card reveal reveal-delay-${i % 3}">
                    <div class="sol-card__text">
                      <div>
                        <div class="sol-card__eyebrow">${tx(c.eyebrow)}</div>
                        <h3 class="sol-card__title">${tx(c.name)}</h3>
                        <p class="sol-card__desc">${tx(c.desc)}</p>
                      </div>
                      <div class="sol-card__foot">
                        <span class="sol-card__meta">${tx(c.metrics)}</span>
                        <span>${count}\u00a0поз. →</span>
                      </div>
                    </div>
                    <div class="sol-card__pic">
                      <img src="${esc(heroP.thumb)}" alt="${esc(c.name)}" width="280" height="280" loading="lazy" decoding="async">
                    </div>
                  </a>
                `;
              }).join('')}
            </div>
          </div>
        </section>

        <!-- КЛЮЧЕВЫЕ ПРИБОРЫ -->
        <section class="section section--white">
          <div class="container">
            <div class="sec-head sec-head--row reveal">
              <div>
                <div class="sec-eyebrow">Оборудование</div>
                <h2 class="sec-title">${tx('Флагманские приборы и новинки')}</h2>
                <p class="sec-lead">${tx('Наведите на карточку, чтобы рассмотреть детали, или отметьте значок сравнения для сопоставления характеристик.')}</p>
              </div>
              <a href="#products" class="btn btn--primary">Смотреть все 24 позиции ${IC.arrowR}</a>
            </div>

            <div class="products-grid products-grid--4">
              ${featured.map((p, i) => renderProductCard(p, i)).join('')}
            </div>
          </div>
        </section>

        <!-- ИНТЕРАКТИВНАЯ СХЕМА АСКУЭ -->
        <section class="section section--dark" id="topologySection">
          <div class="container">
            <div class="sec-head reveal">
              <div class="sec-eyebrow">Архитектура систем</div>
              <h2 class="sec-title">${tx('Как работают решения «Микрон» на объекте')}</h2>
              <p class="sec-lead">${tx('Выберите типовой сценарий и нажмите на любой прибор в схеме, чтобы открыть его характеристики и документацию.')}</p>
            </div>

            <div class="topo-tabs" role="tablist" aria-label="Типовые схемы АСКУЭ">
              ${D.TOPOLOGIES.map(t => `
                <button type="button" role="tab"
                  class="topo-tab ${t.id === state.topoId ? 'is-active' : ''}"
                  aria-selected="${t.id === state.topoId}"
                  data-topo-tab="${esc(t.id)}">
                  ${tx(t.label)}
                </button>
              `).join('')}
            </div>

            <div class="topo-shell reveal" id="topoContainer">
              ${renderTopologyInner(state.topoId)}
            </div>
          </div>
        </section>

        <!-- БЫСТРОЕ СРАВНЕНИЕ УСПД -->
        <section class="section">
          <div class="container">
            <div class="sec-head sec-head--row reveal">
              <div>
                <div class="sec-eyebrow">Выбор контроллера</div>
                <h2 class="sec-title">${tx('Сравнение всех УСПД «Микрон»')}</h2>
                <p class="sec-lead">${tx('Шесть базовых контроллеров для промышленных предприятий, жилых домов, теплоузлов и скважин.')}</p>
              </div>
              <button type="button" class="btn btn--secondary" data-open-request="Помощь в выборе УСПД">
                Помочь с выбором
              </button>
            </div>

            <div class="table-scroll cmp-desktop-only reveal">
              <table class="cmp-table">
                <thead>
                  <tr>
                    <th class="sticky-col">Характеристика</th>
                    ${controllers.map(p => `
                      <th class="${p.slug === 'sem3' ? 'is-hi' : ''}">
                        <a href="#product/${esc(p.slug)}" class="cmp-head-card">
                          <img src="${esc(p.thumb)}" alt="${esc(p.name)}" width="64" height="64" loading="lazy">
                          <strong>${tx(p.name)}</strong>
                          <span>${tx(p.badge || getCat(p.cat).short)}</span>
                        </a>
                      </th>
                    `).join('')}
                  </tr>
                </thead>
                <tbody class="tnum">
                  ${cmpRows.map(r => `
                    <tr>
                      <th class="sticky-col">${tx(r.k)}</th>
                      ${controllers.map(p => `<td class="${p.slug === 'sem3' ? 'is-hi' : ''}">${tx(p.compare[r.f])}</td>`).join('')}
                    </tr>
                  `).join('')}
                  <tr>
                    <th class="sticky-col"></th>
                    ${controllers.map(p => `
                      <td class="${p.slug === 'sem3' ? 'is-hi' : ''}">
                        <a href="#product/${esc(p.slug)}" class="btn btn--soft btn--sm">Открыть →</a>
                      </td>
                    `).join('')}
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="cmp-mobile-only reveal" id="homeMobileCmpWrap">
              ${renderHomeMobileCompare(controllers, cmpRows)}
            </div>
          </div>
        </section>

        <!-- ПРОГРАММНОЕ ОБЕСПЕЧЕНИЕ -->
        <section class="section section--white">
          <div class="container">
            <div class="sec-head sec-head--row reveal">
              <div>
                <div class="sec-eyebrow">Программное обеспечение</div>
                <h2 class="sec-title">${tx('Собственное ПО для диспетчерских и ЖКХ')}</h2>
                <p class="sec-lead">${tx('Сбор, хранение, векторные диаграммы, контроль дат поверки и автоматическая печать отчётных форм для РБ и РФ.')}</p>
              </div>
              <a href="#soft" class="btn btn--secondary">Все программы и утилиты ${IC.arrowR}</a>
            </div>

            <div class="soft-hero-card reveal">
              <div class="soft-hero-card__media">
                <img src="img/editorial/soft-showcase.webp" alt="Интерфейс ПО Energy Control Center I" width="1344" height="756" loading="lazy" decoding="async">
              </div>
              <div class="soft-hero-card__body">
                <span class="badge badge--brand" style="width:fit-content;">Рекомендуемое · в 2,5× быстрее</span>
                <h3 style="font-size:clamp(24px,2.4vw,32px);">Energy Control Center I</h3>
                <p style="font-size:15px;color:var(--ink-2);line-height:1.62;">
                  ${tx(D.SOFTWARE[0].summary)}
                </p>
                <div class="pcard__chips">
                  ${D.SOFTWARE[0].highlights.map(h => `<span class="spec-chip">${tx(h)}</span>`).join('')}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;">
                  <a href="#soft" class="btn btn--primary">Скачать и узнать подробнее ${IC.arrowR}</a>
                  <a href="${esc(D.SOFTWARE[0].downloads[3].url)}" target="_blank" rel="noopener" class="btn btn--secondary">${IC.dl} Описание PDF</a>
                </div>
              </div>
            </div>

            <div class="soft-grid soft-grid--4">
              ${D.SOFTWARE.map((s, i) => `
                <a href="#soft" class="soft-card reveal reveal-delay-${i}">
                  <span class="badge badge--${esc(s.badgeTone)}" style="width:fit-content;">${tx(s.badge)}</span>
                  <h3 class="soft-card__title">${tx(s.name)}</h3>
                  <div class="soft-card__dev">${tx(s.devices)}</div>
                  <p class="soft-card__desc">${tx(s.summary)}</p>
                  <div style="margin-top:auto;padding-top:10px;font-size:13px;font-weight:600;color:var(--brand);display:flex;align-items:center;justify-content:space-between;">
                    <span class="mono" style="font-size:11px;color:var(--muted);">${s.downloads.length}\u00a0файлов</span>
                    <span>Перейти →</span>
                  </div>
                </a>
              `).join('')}
            </div>
          </div>
        </section>

        <!-- О ПРЕДПРИЯТИИ И НАМ ДОВЕРЯЮТ -->
        <section class="section">
          <div class="container">
            <div class="about-split" style="margin-bottom:clamp(44px,6vw,80px);">
              <div class="about-photo reveal">
                <img src="img/editorial/about-engineering.webp" alt="Инженерная лаборатория и стенд УПП Микрон" width="1344" height="756" loading="lazy" decoding="async">
                <span class="about-photo__cap">Витебск · ул. Жесткова, 16а</span>
              </div>

              <div class="about-copy reveal reveal-delay-1">
                <div class="sec-eyebrow">О предприятии</div>
                <h2 class="sec-title" style="max-width:none;">${tx('Инженерная школа собственной разработки')}</h2>
                <p>
                  ${tx('Сфера деятельности УПП «Микрон» — разработка, серийное производство и техническая поддержка оборудования и программного обеспечения для промышленных и бытовых систем учёта электроэнергии, тепла и воды. Все представленные приборы созданы инженерами предприятия.')}
                </p>
                <p>
                  ${tx('Активно развивается направление квартирного учёта воды: во вновь вводимых в строй жилых домах г. Витебска внедрены системы с автоматической передачей показаний в УП «Водоканал».')}
                </p>
                <div class="fact-row">
                  <div class="fact-box">
                    <strong>РБ и РФ</strong>
                    <span>${tx('Сертификаты типа средств измерений')}</span>
                  </div>
                  <div class="fact-box">
                    <strong>100%</strong>
                    <span>${tx('Прямая поддержка разработчиков и ПНР')}</span>
                  </div>
                </div>
                <div style="margin-top:6px;">
                  <a href="#about" class="btn btn--secondary">Подробнее о компании ${IC.arrowR}</a>
                </div>
              </div>
            </div>

            <div class="sec-head reveal" style="margin-bottom:24px;">
              <div class="sec-eyebrow">Заказчики</div>
              <h3 style="font-size:clamp(22px,2.2vw,30px);">${tx('Компании, которые нам доверяют')}</h3>
            </div>

            <div class="partners-grid">
              ${D.PARTNERS.map((pt, i) => `
                <div class="partner-tile reveal reveal-delay-${i % 4}">
                  <img src="${esc(pt.svg)}" alt="${esc(pt.name)}" decoding="async">
                  <span>${tx(pt.note)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </section>

        <!-- ПОСЛЕДНИЕ НОВОСТИ -->
        <section class="section section--white">
          <div class="container">
            <div class="sec-head sec-head--row reveal">
              <div>
                <div class="sec-eyebrow">Обновления</div>
                <h2 class="sec-title">${tx('Новости и релизы ПО')}</h2>
              </div>
              <a href="#news" class="btn btn--secondary">Все новости (${D.NEWS.length}) ${IC.arrowR}</a>
            </div>

            <div class="news-grid">
              ${D.NEWS.slice(0, 3).map((n, i) => renderNewsCard(n, i)).join('')}
            </div>
          </div>
        </section>

        <!-- КОНТАКТЫ -->
        <section class="section" id="homeContacts">
          <div class="container">
            <div class="sec-head reveal">
              <div class="sec-eyebrow">Контакты</div>
              <h2 class="sec-title">${tx('Готовы обсудить ваш проект')}</h2>
            </div>
            ${renderContactsBlock('homeMap')}
          </div>
        </section>
      </div>
    `;
  }

  function renderNewsCard(n, idx = 0) {
    const href = n.linkSlug ? `#product/${n.linkSlug}` : n.linkRoute ? `#${n.linkRoute}` : '';
    return `
      <article class="ncard reveal reveal-delay-${idx % 3}">
        <div class="ncard__top">
          <time class="ncard__date">${esc(n.date)}</time>
          <span class="ncard__tag">${tx(n.tag)}</span>
        </div>
        <h3 class="ncard__title">${tx(n.title)}</h3>
        <p class="ncard__text">${tx(n.text)}</p>
        ${href ? `<a href="${esc(href)}" class="ncard__link">${tx(n.linkLabel || 'Подробнее')} ${IC.arrowR}</a>` : ''}
      </article>
    `;
  }

  /* ---------- СТРАНИЦА 2: КАТАЛОГ ПРОДУКЦИИ ---------- */
  function filterProducts() {
    const q = state.catQuery.trim().toLowerCase();
    return D.PRODUCTS.filter(p => {
      if (state.cat !== 'all' && p.cat !== state.cat) return false;
      if (state.cat === 'aux' && state.auxSub !== 'all' && p.subtag !== state.auxSub) return false;
      if (!q) return true;
      const hay = [
        p.name, p.fullTitle, p.tagline, p.badge,
        ...(p.highlights || []),
        ...(p.interfaces || []),
        ...(p.specs || []).map(s => `${s.k} ${s.v}`)
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function renderCatalogResults() {
    const items = filterProducts();
    const infoEl = $('#catResultsInfo');
    const wrapEl = $('#catResultsWrap');
    if (!wrapEl) return;

    if (infoEl) {
      infoEl.textContent = typo(`Показано ${items.length} из ${D.PRODUCTS.length} позиций`);
    }

    if (!items.length) {
      wrapEl.innerHTML = `
        <div class="empty-box">
          <h3 style="font-size:20px;margin-bottom:8px;">Ничего не найдено</h3>
          <p style="font-size:14.5px;margin-bottom:18px;">Попробуйте изменить запрос или сбросить выбранную категорию.</p>
          <button type="button" class="btn btn--secondary btn--sm" id="resetCatFiltersBtn">Сбросить фильтры</button>
        </div>
      `;
      return;
    }

    if (state.catView === 'table') {
      wrapEl.innerHTML = `
        <div class="table-scroll">
          <table class="cat-table">
            <thead>
              <tr>
                <th>Прибор</th>
                <th>Категория</th>
                <th>Ключевые параметры</th>
                <th>Интерфейсы</th>
                <th>Документы</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${items.map(p => {
                const dc = docsCount(p);
                const inCmp = state.compare.includes(p.slug);
                return `
                  <tr>
                    <td>
                      <a href="#product/${esc(p.slug)}" class="cat-table__prod">
                        <img src="${esc(p.thumb)}" alt="${esc(p.name)}" width="52" height="52" loading="lazy">
                        <div>
                          <strong style="display:block;color:var(--ink);">${tx(p.name)}</strong>
                          <span style="font-size:12px;color:var(--muted);">${tx(p.badge || '')}</span>
                        </div>
                      </a>
                    </td>
                    <td style="color:var(--muted);font-size:12.5px;">${tx(getCat(p.cat)?.short)}</td>
                    <td class="mono" style="font-size:12px;">${(p.highlights || []).map(tx).join(' · ')}</td>
                    <td class="mono" style="font-size:11.5px;color:var(--ink-2);">${p.interfaces?.length ? esc(p.interfaces.join(', ')) : '—'}</td>
                    <td class="mono" style="font-size:12px;color:var(--muted);">${dc || '—'}</td>
                    <td style="white-space:nowrap;">
                      <button type="button" class="btn btn--sm ${inCmp ? 'btn--primary' : 'btn--secondary'}" data-toggle-compare="${esc(p.slug)}" title="Сравнить">
                        ${inCmp ? IC.check : IC.compare}
                      </button>
                      <a href="#product/${esc(p.slug)}" class="btn btn--soft btn--sm" style="margin-left:4px;">Открыть</a>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    wrapEl.innerHTML = `
      <div class="products-grid ${state.mobileSingleCol ? 'is-single-mobile' : ''}">
        ${items.map((p, i) => renderProductCard(p, i)).join('')}
      </div>
    `;
    bindTiltCards();
    observeReveals();
  }

  function viewProducts() {
    const activeCat = state.cat === 'all' ? null : getCat(state.cat);
    const title = activeCat ? activeCat.name : 'Каталог продукции';
    const lead = activeCat
      ? activeCat.desc
      : 'Все 24 прибора, готовых шкафа АСКУЭ и услуги УПП «Микрон». Ищите по названию, интерфейсу (RS485, LoRa, 4G, ГЛОНАСС, USB) или типу счётчика.';

    return `
      <div class="view-enter">
        <section class="page-top">
          <div class="container">
            <nav class="breadcrumbs" aria-label="Хлебные крошки">
              <a href="#home">Главная</a>
              <span class="sep">/</span>
              ${activeCat ? `<a href="#products">Продукция</a><span class="sep">/</span><span>${tx(activeCat.short)}</span>` : '<span>Продукция</span>'}
            </nav>
            <h1 class="page-title">${tx(title)}</h1>
            <p class="sec-lead">${tx(lead)}</p>
          </div>
        </section>

        <section class="section section--tight">
          <div class="container">
            <div class="filter-bar">
              <div class="chips-scroll" role="tablist" aria-label="Категории продукции">
                <button type="button" class="fchip ${state.cat === 'all' ? 'is-active' : ''}" data-cat="all">
                  Все <span class="cnt">${D.PRODUCTS.length}</span>
                </button>
                ${D.CATEGORIES.map(c => {
                  const n = D.PRODUCTS.filter(p => p.cat === c.id).length;
                  return `
                    <button type="button" class="fchip ${state.cat === c.id ? 'is-active' : ''}" data-cat="${esc(c.id)}">
                      ${tx(c.short)} <span class="cnt">${n}</span>
                    </button>
                  `;
                }).join('')}
              </div>

              ${state.cat === 'aux' ? `
                <div class="chips-scroll" aria-label="Подгруппы вспомогательного оборудования">
                  ${D.AUX_SUBTAGS.map(st => {
                    const n = st.id === 'all'
                      ? D.PRODUCTS.filter(p => p.cat === 'aux').length
                      : D.PRODUCTS.filter(p => p.cat === 'aux' && p.subtag === st.id).length;
                    return `
                      <button type="button" class="fchip fchip--sub ${state.auxSub === st.id ? 'is-active' : ''}" data-aux-sub="${esc(st.id)}">
                        ${tx(st.label)} <span class="cnt">${n}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              ` : ''}

              <div class="toolbar-row">
                <div class="search-input-wrap">
                  ${IC.search}
                  <input type="search" id="catSearchInput" class="search-input" value="${esc(state.catQuery)}" placeholder="Поиск: RS485, LoRa, 4G, ГЛОНАСС, Меркурий…" aria-label="Поиск по каталогу">
                  ${state.catQuery ? `<button type="button" class="search-clear" id="catSearchClear" aria-label="Очистить поиск">×</button>` : ''}
                </div>

                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="fchip fchip--sub mobile-cols-btn" id="toggleMobileColsBtn">
                    ${state.mobileSingleCol ? '2 в ряд' : 'Крупно (1 в ряд)'}
                  </button>

                  <div class="view-switches" role="group" aria-label="Вид списка">
                    <button type="button" class="view-btn ${state.catView === 'grid' ? 'is-active' : ''}" data-cat-view="grid">${IC.grid} Плитка</button>
                    <button type="button" class="view-btn ${state.catView === 'table' ? 'is-active' : ''}" data-cat-view="table">${IC.list} Таблица</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="results-info mono" id="catResultsInfo"></div>
            <div id="catResultsWrap"></div>
          </div>
        </section>
      </div>
    `;
  }

  /* ---------- СТРАНИЦА 3: КАРТОЧКА ПРИБОРА ---------- */
  function viewProduct(slug) {
    const p = getProd(slug);
    if (!p) {
      return `
        <section class="page-top">
          <div class="container">
            <h1 class="page-title">Прибор не найден</h1>
            <p class="sec-lead">Возможно, ссылка устарела. Откройте полный каталог оборудования.</p>
            <div style="margin-top:24px;"><a href="#products" class="btn btn--primary">В каталог продукции</a></div>
          </div>
        </section>
      `;
    }

    const catObj = getCat(p.cat);
    const gallery = p.gallery || [{ src: p.img, label: p.name }];
    const inCmp = state.compare.includes(p.slug);
    const relItems = (p.related || []).map(getProd).filter(Boolean);

    return `
      <div class="view-enter">
        <section class="page-top" style="padding-bottom:24px;">
          <div class="container">
            <nav class="breadcrumbs" aria-label="Хлебные крошки">
              <a href="#home">Главная</a>
              <span class="sep">/</span>
              <a href="#products">Продукция</a>
              <span class="sep">/</span>
              <a href="#products/${esc(p.cat)}">${tx(catObj?.short)}</a>
              <span class="sep">/</span>
              <span>${tx(p.name)}</span>
            </nav>
          </div>
        </section>

        <section class="section section--tight">
          <div class="container">
            <div class="pd-grid">
              <!-- Левая колонка: студийная сцена + галерея -->
              <div class="pd-gallery">
                <div class="pd-stage" id="pdMainStage">
                  <img id="pdMainImg" src="${esc(gallery[0].src)}" alt="${esc(p.fullTitle)}" width="1024" height="1024" fetchpriority="high">
                </div>

                ${gallery.length > 1 ? `
                  <div class="pd-thumbs" aria-label="Ракурсы прибора">
                    ${gallery.map((g, i) => `
                      <button type="button" class="pd-thumb ${i === 0 ? 'is-active' : ''}" data-pd-thumb="${esc(g.src)}" data-pd-label="${esc(p.name + ' — ' + g.label)}" aria-label="${esc(g.label)}">
                        <img src="${esc(g.src)}" alt="${esc(g.label)}" width="78" height="78">
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>

              <!-- Правая колонка: описание и действия -->
              <div class="pd-info">
                <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                  ${p.badge ? `<span class="badge badge--${esc(p.badgeTone || 'neutral')}">${tx(p.badge)}</span>` : ''}
                  <span class="mono" style="font-size:12px;color:var(--muted);">${tx(catObj?.name)}</span>
                </div>

                <h1 class="pd-title">${tx(p.fullTitle)}</h1>

                ${p.certNote ? `<div class="pd-cert">${IC.shield} ${tx(p.certNote)}</div>` : ''}

                <p class="pd-lead">${tx(p.tagline)}</p>

                ${p.highlights?.length ? `
                  <div class="pd-highlights">
                    ${p.highlights.map(h => `<div class="pd-hi">${tx(h)}</div>`).join('')}
                  </div>
                ` : ''}

                <div class="pd-actions">
                  <button type="button" class="btn btn--primary btn--lg" data-open-request="${esc(p.fullTitle)}">
                    Оставить заявку ${IC.arrowR}
                  </button>
                  <button type="button" class="btn ${inCmp ? 'btn--soft' : 'btn--secondary'} btn--lg" data-toggle-compare="${esc(p.slug)}" id="pdCompareBtn">
                    ${inCmp ? IC.check + ' В сравнении' : IC.compare + ' Сравнить'}
                  </button>
                  <a href="tel:+375212602116" class="btn btn--secondary btn--lg">Консультация</a>
                </div>

                <div class="pd-prose">
                  ${(p.paragraphs || []).map(par => `<p>${tx(par)}</p>`).join('')}
                </div>

                ${p.features?.length ? `
                  <div style="padding-top:6px;">
                    <h3 style="font-size:17px;margin-bottom:12px;">Ключевые возможности</h3>
                    <ul class="feature-list">
                      ${p.features.map(ft => `<li>${tx(ft)}</li>`).join('')}
                    </ul>
                  </div>
                ` : ''}

                ${p.interfaces?.length ? `
                  <div style="padding-top:6px;">
                    <div class="mono" style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:8px;">Интерфейсы и стандарты</div>
                    <div class="pcard__chips">
                      ${p.interfaces.map(it => `<span class="spec-chip">${tx(it)}</span>`).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            </div>

            <!-- Интерактивный эмулятор экрана СЭМ-3 -->
            ${p.hasLcdDemo ? `
              <div class="lcd-emulator reveal" id="sem3Emulator">
                <div class="lcd-head">
                  <div>
                    <div class="sec-eyebrow" style="margin-bottom:4px;">Интерактивная демонстрация</div>
                    <h3>${tx('Экран сумматора СЭМ-3 (ЖК 5,7″ · 320×240)')}</h3>
                  </div>
                  <div class="lcd-modes" role="group" aria-label="Режим экрана СЭМ-3">
                    <button type="button" class="lcd-mode-btn ${state.lcd.mode === 'day' ? 'is-active' : ''}" data-lcd-mode="day">Мощность за сутки</button>
                    <button type="button" class="lcd-mode-btn ${state.lcd.mode === 'month' ? 'is-active' : ''}" data-lcd-mode="month">Энергия по дням</button>
                    <button type="button" class="lcd-mode-btn ${state.lcd.mode === 'menu' ? 'is-active' : ''}" data-lcd-mode="menu">Главное меню</button>
                  </div>
                </div>

                <div class="lcd-chassis">
                  <div class="lcd-bezel">
                    <div class="lcd-screen" id="sem3LcdScreen">${renderLcdScreen()}</div>
                  </div>
                  <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
                    <div class="lcd-keypad" aria-label="Кнопки навигации СЭМ-3">
                      <button type="button" class="sem-key" data-lcd-key="modePrev" title="Предыдущий экран">◄◄</button>
                      <button type="button" class="sem-key" data-lcd-key="up" title="Увеличить параметр / вверх">▲</button>
                      <button type="button" class="sem-key" data-lcd-key="modeNext" title="Следующий экран">►►</button>
                      <button type="button" class="sem-key" data-lcd-key="left" title="Сдвинуть маркер влево">◄</button>
                      <button type="button" class="sem-key" data-lcd-key="enter" title="Ввод" style="background:linear-gradient(145deg,#ffffff,#c2d2e4);color:#0a2070;">⏎</button>
                      <button type="button" class="sem-key" data-lcd-key="right" title="Сдвинуть маркер вправо">►</button>
                      <span></span>
                      <button type="button" class="sem-key" data-lcd-key="down" title="Уменьшить параметр / вниз">▼</button>
                      <span></span>
                    </div>
                    <span style="font-size:11px;color:#0f2440;text-align:center;font-weight:600;line-height:1.3;">
                      ◄► выбор поля<br>▲▼ дата / канал
                    </span>
                  </div>
                </div>

                <div class="lcd-legend">
                  <span><i style="background:#5b6572;"></i> Ночная зона</span>
                  <span><i style="background:#d6a400;"></i> Полупик</span>
                  <span><i style="background:#d42626;"></i> Утренний пик</span>
                  <span><i style="background:#1446c8;"></i> Вечерний пик</span>
                </div>
              </div>
            ` : ''}

            <!-- ПО / Формы / Конфигураторы -->
            ${p.inlineDownloads?.length ? `
              <div class="pd-block reveal">
                <h3>${p.slug === 'certificate' ? 'Форма заявки' : 'Программное обеспечение и утилиты'}</h3>
                <div class="doc-list">
                  ${p.inlineDownloads.map(renderDocRow).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Сравнительная матрица исполнений (БП-10-5 / БП-10-12) -->
            ${p.specMatrix ? `
              <div class="pd-block reveal">
                <h3>Сравнение исполнений БП-10-5 и БП-10-12</h3>
                <div class="table-scroll" style="box-shadow:none;">
                  <table class="data-table tnum">
                    <thead>
                      <tr>${p.specMatrix.headers.map(h => `<th>${tx(h)}</th>`).join('')}</tr>
                    </thead>
                    <tbody>
                      ${p.specMatrix.rows.map(r => `
                        <tr>
                          <td style="color:var(--muted);">${tx(r[0])}</td>
                          <td style="font-weight:600;">${tx(r[1])}</td>
                          <td style="font-weight:600;">${tx(r[2])}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}

            <!-- Технические характеристики -->
            ${p.specs?.length ? `
              <div class="pd-block reveal">
                <h3>Технические характеристики</h3>
                <table class="spec-table">
                  <tbody>
                    ${p.specs.map(s => `
                      <tr>
                        <th>${tx(s.k)}</th>
                        <td>${tx(s.v)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}

            <!-- Таблица поддерживаемых счётчиков (СЭМ-2.01) -->
            ${p.metersTable ? `
              <div class="pd-block reveal">
                <h3>Часто используемые типы счётчиков</h3>
                <div class="table-scroll" style="box-shadow:none;">
                  <table class="data-table">
                    <thead>
                      <tr><th>Тип счётчика</th><th>Интерфейс</th><th>Производитель</th></tr>
                    </thead>
                    <tbody>
                      ${p.metersTable.map(m => `
                        <tr>
                          <td class="mono" style="font-weight:600;font-size:13px;">${tx(m.models)}</td>
                          <td class="mono" style="font-size:12.5px;color:var(--brand);">${tx(m.iface)}</td>
                          <td style="color:var(--ink-2);">${tx(m.vendor)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}

            <!-- Распиновки контактов -->
            ${p.pinouts?.length ? p.pinouts.map(pin => `
              <div class="pd-block reveal">
                <h3>${tx(pin.title)}</h3>
                <div class="table-scroll" style="box-shadow:none;">
                  <table class="data-table mono" style="font-size:13px;">
                    <thead>
                      <tr>${pin.headers.map(h => `<th>${tx(h)}</th>`).join('')}</tr>
                    </thead>
                    <tbody>
                      ${pin.rows.map(r => `
                        <tr>
                          <td style="font-weight:700;color:var(--brand);">${tx(r[0])}</td>
                          <td>${tx(r[1])}</td>
                          <td style="color:var(--muted);">${tx(r[2])}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `).join('') : ''}

            <!-- Документация и сертификаты -->
            <div class="pd-block reveal">
              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px;">
                <h3 style="margin:0;">Документация и сертификаты</h3>
                <a href="#docs" style="font-size:13px;font-weight:600;color:var(--brand);">Все файлы раздела →</a>
              </div>
              ${p.docs?.length
                ? `<div class="doc-list">${p.docs.map(renderDocRow).join('')}</div>`
                : `<p style="font-size:14.5px;color:var(--muted);">${tx('Паспорт и актуальные схемы подключения предоставляются по запросу у специалистов УПП «Микрон» — позвоните +375 (212) 60-21-16 или оставьте заявку.')}</p>`
              }
            </div>

            <!-- С этим прибором часто используют -->
            ${relItems.length ? `
              <div style="margin-top:clamp(44px,6vw,72px);">
                <div class="sec-head sec-head--row reveal" style="margin-bottom:24px;">
                  <div>
                    <div class="sec-eyebrow">Совместимое оборудование</div>
                    <h2 style="font-size:clamp(22px,2.4vw,30px);">С этим прибором часто используют</h2>
                  </div>
                  <a href="#products" class="btn btn--secondary btn--sm">Весь каталог</a>
                </div>
                <div class="products-grid products-grid--4">
                  ${relItems.slice(0, 4).map((rp, i) => renderProductCard(rp, i)).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </section>
      </div>
    `;
  }

  /* ---------- СТРАНИЦА 4: ПРОГРАММНОЕ ОБЕСПЕЧЕНИЕ ---------- */
  function viewSoft() {
    return `
      <div class="view-enter">
        <section class="page-top">
          <div class="container">
            <nav class="breadcrumbs" aria-label="Хлебные крошки">
              <a href="#home">Главная</a><span class="sep">/</span><span>Программное обеспечение</span>
            </nav>
            <h1 class="page-title">Программное обеспечение</h1>
            <p class="sec-lead">
              ${tx('Собственные программные комплексы верхнего уровня, обновления, драйверы USB-ключей и бесплатные утилиты конфигурирования УСПД и коммуникаторов.')}
            </p>
          </div>
        </section>

        <section class="section section--tight">
          <div class="container">
            <div style="display:flex;flex-direction:column;gap:24px;">
              ${D.SOFTWARE.map((s, idx) => `
                <article class="pd-block reveal" style="margin-top:0;padding:clamp(22px,3.2vw,36px);">
                  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
                      <span class="badge badge--${esc(s.badgeTone)}">${tx(s.badge)}</span>
                      <span class="mono" style="font-size:12px;color:var(--muted);">0${idx + 1} · Windows</span>
                    </div>
                    <button type="button" class="btn btn--soft btn--sm" data-open-request="ПО «${esc(s.name)}»">Запросить ключ / лицензию</button>
                  </div>

                  <h2 style="font-size:clamp(24px,2.4vw,32px);margin-bottom:8px;">${tx(s.name)}</h2>
                  <div class="mono" style="font-size:12.5px;color:var(--brand);margin-bottom:14px;">Поддерживает: ${tx(s.devices)}</div>
                  <p style="font-size:15.5px;line-height:1.65;color:var(--ink-2);max-width:78ch;margin-bottom:18px;">${tx(s.summary)}</p>

                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;margin-bottom:22px;padding:18px;border-radius:var(--r-md);background:var(--surface-soft);border:1px solid var(--line);">
                    <div>
                      <h4 style="font-size:14px;margin-bottom:10px;">Собираемые данные</h4>
                      <ul class="feature-list">
                        ${s.dataTypes.map(d => `<li style="font-size:13.5px;">${tx(d)}</li>`).join('')}
                      </ul>
                    </div>
                    <div>
                      <h4 style="font-size:14px;margin-bottom:10px;">Отчётные формы</h4>
                      <ul class="feature-list">
                        ${s.reports.map(r => `<li style="font-size:13.5px;">${tx(r)}</li>`).join('')}
                      </ul>
                    </div>
                  </div>

                  <p class="mono" style="font-size:12px;color:var(--muted);margin-bottom:14px;">
                    Каналы: ${tx(s.channels)} · Требования: ${tx(s.req)}
                  </p>
                  ${s.note ? `<p style="font-size:13.5px;padding:11px 14px;border-radius:var(--r-xs);background:var(--amber-soft);color:#753e06;margin-bottom:16px;">${tx(s.note)}</p>` : ''}

                  <div class="doc-list">
                    ${s.downloads.map(renderDocRow).join('')}
                  </div>
                </article>
              `).join('')}
            </div>

            <!-- Утилиты настройки -->
            <div style="margin-top:clamp(44px,6vw,68px);">
              <div class="sec-head reveal" style="margin-bottom:22px;">
                <div class="sec-eyebrow">Бесплатные утилиты</div>
                <h2 style="font-size:clamp(24px,2.4vw,32px);">Конфигураторы приборов</h2>
              </div>

              <div class="soft-grid soft-grid--4">
                ${D.UTILITIES.map((u, i) => `
                  <div class="soft-card reveal reveal-delay-${i}">
                    <span class="badge badge--neutral" style="width:fit-content;">${tx(u.type)}</span>
                    <h3 class="soft-card__title" style="font-size:17.5px;">${tx(u.name)}</h3>
                    <a href="#product/${esc(u.slug)}" class="soft-card__dev">${tx(u.target)} →</a>
                    <p class="soft-card__desc">${tx(u.desc)}</p>
                    <div style="margin-top:auto;padding-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
                      <a href="${esc(u.url)}" target="_blank" rel="noopener" class="btn btn--primary btn--sm">${IC.dl} Скачать</a>
                      ${u.extraUrl ? `<a href="${esc(u.extraUrl)}" target="_blank" rel="noopener" class="btn btn--secondary btn--sm">${esc(u.extraLabel)}</a>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ---------- СТРАНИЦА 5: ДОКУМЕНТАЦИЯ ---------- */
  function renderDocsResults() {
    const q = state.docQuery.trim().toLowerCase();
    const wrap = $('#docsListWrap');
    const info = $('#docsCountInfo');
    if (!wrap) return;

    let totalFiles = 0;
    const filteredGroups = D.DOC_GROUPS.map(g => {
      const files = g.files.filter(file => {
        if (state.docKind !== 'all' && file.kind !== state.docKind) return false;
        if (!q) return true;
        return (`${g.title} ${g.subtitle || ''} ${file.title} ${file.type}`).toLowerCase().includes(q);
      });
      totalFiles += files.length;
      return { ...g, files };
    }).filter(g => g.files.length > 0);

    if (info) {
      info.textContent = typo(`Найдено ${totalFiles} документов в ${filteredGroups.length} разделах`);
    }

    if (!filteredGroups.length) {
      wrap.innerHTML = `<div class="empty-box"><h3 style="font-size:20px;margin-bottom:8px;">Документы не найдены</h3><p>Попробуйте другой поисковый запрос или выберите «Все файлы».</p></div>`;
      return;
    }

    wrap.innerHTML = filteredGroups.map(g => `
      <section class="doc-group">
        <div class="doc-group__head">
          <div class="doc-group__info">
            <img src="${esc(g.thumb)}" alt="${esc(g.title)}" width="48" height="48" loading="lazy">
            <div>
              <h3 style="font-size:17px;">${tx(g.title)}</h3>
              <span class="mono" style="font-size:11.5px;color:var(--muted);">${g.files.length}\u00a0файл${g.files.length === 1 ? '' : g.files.length < 5 ? 'а' : 'ов'}</span>
            </div>
          </div>
          <a href="#product/${esc(g.slug)}" class="btn btn--soft btn--sm">К прибору →</a>
        </div>
        <div class="doc-group__body">
          <div class="doc-list">
            ${g.files.map(renderDocRow).join('')}
          </div>
        </div>
      </section>
    `).join('');
  }

  function viewDocs() {
    const kinds = [
      { id: 'all', label: 'Все файлы' },
      { id: 'manual', label: 'Паспорта и руководства' },
      { id: 'cert', label: 'Сертификаты и декларации' },
      { id: 'soft', label: 'ПО и утилиты' },
      { id: 'schema', label: 'Схемы и формы' }
    ];
    return `
      <div class="view-enter">
        <section class="page-top">
          <div class="container">
            <nav class="breadcrumbs" aria-label="Хлебные крошки">
              <a href="#home">Главная</a><span class="sep">/</span><span>Документация</span>
            </nav>
            <h1 class="page-title">Документация и сертификаты</h1>
            <p class="sec-lead">
              ${tx('Паспорта, руководства по эксплуатации, сертификаты об утверждении типа РБ и РФ, декларации ТР ТС, схемы шкафов и программные утилиты. Все файлы открываются напрямую с официального сервера mikron.by.')}
            </p>
          </div>
        </section>

        <section class="section section--tight">
          <div class="container">
            <div class="filter-bar">
              <div class="chips-scroll">
                ${kinds.map(k => `
                  <button type="button" class="fchip ${state.docKind === k.id ? 'is-active' : ''}" data-doc-kind="${esc(k.id)}">
                    ${tx(k.label)}
                  </button>
                `).join('')}
              </div>
              <div class="search-input-wrap" style="max-width:520px;">
                ${IC.search}
                <input type="search" id="docSearchInput" class="search-input" value="${esc(state.docQuery)}" placeholder="Найти паспорт, сертификат, схему, PrgMK, apk…" aria-label="Поиск документов">
              </div>
            </div>

            <div class="results-info mono" id="docsCountInfo"></div>
            <div id="docsListWrap"></div>
          </div>
        </section>
      </div>
    `;
  }

  /* ---------- СТРАНИЦА 6: НОВОСТИ ---------- */
  function viewNews() {
    const years = ['all', '2026', '2025', '2024', '2023'];
    const items = state.newsYear === 'all' ? D.NEWS : D.NEWS.filter(n => n.year === state.newsYear);
    return `
      <div class="view-enter">
        <section class="page-top">
          <div class="container">
            <nav class="breadcrumbs" aria-label="Хлебные крошки">
              <a href="#home">Главная</a><span class="sep">/</span><span>Новости</span>
            </nav>
            <h1 class="page-title">Новости компании</h1>
            <p class="sec-lead">${tx('Обновления прошивок и конфигураторов, новые приборы, драйверы счётчиков и продление сертификатов.')}</p>
          </div>
        </section>

        <section class="section section--tight">
          <div class="container">
            <div class="chips-scroll" style="margin-bottom:24px;">
              ${years.map(y => {
                const cnt = y === 'all' ? D.NEWS.length : D.NEWS.filter(n => n.year === y).length;
                return `<button type="button" class="fchip ${state.newsYear === y ? 'is-active' : ''}" data-news-year="${y}">${y === 'all' ? 'Все годы' : y} <span class="cnt">${cnt}</span></button>`;
              }).join('')}
            </div>

            <div class="news-grid news-grid--2">
              ${items.map((n, i) => renderNewsCard(n, i)).join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ---------- СТРАНИЦА 7: О КОМПАНИИ ---------- */
  function viewAbout() {
    return `
      <div class="view-enter">
        <section class="page-top">
          <div class="container">
            <nav class="breadcrumbs" aria-label="Хлебные крошки">
              <a href="#home">Главная</a><span class="sep">/</span><span>О компании</span>
            </nav>
            <h1 class="page-title">${tx('УПП «Микрон»')}</h1>
            <p class="sec-lead">${tx(D.CONTACTS.companyFull)} — разработка и производство оборудования и ПО для систем учёта энергоресурсов в г. Витебске.</p>
          </div>
        </section>

        <section class="section section--tight">
          <div class="container">
            <div class="about-split" style="margin-bottom:clamp(42px,5vw,68px);">
              <div class="about-photo reveal">
                <img src="img/editorial/about-engineering.webp" alt="Лаборатория разработки УПП Микрон" width="1344" height="756">
                <span class="about-photo__cap">Собственное КБ и производство · Беларусь</span>
              </div>
              <div class="about-copy reveal reveal-delay-1">
                <div class="sec-eyebrow">Опыт и надёжность</div>
                <h2 style="font-size:clamp(24px,2.5vw,34px);">${tx('Более 2 000 предприятий в Беларуси и России')}</h2>
                <p>
                  ${tx('Основная сфера деятельности предприятия — разработка и производство оборудования и программного обеспечения для построения промышленных систем коммерческого и технического учёта электроэнергии, систем бытового учёта электроэнергии и воды, а также учёта тепловой энергии на предприятии.')}
                </p>
                <p>
                  ${tx('Автоматизированными системами на базе СЭМ-2.01 и СЭМ-3 оснащены крупнейшие заводы и стратегические объекты Беларуси и России. В сегменте бытового учёта только в Витебской области установлено свыше 1 000 контроллеров КУБ-1 и КУБ-1М, а во вновь вводимых домах реализован квартирный учёт воды с передачей данных в УП «Водоканал».')}
                </p>
                <p>
                  ${tx('На предприятии работают высококвалифицированные инженеры и программисты в области электронной техники. Специалисты всегда готовы проконсультировать и помочь с пуско-наладочными работами по вводу АСКУЭ в эксплуатацию.')}
                </p>
              </div>
            </div>

            <!-- Ключевые внедрения -->
            <div class="clients-cols" style="margin-bottom:clamp(42px,5vw,68px);">
              <div class="client-card reveal">
                <div class="sec-eyebrow">Республика Беларусь</div>
                <h3 style="font-size:21px;margin-bottom:14px;">Знаковые объекты и заводы</h3>
                <ul class="feature-list">
                  ${D.NOTABLE_CLIENTS.belarus.map(c => `<li>${tx(c)}</li>`).join('')}
                </ul>
              </div>
              <div class="client-card reveal reveal-delay-1">
                <div class="sec-eyebrow">Российская Федерация</div>
                <h3 style="font-size:21px;margin-bottom:14px;">Москва, Зеленоград и регионы</h3>
                <ul class="feature-list">
                  ${D.NOTABLE_CLIENTS.russia.map(c => `<li>${tx(c)}</li>`).join('')}
                </ul>
              </div>
            </div>

            <!-- Партнёры (SVG) -->
            <div class="sec-head reveal" style="margin-bottom:22px;">
              <div class="sec-eyebrow">Партнёры</div>
              <h2 style="font-size:clamp(22px,2.3vw,30px);">Компании, которые нам доверяют</h2>
            </div>
            <div class="partners-grid" style="margin-bottom:clamp(44px,6vw,72px);">
              ${D.PARTNERS.map((pt, i) => `
                <div class="partner-tile reveal reveal-delay-${i % 4}">
                  <img src="${esc(pt.svg)}" alt="${esc(pt.name)}" decoding="async">
                  <span>${tx(pt.note)}</span>
                </div>
              `).join('')}
            </div>

            <!-- Производители счётчиков -->
            <div class="sec-head reveal" style="margin-bottom:22px;">
              <div class="sec-eyebrow">Совместимость</div>
              <h2 style="font-size:clamp(22px,2.3vw,30px);">Поддерживаемые производители счётчиков</h2>
            </div>
            <div class="meters-grid" style="margin-bottom:clamp(48px,6vw,76px);">
              ${D.METER_PARTNERS.map(m => `
                <div class="meter-tile reveal">
                  <strong>${tx(m.name)}</strong>
                  <span class="city">${tx(m.city)}</span>
                  <span class="models">${tx(m.models)}</span>
                </div>
              `).join('')}
            </div>

            <!-- Контакты и карта -->
            <div class="sec-head reveal" style="margin-bottom:24px;">
              <div class="sec-eyebrow">Контактная информация</div>
              <h2 style="font-size:clamp(24px,2.5vw,34px);">Офис и отдел разработки в Витебске</h2>
            </div>
            ${renderContactsBlock('aboutMap')}
          </div>
        </section>
      </div>
    `;
  }

  /* ---------- Роутер ---------- */
  function parseHash() {
    const raw = (location.hash || '#home').replace(/^#\/?/, '');
    const [seg1, seg2] = raw.split('/');
    const route = seg1 || 'home';
    return { route, param: decodeURIComponent(seg2 || '') };
  }

  function getScrollRoot() {
    return window.innerWidth <= 959 ? $('#pageScroll') : null;
  }

  function getScrollTop() {
    const root = getScrollRoot();
    return root ? root.scrollTop : window.scrollY;
  }

  function scrollToTop() {
    const root = getScrollRoot();
    if (root) root.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateHeaderState() {
    const header = $('#siteHeader');
    if (!header) return;
    const scY = getScrollTop();
    const isHero = state.route === 'home';
    const scrolled = scY > 36;
    const heroTop = isHero && !scrolled;
    header.classList.toggle('is-hero', heroTop);
    header.classList.toggle('is-scrolled', scrolled);
    document.documentElement.classList.toggle('is-hero-top', heroTop);
    const themeMeta = $('#themeColorMeta');
    if (themeMeta) themeMeta.setAttribute('content', heroTop ? '#0a121e' : '#ffffff');

    // Полоска прогресса чтения
    const bar = $('#scrollBar');
    if (bar) {
      const root = getScrollRoot();
      const max = root
        ? Math.max(1, root.scrollHeight - root.clientHeight)
        : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scY / max));
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    // Нежный параллакс фона Hero на десктопе
    const heroImg = $('#heroParallaxImg');
    if (heroImg && window.innerWidth > 900 && scY < 900) {
      heroImg.style.transform = `scale(1.03) translate3d(0, ${(scY * 0.12).toFixed(1)}px, 0)`;
    }
  }

  function renderApp() {
    const { route, param } = parseHash();
    state.route = route;
    state.param = param;

    if (route === 'products' && param) {
      if (D.CATEGORIES.some(c => c.id === param)) state.cat = param;
    } else if (route === 'products' && !param && !D.CATEGORIES.some(c => c.id === state.cat)) {
      state.cat = 'all';
    }

    const app = $('#app');
    let title = 'УПП «Микрон» — Приборы и системы учёта энергоресурсов (АСКУЭ)';

    if (route === 'products') {
      const cat = getCat(state.cat);
      title = `${cat ? cat.name : 'Каталог продукции'} — УПП «Микрон»`;
      app.innerHTML = viewProducts();
      renderCatalogResults();
    } else if (route === 'product') {
      const p = getProd(param);
      title = p ? `${p.name} — ${p.fullTitle} | УПП «Микрон»` : 'Прибор не найден — УПП «Микрон»';
      app.innerHTML = viewProduct(param);
    } else if (route === 'soft') {
      title = 'Программное обеспечение — УПП «Микрон»';
      app.innerHTML = viewSoft();
    } else if (route === 'docs') {
      title = 'Документация и сертификаты — УПП «Микрон»';
      app.innerHTML = viewDocs();
      renderDocsResults();
    } else if (route === 'news') {
      title = 'Новости компании — УПП «Микрон»';
      app.innerHTML = viewNews();
    } else if (route === 'about') {
      title = 'О компании и контакты — УПП «Микрон»';
      app.innerHTML = viewAbout();
      setTimeout(() => initLeafletMap('aboutMap'), 60);
    } else {
      state.route = 'home';
      app.innerHTML = viewHome();
      setTimeout(() => initLeafletMap('homeMap'), 80);
      animateHeroMetrics();
    }

    document.title = title;

    // Активный пункт меню
    const navKey = route === 'product' ? 'products' : state.route;
    $$('[data-nav]').forEach(a => a.classList.toggle('is-active', a.dataset.nav === navKey));

    scrollToTop();
    updateHeaderState();
    bindTiltCards();
    observeReveals();
    updateCompareTray();
  }

  /* ---------- Анимации появления, счётчики и курсорный блик ---------- */
  function observeReveals() {
    const els = $$('.reveal:not(.is-in)');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach(e => e.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { root: getScrollRoot(), rootMargin: '0px 0px -30px 0px', threshold: 0.04 });
    els.forEach(e => io.observe(e));
    // Защита: гарантированно раскрыть видимые элементы на первом экране
    requestAnimationFrame(() => {
      els.forEach(e => {
        const r = e.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.98) {
          e.classList.add('is-in');
          io.unobserve(e);
        }
      });
    });
  }

  function animateHeroMetrics() {
    if (state.metricsAnimated || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    state.metricsAnimated = true;
    $$('[data-count-to]').forEach(el => {
      const target = Number(el.dataset.countTo);
      const suffix = el.dataset.countSuffix || '';
      const dur = 900;
      const start = performance.now();
      const fmt = (n) => n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') : String(n);
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = fmt(Math.round(target * eased)) + suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function bindTiltCards() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('[data-tilt]').forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        card.style.setProperty('--rx', `${((0.5 - y) * 3.4).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${((x - 0.5) * 3.4).toFixed(2)}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Сравнение приборов ---------- */
  function toggleCompare(slug) {
    const i = state.compare.indexOf(slug);
    const p = getProd(slug);
    if (i >= 0) {
      state.compare.splice(i, 1);
      showToast(`${p?.name || 'Прибор'} убран из сравнения`);
    } else {
      if (state.compare.length >= 4) {
        showToast('Можно сравнить до 4 приборов одновременно');
        return;
      }
      state.compare.push(slug);
      showToast(`${p?.name || 'Прибор'} добавлен к сравнению`);
    }
    updateCompareTray();
    // Обновляем кнопки на текущей странице
    $$(`[data-toggle-compare="${slug}"]`).forEach(btn => {
      const active = state.compare.includes(slug);
      if (btn.classList.contains('pcard__cmp-btn')) {
        btn.classList.toggle('is-selected', active);
        btn.innerHTML = active ? IC.check : IC.compare;
      } else if (btn.id === 'pdCompareBtn') {
        btn.className = `btn ${active ? 'btn--soft' : 'btn--secondary'} btn--lg`;
        btn.innerHTML = active ? `${IC.check} В сравнении` : `${IC.compare} Сравнить`;
      } else {
        btn.className = `btn btn--sm ${active ? 'btn--primary' : 'btn--secondary'}`;
        btn.innerHTML = active ? IC.check : IC.compare;
      }
    });
  }

  function updateCompareTray() {
    const tray = $('#compareTray');
    const thumbs = $('#compareTrayThumbs');
    const txt = $('#compareTrayText');
    if (!tray) return;
    if (!state.compare.length) {
      tray.classList.remove('is-visible');
      return;
    }
    tray.classList.add('is-visible');
    thumbs.innerHTML = state.compare.map(s => {
      const p = getProd(s);
      return `<span class="compare-tray__item" title="${esc(p?.name)}"><img src="${esc(p?.thumb)}" alt="${esc(p?.name)}"></span>`;
    }).join('');
    const n = state.compare.length;
    txt.textContent = `${n}\u00a0прибор${n === 1 ? '' : 'а'}`;
  }

  function renderHomeMobileCompare(controllers, cmpRows) {
    const left = controllers.find(c => c.slug === state.homeCmpPair[0]) || controllers[0];
    const right = controllers.find(c => c.slug === state.homeCmpPair[1]) || controllers[1] || controllers[0];
    const pair = [left, right];

    return `
      <div class="cmp-m-card">
        <div class="cmp-m-head">
          ${pair.map((p, slot) => `
            <div class="cmp-m-col">
              <select class="cmp-m-select" data-home-cmp-slot="${slot}" aria-label="Выбрать прибор ${slot + 1}">
                ${controllers.map(c => `<option value="${esc(c.slug)}" ${c.slug === p.slug ? 'selected' : ''}>${tx(c.name)}</option>`).join('')}
              </select>
              <a href="#product/${esc(p.slug)}" class="cmp-m-prod">
                <img src="${esc(p.thumb)}" alt="${esc(p.name)}" width="46" height="46" loading="lazy">
                <div style="min-width:0;">
                  <strong>${tx(p.name)}</strong>
                  <span style="font-size:11px;color:var(--brand);font-weight:600;">Открыть →</span>
                </div>
              </a>
            </div>
          `).join('')}
        </div>

        <div class="tnum">
          ${cmpRows.map(r => `
            <div class="cmp-m-row">
              <div class="cmp-m-label">${tx(r.k)}</div>
              <div class="cmp-m-vals">
                <div class="cmp-m-val">${tx(left.compare[r.f])}</div>
                <div class="cmp-m-val">${tx(right.compare[r.f])}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderModalMobileCompare(items, allKeys) {
    if (items.length === 1) {
      const p = items[0];
      return `
        <div class="cmp-m-card">
          <div class="cmp-m-head is-one">
            <div class="cmp-m-col">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <a href="#product/${esc(p.slug)}" class="cmp-m-prod" data-close-modal="compareModal">
                  <img src="${esc(p.thumb)}" alt="${esc(p.name)}">
                  <strong>${tx(p.name)}</strong>
                </a>
                <button type="button" data-remove-cmp="${esc(p.slug)}" style="font-size:12px;color:#b42318;font-weight:600;">Убрать</button>
              </div>
              <span style="font-size:12px;color:var(--muted);">Добавьте второй прибор из каталога, чтобы сравнить их рядом.</span>
            </div>
          </div>
          <div class="tnum">
            <div class="cmp-m-row">
              <div class="cmp-m-label">Интерфейсы</div>
              <div class="cmp-m-vals is-one">
                <div class="cmp-m-val mono" style="font-size:12px;">${p.interfaces?.length ? esc(p.interfaces.join(', ')) : '—'}</div>
              </div>
            </div>
            ${allKeys.map(k => {
              const found = (p.specs || []).find(s => s.k === k);
              return `
                <div class="cmp-m-row">
                  <div class="cmp-m-label">${tx(k)}</div>
                  <div class="cmp-m-vals is-one">
                    <div class="cmp-m-val ${found ? '' : 'cmp-m-val--muted'}">${found ? tx(found.v) : '—'}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    let i0 = Math.min(state.modalCmpPair[0], items.length - 1);
    let i1 = Math.min(state.modalCmpPair[1], items.length - 1);
    if (i0 === i1) i1 = i0 === 0 ? 1 : 0;
    state.modalCmpPair = [i0, i1];
    const pair = [items[i0], items[i1]];
    const pairIdx = [i0, i1];

    return `
      <div class="cmp-m-card">
        <div class="cmp-m-head">
          ${pair.map((p, slot) => `
            <div class="cmp-m-col">
              ${items.length > 2 ? `
                <select class="cmp-m-select" data-modal-cmp-slot="${slot}" aria-label="Прибор ${slot + 1}">
                  ${items.map((it, idx) => `<option value="${idx}" ${idx === pairIdx[slot] ? 'selected' : ''}>${tx(it.name)}</option>`).join('')}
                </select>
              ` : ''}
              <a href="#product/${esc(p.slug)}" class="cmp-m-prod" data-close-modal="compareModal">
                <img src="${esc(p.thumb)}" alt="${esc(p.name)}">
                <strong>${tx(p.name)}</strong>
              </a>
              <button type="button" data-remove-cmp="${esc(p.slug)}" style="font-size:11.5px;color:#b42318;text-align:left;font-weight:500;">Убрать</button>
            </div>
          `).join('')}
        </div>

        <div class="tnum">
          <div class="cmp-m-row">
            <div class="cmp-m-label">Интерфейсы</div>
            <div class="cmp-m-vals">
              ${pair.map(p => `<div class="cmp-m-val mono" style="font-size:11.5px;">${p.interfaces?.length ? esc(p.interfaces.join(', ')) : '—'}</div>`).join('')}
            </div>
          </div>
          ${allKeys.map(k => `
            <div class="cmp-m-row">
              <div class="cmp-m-label">${tx(k)}</div>
              <div class="cmp-m-vals">
                ${pair.map(p => {
                  const found = (p.specs || []).find(s => s.k === k);
                  return `<div class="cmp-m-val ${found ? '' : 'cmp-m-val--muted'}">${found ? tx(found.v) : '—'}</div>`;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function openCompareModal() {
    const body = $('#compareModalBody');
    const items = state.compare.map(getProd).filter(Boolean);
    if (!items.length) return;

    const allKeys = [];
    items.forEach(p => (p.specs || []).forEach(s => {
      if (!allKeys.includes(s.k)) allKeys.push(s.k);
    }));

    body.innerHTML = `
      <div class="table-scroll cmp-desktop-only" style="box-shadow:none;">
        <table class="cmp-table" style="min-width:${Math.max(520, items.length * 190 + 180)}px;">
          <thead>
            <tr>
              <th class="sticky-col">Параметр</th>
              ${items.map(p => `
                <th>
                  <div class="cmp-head-card">
                    <a href="#product/${esc(p.slug)}" data-close-modal="compareModal">
                      <img src="${esc(p.thumb)}" alt="${esc(p.name)}">
                    </a>
                    <a href="#product/${esc(p.slug)}" data-close-modal="compareModal"><strong>${tx(p.name)}</strong></a>
                    <button type="button" data-remove-cmp="${esc(p.slug)}" style="font-size:11.5px;color:#b42318;text-align:left;font-weight:500;">Убрать</button>
                  </div>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody class="tnum">
            <tr>
              <th class="sticky-col">Интерфейсы</th>
              ${items.map(p => `<td class="mono" style="font-size:12px;">${p.interfaces?.length ? esc(p.interfaces.join(', ')) : '—'}</td>`).join('')}
            </tr>
            ${allKeys.map(k => `
              <tr>
                <th class="sticky-col">${tx(k)}</th>
                ${items.map(p => {
                  const found = (p.specs || []).find(s => s.k === k);
                  return `<td>${found ? tx(found.v) : '<span style="color:var(--muted-2);">—</span>'}</td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="cmp-mobile-only" id="modalMobileCmpWrap">
        ${renderModalMobileCompare(items, allKeys)}
      </div>
    `;
    openModal('compareModal');
  }

  /* ---------- Глобальный поиск (Ctrl+K) ---------- */
  function renderCmdSearch(query) {
    const box = $('#cmdResults');
    if (!box) return;
    const q = query.trim().toLowerCase();

    if (!q) {
      const quick = ['sem3', 'sem2', 'cub1m', 'mk-1', 'rs485', 'lr-1', 'usv-1'].map(getProd).filter(Boolean);
      box.innerHTML = `
        <div class="cmd-group-label">Популярные приборы</div>
        ${quick.map(p => `
          <a href="#product/${esc(p.slug)}" class="cmd-item" data-close-modal="searchModal">
            <img src="${esc(p.thumb)}" alt="">
            <div style="min-width:0;">
              <strong style="display:block;font-size:14px;">${tx(p.name)}</strong>
              <span style="display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${tx(p.tagline)}</span>
            </div>
          </a>
        `).join('')}
      `;
      return;
    }

    const prods = D.PRODUCTS.filter(p => (`${p.name} ${p.fullTitle} ${p.tagline} ${(p.interfaces||[]).join(' ')}`).toLowerCase().includes(q)).slice(0, 6);
    const softs = D.SOFTWARE.filter(s => (`${s.name} ${s.devices} ${s.summary}`).toLowerCase().includes(q));
    const docs = [];
    D.DOC_GROUPS.forEach(g => g.files.forEach(file => {
      if ((`${g.title} ${file.title} ${file.type}`).toLowerCase().includes(q) && docs.length < 6) {
        docs.push({ ...file, group: g.title });
      }
    }));

    if (!prods.length && !softs.length && !docs.length) {
      box.innerHTML = `<div style="padding:36px 20px;text-align:center;color:var(--muted);font-size:14px;">По запросу «${esc(query)}» ничего не найдено</div>`;
      return;
    }

    let html = '';
    if (prods.length) {
      html += `<div class="cmd-group-label">Приборы (${prods.length})</div>`;
      html += prods.map(p => `
        <a href="#product/${esc(p.slug)}" class="cmd-item" data-close-modal="searchModal">
          <img src="${esc(p.thumb)}" alt="">
          <div style="min-width:0;">
            <strong style="display:block;font-size:14px;">${tx(p.name)}</strong>
            <span style="display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${tx(p.tagline)}</span>
          </div>
        </a>
      `).join('');
    }
    if (softs.length) {
      html += `<div class="cmd-group-label">Программное обеспечение</div>`;
      html += softs.map(s => `
        <a href="#soft" class="cmd-item" data-close-modal="searchModal">
          <span class="ext-pill ext-pill--zip">ПО</span>
          <div style="min-width:0;">
            <strong style="display:block;font-size:14px;">${tx(s.name)}</strong>
            <span style="display:block;font-size:12px;color:var(--muted);">${tx(s.devices)}</span>
          </div>
        </a>
      `).join('');
    }
    if (docs.length) {
      html += `<div class="cmd-group-label">Документация</div>`;
      html += docs.map(d => `
        <a href="${esc(d.url)}" target="_blank" rel="noopener" class="cmd-item">
          <span class="ext-pill ext-pill--${esc((d.type||'pdf').toLowerCase())}">${esc(d.type||'PDF')}</span>
          <div style="min-width:0;">
            <strong style="display:block;font-size:13.5px;">${tx(d.title)}</strong>
            <span style="display:block;font-size:11.5px;color:var(--muted);">${tx(d.group)}</span>
          </div>
        </a>
      `).join('');
    }
    box.innerHTML = html;
  }

  /* ---------- Модальные окна и мобильное меню ---------- */
  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  function closeModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
    if (!$$('.modal.is-open').length && !$('#mobileDrawer')?.classList.contains('is-open')) {
      document.body.classList.remove('modal-open');
    }
  }

  function closeAllModals() {
    $$('.modal.is-open').forEach(m => closeModal(m.id));
    closeDrawer();
  }

  function openDrawer() {
    const d = $('#mobileDrawer');
    if (!d) return;
    d.classList.add('is-open');
    d.setAttribute('aria-hidden', 'false');
    $('#openDrawerBtn')?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('modal-open');
  }

  function closeDrawer() {
    const d = $('#mobileDrawer');
    if (!d) return;
    d.classList.remove('is-open');
    d.setAttribute('aria-hidden', 'true');
    $('#openDrawerBtn')?.setAttribute('aria-expanded', 'false');
    if (!$$('.modal.is-open').length) document.body.classList.remove('modal-open');
  }

  function openRequestModal(topic = '') {
    closeDrawer();
    const t = $('#reqTopic');
    if (t) t.value = topic || '';
    openModal('requestModal');
    setTimeout(() => ($('#reqName') || t)?.focus(), 120);
  }

  /* ---------- Делегирование событий ---------- */
  document.addEventListener('click', (e) => {
    const target = e.target;

    // Закрытие мобильного меню
    if (target.closest('[data-close-drawer]')) {
      closeDrawer();
    }

    // Закрытие модалок
    const closeM = target.closest('[data-close-modal]');
    if (closeM) {
      closeModal(closeM.dataset.closeModal);
    }

    // Открытие заявки
    const reqBtn = target.closest('[data-open-request]');
    if (reqBtn) {
      openRequestModal(reqBtn.dataset.openRequest);
      return;
    }

    // Копирование email
    const cp = target.closest('[data-copy]');
    if (cp) {
      copyText(cp.dataset.copy, `Адрес ${cp.dataset.copy} скопирован`);
      return;
    }

    // Переключение схемы АСКУЭ
    const topoBtn = target.closest('[data-topo-tab]');
    if (topoBtn) {
      state.topoId = topoBtn.dataset.topoTab;
      $$('[data-topo-tab]').forEach(b => {
        const active = b.dataset.topoTab === state.topoId;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      const wrap = $('#topoContainer');
      if (wrap) wrap.innerHTML = renderTopologyInner(state.topoId);
      return;
    }

    // Фильтр категорий каталога
    const catBtn = target.closest('[data-cat]');
    if (catBtn) {
      state.cat = catBtn.dataset.cat;
      state.auxSub = 'all';
      history.replaceState(null, '', state.cat === 'all' ? '#products' : `#products/${state.cat}`);
      $('#app').innerHTML = viewProducts();
      renderCatalogResults();
      return;
    }

    // Подфильтр вспомогательных приборов
    const subBtn = target.closest('[data-aux-sub]');
    if (subBtn) {
      state.auxSub = subBtn.dataset.auxSub;
      $$('[data-aux-sub]').forEach(b => b.classList.toggle('is-active', b.dataset.auxSub === state.auxSub));
      renderCatalogResults();
      return;
    }

    // Переключатель плитка / таблица
    const viewBtn = target.closest('[data-cat-view]');
    if (viewBtn) {
      state.catView = viewBtn.dataset.catView;
      $$('[data-cat-view]').forEach(b => b.classList.toggle('is-active', b.dataset.catView === state.catView));
      renderCatalogResults();
      return;
    }

    // Переключатель 1 / 2 колонки на мобильном
    if (target.closest('#toggleMobileColsBtn')) {
      state.mobileSingleCol = !state.mobileSingleCol;
      $('#toggleMobileColsBtn').textContent = state.mobileSingleCol ? '2 в ряд' : 'Крупно (1 в ряд)';
      renderCatalogResults();
      return;
    }

    // Сброс фильтров каталога
    if (target.closest('#resetCatFiltersBtn') || target.closest('#catSearchClear')) {
      state.catQuery = '';
      if (target.closest('#resetCatFiltersBtn')) {
        state.cat = 'all';
        state.auxSub = 'all';
        history.replaceState(null, '', '#products');
      }
      $('#app').innerHTML = viewProducts();
      renderCatalogResults();
      return;
    }

    // Добавить / убрать сравнение
    const cmpBtn = target.closest('[data-toggle-compare]');
    if (cmpBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleCompare(cmpBtn.dataset.toggleCompare);
      return;
    }

    const remCmp = target.closest('[data-remove-cmp]');
    if (remCmp) {
      toggleCompare(remCmp.dataset.removeCmp);
      if (state.compare.length) openCompareModal();
      else closeModal('compareModal');
      return;
    }

    // Фильтр документации
    const dk = target.closest('[data-doc-kind]');
    if (dk) {
      state.docKind = dk.dataset.docKind;
      $$('[data-doc-kind]').forEach(b => b.classList.toggle('is-active', b.dataset.docKind === state.docKind));
      renderDocsResults();
      return;
    }

    // Фильтр новостей по году
    const ny = target.closest('[data-news-year]');
    if (ny) {
      state.newsYear = ny.dataset.newsYear;
      $('#app').innerHTML = viewNews();
      observeReveals();
      return;
    }

    // Галерея ракурсов на странице прибора
    const th = target.closest('[data-pd-thumb]');
    if (th) {
      const mainImg = $('#pdMainImg');
      if (mainImg) {
        mainImg.src = th.dataset.pdThumb;
      }
      $$('[data-pd-thumb]').forEach(b => b.classList.toggle('is-active', b === th));
      return;
    }

    // Эмулятор СЭМ-3: вкладки режимов
    const lcdM = target.closest('[data-lcd-mode]');
    if (lcdM) {
      state.lcd.mode = lcdM.dataset.lcdMode;
      state.lcd.hoverBar = null;
      updateLcdDOM();
      return;
    }

    // Эмулятор СЭМ-3: клик по пункту меню
    const lcdMenu = target.closest('[data-lcd-menu]');
    if (lcdMenu) {
      const idx = Number(lcdMenu.dataset.lcdMenu);
      state.lcd.menuIdx = idx;
      if (idx === 1) state.lcd.mode = 'day';
      else if (idx === 2) state.lcd.mode = 'month';
      updateLcdDOM();
      return;
    }

    // Эмулятор СЭМ-3: аппаратные кнопки
    const lcdK = target.closest('[data-lcd-key]');
    if (lcdK) {
      const k = lcdK.dataset.lcdKey;
      const modes = ['day', 'month', 'menu'];
      if (k === 'modeNext') {
        state.lcd.mode = modes[(modes.indexOf(state.lcd.mode) + 1) % modes.length];
        state.lcd.hoverBar = null;
      } else if (k === 'modePrev') {
        state.lcd.mode = modes[(modes.indexOf(state.lcd.mode) + modes.length - 1) % modes.length];
        state.lcd.hoverBar = null;
      } else if (state.lcd.mode === 'menu') {
        if (k === 'up') state.lcd.menuIdx = (state.lcd.menuIdx + LCD_MENU.length - 1) % LCD_MENU.length;
        if (k === 'down') state.lcd.menuIdx = (state.lcd.menuIdx + 1) % LCD_MENU.length;
        if (k === 'enter') state.lcd.mode = state.lcd.menuIdx === 2 ? 'month' : 'day';
      } else {
        if (k === 'left') state.lcd.focusIdx = state.lcd.focusIdx === 0 ? 3 : 0;
        if (k === 'right') state.lcd.focusIdx = state.lcd.focusIdx === 3 ? 0 : 3;
        if (k === 'up' || k === 'down') {
          const dir = k === 'up' ? 1 : -1;
          if (state.lcd.focusIdx === 3) {
            state.lcd.chanIdx = (state.lcd.chanIdx + dir + LCD_CHANNELS.length) % LCD_CHANNELS.length;
          } else {
            state.lcd.dayIdx = (state.lcd.dayIdx + dir + LCD_DAYS.length) % LCD_DAYS.length;
          }
          state.lcd.hoverBar = null;
        }
        if (k === 'enter') state.lcd.mode = state.lcd.mode === 'day' ? 'month' : 'day';
      }
      updateLcdDOM();
      return;
    }

    // Клик по столбцу графика на мобильном
    const barEl = target.closest('[data-lcd-bar]');
    if (barEl) {
      state.lcd.hoverBar = Number(barEl.dataset.lcdBar);
      updateLcdDOM();
    }
  });

  // Наведение на столбцы графика СЭМ-3
  document.addEventListener('pointerover', (e) => {
    const barEl = e.target.closest?.('[data-lcd-bar]');
    if (barEl && e.pointerType === 'mouse') {
      const idx = Number(barEl.dataset.lcdBar);
      if (state.lcd.hoverBar !== idx) {
        state.lcd.hoverBar = idx;
        updateLcdDOM();
      }
    }
  });

  // Живой ввод поиска
  document.addEventListener('input', (e) => {
    if (e.target.id === 'catSearchInput') {
      state.catQuery = e.target.value;
      renderCatalogResults();
    } else if (e.target.id === 'docSearchInput') {
      state.docQuery = e.target.value;
      renderDocsResults();
    } else if (e.target.id === 'cmdSearchInput') {
      renderCmdSearch(e.target.value);
    }
  });

  // Переключение приборов в мобильном сравнении
  document.addEventListener('change', (e) => {
    const homeSlot = e.target.closest?.('[data-home-cmp-slot]');
    if (homeSlot) {
      const slot = Number(homeSlot.dataset.homeCmpSlot);
      state.homeCmpPair[slot] = homeSlot.value;
      const controllers = ['sem3', 'sem2', 'sem2m', 'cub1', 'cub1m', 'ktu1'].map(getProd).filter(Boolean);
      const cmpRows = [
        { k: 'Назначение', f: 'role' },
        { k: 'Каналы / счётчики', f: 'channels' },
        { k: 'Глубина архива', f: 'storage' },
        { k: 'Порты RS485', f: 'rs485' },
        { k: 'Порты RS232', f: 'rs232' },
        { k: 'Связь наверх', f: 'uplink' },
        { k: 'Индикация', f: 'display' },
        { k: 'Питание', f: 'power' },
        { k: 'Исполнение', f: 'mount' }
      ];
      const wrap = $('#homeMobileCmpWrap');
      if (wrap) wrap.innerHTML = renderHomeMobileCompare(controllers, cmpRows);
      return;
    }
    const modalSlot = e.target.closest?.('[data-modal-cmp-slot]');
    if (modalSlot) {
      const slot = Number(modalSlot.dataset.modalCmpSlot);
      state.modalCmpPair[slot] = Number(modalSlot.value);
      const items = state.compare.map(getProd).filter(Boolean);
      const allKeys = [];
      items.forEach(p => (p.specs || []).forEach(s => { if (!allKeys.includes(s.k)) allKeys.push(s.k); }));
      const wrap = $('#modalMobileCmpWrap');
      if (wrap) wrap.innerHTML = renderModalMobileCompare(items, allKeys);
    }
  });

  // Клавиатурные сочетания (Ctrl+K / Escape)
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openModal('searchModal');
      const inp = $('#cmdSearchInput');
      if (inp) { inp.value = ''; renderCmdSearch(''); setTimeout(() => inp.focus(), 60); }
    } else if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  /* ---------- Инициализация ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    $('#openDrawerBtn')?.addEventListener('click', openDrawer);
    $('#headerRequestBtn')?.addEventListener('click', () => openRequestModal(''));
    $('#drawerRequestBtn')?.addEventListener('click', () => openRequestModal(''));
    $('#footerRequestBtn')?.addEventListener('click', () => openRequestModal(''));

    $('#openSearchBtn')?.addEventListener('click', () => {
      openModal('searchModal');
      const inp = $('#cmdSearchInput');
      if (inp) { inp.value = ''; renderCmdSearch(''); setTimeout(() => inp.focus(), 60); }
    });

    $('#openCompareModalBtn')?.addEventListener('click', openCompareModal);
    $('#clearCompareBtn')?.addEventListener('click', () => {
      state.compare = [];
      updateCompareTray();
      renderApp();
      showToast('Список сравнения очищен');
    });

    // Отправка формы заявки (валидация + mailto fallback)
    $('#requestForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#reqName').value.trim();
      const contact = $('#reqContact').value.trim();
      const topic = $('#reqTopic').value.trim();
      const msg = $('#reqMsg').value.trim();
      if (!name || !contact) {
        showToast('Пожалуйста, укажите имя и телефон или email');
        (!name ? $('#reqName') : $('#reqContact')).focus();
        return;
      }
      const subject = encodeURIComponent(`Заявка с сайта mikron.by: ${topic || 'Консультация'}`);
      const body = encodeURIComponent(`Имя: ${name}\nКонтакт: ${contact}\nТема: ${topic || '—'}\n\nКомментарий:\n${msg || '—'}`);
      closeModal('requestModal');
      $('#requestForm').reset();
      showToast('Заявка оформлена! Также можно отправить копию на info@mikron.by');
      // Аккуратно открываем почтовый клиент только если не мешает SPA (не перехватываем навигацию)
      const note = document.createElement('a');
      note.href = `mailto:info@mikron.by?subject=${subject}&body=${body}`;
      note.style.display = 'none';
      document.body.appendChild(note);
      setTimeout(() => note.remove(), 200);
    });

    window.addEventListener('scroll', updateHeaderState, { passive: true });
    $('#pageScroll')?.addEventListener('scroll', updateHeaderState, { passive: true });
    window.addEventListener('resize', updateHeaderState, { passive: true });
    window.addEventListener('hashchange', renderApp);

    renderApp();
  });
})();
