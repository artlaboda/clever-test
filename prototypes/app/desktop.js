/* clever.by — десктопный сайт (12.11). Загружается только на компьютере (окно шире 860 px, мышь, стенд выключен) — см. загрузку
   после основных стилей в index.html и deskSync / deskApi там же. Всё приложение — в index.html; здесь только то, что меняет
   поведение на широком экране: шапка, корзина панелью справа, окна, стрелки лент, комета сквозь затемнение. Оформление —
   desktop.css (всё под классом html.desk). index.html вызывает отсюда только Desk.chrome / close / cartToggle / dishAdded */
window.cleverDesk = function (A) {
    'use strict';
    var S = A.S, app = A.app, $$ = A.$$, ic = A.ic, esc = A.esc, addr = A.addr, city = A.city, Splash = A.Splash, deskOn = A.deskOn, standOn = A.standOn, popScreen = A.popScreen, pushScreen = A.pushScreen, renderHome = A.renderHome, syncChrome = A.syncChrome, syncDish = A.syncDish, cntSet = A.cntSet, closeSheetNice = A.closeSheetNice, fxFly = A.fxFly, fxPt = A.fxPt, fxOff = A.fxOff;

    // что за экран наверху: страница под шапкой или окно по центру
    function deskKind(id) { return !id ? '' : id === 'rest' ? 'page' : 'win'; }
    // шапка: адрес, поле поиска, «Войти» — перерисовываем, только если что-то сменилось
    /* 21.11: «верх очень хороший у Клевера. Я только про десктоп. Сделай такой же». Шапка по образцу clever.by: серая полоса
       со ссылками сверху; ниже — логотип, переключатель «Доставка / Навынос», адрес в рамке («📍 Минск ▾ ул. …» или зелёное
       «Укажите адрес»), справа значки поиска, поддержки и профиля и наша кнопка корзины; под шапкой на главной — категории
       текстом в строку («Все» на красной плашке). Профиль без входа — значок открывает вход (кнопки «Войти» в шапке больше нет) */
    var PIN = '<svg class="dh-pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2s-6.8-5.9-6.8-11.4a6.8 6.8 0 0 1 13.6 0c0 5.5-6.8 11.4-6.8 11.4z"/><circle cx="12" cy="9.9" r="2.4"/></svg>';
    var TEL = '<svg class="i dh-tel__ic" viewBox="0 0 24 24" aria-hidden="true"><path class="dh-tel__hand" d="M3.9 8.4c0-.92.7-1.68 1.62-1.74l1.55-.1c.54-.04 1.03.32 1.17.85l.65 2.45a1.08 1.08 0 0 1-.46 1.18l-1.14.72a8.9 8.9 0 0 0 4.95 4.95l.72-1.14a1.08 1.08 0 0 1 1.18-.46l2.45.65c.53.14.89.63.85 1.17l-.1 1.55c-.06.92-.82 1.62-1.74 1.62C9.05 20.1 3.9 14.95 3.9 8.4z"/><path class="dh-tel__bub" d="M12.5 7A3 3 0 0 1 15.5 4h2a3 3 0 0 1 3 3v.9a3 3 0 0 1-3 3h-2.7L12.5 12.5V7z"/></svg>';
    /* 28.11: «л2, с1, п1… по толщине линий одинаковые и стоят по высоте (по массе) одинаково» — поиск, поддержка и профиль в шапке:
       линия 1,9, рисунок ~18,5 px в квадрате 24 и по центру (лупа сдвинута вверх-влево, круг профиля уменьшен до r 8,3) */
    var SRCH = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.7" cy="10.7" r="6.75"/><path d="m15.5 15.5 5.1 5.1"/></svg>';
    var USR = '<svg class="i dh dh-user__ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.3"/><circle cx="12" cy="9.9" r="2.75"/><path d="M6.9 18c1.13-1.95 2.92-2.9 5.1-2.9s3.97.95 5.1 2.9"/></svg>';
    /* 23.11: бегущая строка длинного адреса в десктопной шапке — по образцу мобильной headRun/headEdge:
       края мягко тают маской (mask-image), работает одинаково чисто и в светлой, и в тёмной теме */
    function deskAddrEdge(t, l, r, now) {
        var from = t._edge || { l: 0, r: 0 }, t0 = performance.now();
        cancelAnimationFrame(t._edgeRaf);
        var put = function (a, b) {
            t._edge = { l: a, r: b };
            var g = a < .1 && b < .1 ? '' : 'linear-gradient(90deg, transparent, #000 ' + a.toFixed(1) + 'px, #000 calc(100% - ' + b.toFixed(1) + 'px), transparent)';
            t.style.webkitMaskImage = g; t.style.maskImage = g;
        };
        if (now) { put(l, r); return; }
        (function step(ts) {
            var k = Math.min(1, ((ts || performance.now()) - t0) / 500), e = k < .5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2;
            put(from.l + (l - from.l) * e, from.r + (r - from.r) * e);
            if (k < 1 && document.body.contains(t)) t._edgeRaf = requestAnimationFrame(step);
        })(t0);
    }
    function deskAddrStop(t) {
        t = t || document.querySelector('#dAddr .dh-st'); if (!t) return;
        clearTimeout(t._run); t._run = 0;
        cancelAnimationFrame(t._edgeRaf);
        if (t._anim) { t._anim.onfinish = null; t._anim.cancel(); t._anim = null; }
    }
    function deskAddrRun() {
        var t = document.querySelector('#dAddr .dh-st'), run = t && t.querySelector('.dh-st__run');
        if (!t || !run) return;
        deskAddrStop(t);
        if (!deskOn()) { deskAddrEdge(t, 0, 0, true); return; }
        var over = Math.ceil(run.offsetWidth - t.clientWidth);
        if (over <= 1) { deskAddrEdge(t, 0, 0, true); return; }
        deskAddrEdge(t, 0, 26, true);
        if (fxOff()) return;
        var dur = Math.max(1800, over / 30 * 1000);
        var go = function (fwd, then) {
            deskAddrEdge(t, 20, 26);
            var a = t._anim = run.animate(
                [{ transform: 'translateX(' + (fwd ? 0 : -over) + 'px)' }, { transform: 'translateX(' + (fwd ? -over : 0) + 'px)' }],
                { duration: dur, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'forwards' }
            );
            a.onfinish = function () {
                if (t._anim !== a) return;
                deskAddrEdge(t, fwd ? 20 : 0, fwd ? 0 : 26);
                t._run = setTimeout(then, fwd ? 2000 : 3600);
            };
        };
        var loop = function () { if (document.body.contains(t) && deskOn()) go(true, function () { go(false, loop); }); };
        t._run = setTimeout(loop, 2400);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (deskOn()) deskAddrRun(); });
    function deskHead() {
        var a = addr(S.addr), c = city(), tb = document.getElementById('tabbar');
        var key = [a ? a.street : '', a ? a.flat : '', c.name, S.auth ? 1 : 0].join('|');
        if (tb._dk === key) return;
        tb._dk = key;
        deskAddrStop();
        document.getElementById('dAddr').innerHTML =
            '<button type="button" class="dh-city" data-act="open-city" aria-label="Город: ' + esc(c.name) + '. Сменить">' +
                PIN + '<span>' + esc(c.name) + '</span>' +
            '</button>' +
            '<span class="dh-sep" aria-hidden="true">·</span>' +
            '<button type="button" class="dh-place" data-act="open-addr" aria-label="Адрес доставки">' +
                (a ? '<span class="dh-st"><span class="dh-st__run">' + esc(a.street) + '</span></span>' : '<span class="dh-tag">Укажите адрес</span>') +
            '</button>';
        var s = document.getElementById('dSearch');
        if (!s.firstChild) { s.innerHTML = SRCH; s.setAttribute('aria-label', 'Поиск блюд и ресторанов'); }
        var lg = document.getElementById('dLogin'); lg.hidden = true;
        requestAnimationFrame(deskAddrRun);
        if (askEl) placeAskAddr();
    }
    /* 23.11: красивое тёмное окошко с уточнением адреса при первом запуске главной на десктопе.
       Показывает последний адрес (из cookie или по умолчанию) прямо под верхним контролом города и адреса.
       «Да, верно» — подтверждает и сохраняет в cookie; «Изменить» — открывает окно адреса */
    var askEl = null, askShown = false, askTimer = 0, askOutDoc = null;
    function placeAskAddr() {
        if (!askEl || !askEl.isConnected) return;
        if (!deskOn()) { hideAskAddr(true); return; }
        var anchor = document.getElementById('dAddr');
        if (!anchor) return;
        var r = anchor.getBoundingClientRect(), a = app.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var pw = askEl.offsetWidth || 372;
        var anchorCenter = r.left - a.left + r.width / 2;
        var left = Math.max(16, Math.min(a.width - pw - 16, anchorCenter - pw / 2));
        var top = r.bottom - a.top + 12;
        var tipX = Math.max(28, Math.min(pw - 28, anchorCenter - left));
        askEl.style.left = Math.round(left) + 'px';
        askEl.style.top = Math.round(top) + 'px';
        askEl.style.setProperty('--tip-x', Math.round(tipX) + 'px');
    }
    function hideAskAddr(instant) {
        clearTimeout(askTimer); askTimer = 0;
        if (askOutDoc) { document.removeEventListener('pointerdown', askOutDoc, true); askOutDoc = null; }
        if (!askEl) return;
        var el = askEl; askEl = null;
        el.classList.remove('is-on');
        if (instant || fxOff()) { el.remove(); return; }
        el.classList.add('is-out');
        setTimeout(function () { if (el.isConnected) el.remove(); }, 260);
    }
    function askAddr() {
        if (askShown || !deskOn()) return;
        askShown = true;
        clearTimeout(askTimer);
        askTimer = setTimeout(function () {
            askTimer = 0;
            if (!deskOn() || S.tab !== 'home' || S.stack.length || A.sheetKind() || askEl) return;
            var a = addr(S.addr), c = city();
            var el = document.createElement('aside');
            el.className = 'daddr-ask';
            el.id = 'dAddrAsk';
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', 'Уточнение адреса доставки');
            var line = a
                ? esc(c.name) + ', ' + esc(a.street) + (a.flat ? ', кв.\u00a0' + esc(a.flat) : '')
                : esc(c.name) + ' — адрес не\u00a0указан';
            el.innerHTML =
                '<i class="daddr-ask__tip" aria-hidden="true"></i>' +
                '<button type="button" class="daddr-ask__x" data-ask="close" aria-label="Закрыть">' +
                    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
                '</button>' +
                '<div class="daddr-ask__head">' +
                    '<span class="daddr-ask__ic" aria-hidden="true">' + PIN + '</span>' +
                    '<div class="daddr-ask__txt">' +
                        '<span class="daddr-ask__eyebrow">' + (a ? 'Адрес указан правильно?' : 'Уточните адрес доставки') + '</span>' +
                        '<b class="daddr-ask__val">' + line + '</b>' +
                    '</div>' +
                '</div>' +
                '<div class="daddr-ask__acts">' +
                    (a
                        ? '<button type="button" class="daddr-ask__btn daddr-ask__ok" data-ask="ok">Да, верно</button>' +
                          '<button type="button" class="daddr-ask__btn daddr-ask__edit" data-ask="edit">Изменить</button>'
                        : '<button type="button" class="daddr-ask__btn daddr-ask__ok" data-ask="edit">Указать адрес</button>' +
                          '<button type="button" class="daddr-ask__btn daddr-ask__edit" data-ask="city">Сменить город</button>') +
                '</div>';
            el.addEventListener('click', function (e) {
                var b = e.target.closest('[data-ask]'); if (!b) return;
                e.stopPropagation();
                var act = b.dataset.ask;
                if (act === 'ok') {
                    if (A.confirmAddr) A.confirmAddr();
                    hideAskAddr();
                } else if (act === 'edit') {
                    hideAskAddr();
                    if (A.openSheet) A.openSheet('addr');
                } else if (act === 'city') {
                    hideAskAddr();
                    if (A.openSheet) A.openSheet('city');
                } else {
                    hideAskAddr();
                }
            });
            askEl = el;
            app.appendChild(el);
            placeAskAddr();
            requestAnimationFrame(function () {
                if (askEl === el) { placeAskAddr(); el.classList.add('is-on'); }
            });
            askOutDoc = function (e) {
                if (!askEl || askEl.contains(e.target)) return;
                hideAskAddr();
            };
            document.addEventListener('pointerdown', askOutDoc, true);
        }, fxOff() ? 0 : 380);
    }
    /* 28.11: модальное окно «Мобильное приложение» по клику в верхней полосе десктопа.
       Чистый белый фон карточки; слева — объёмный смартфон с настоящим интерфейсом мобильной версии clever.by
       (Главная с акциями и «Снова хочется», витрина Terra с живыми значками акций, Профиль с карточкой clever-баллов ×2);
       справа — фирменная иконка приложения, 3 шага с аккуратной рамкой активного, реальный QR-код (https://clever.by/qr)
       и кнопки App Store, Google Play и AppGallery */
    var MAPP_QR = [
        '1fda57f', '104fd41', '1750b5d', '1747f5d', '174b85d',
        '1059041', '1fd557f', '000b600', '1468325', '0e0476b',
        '07eb70d', '1092308', '1de6d61', '0d88a63', '194634d',
        '058cab8', '1d6fbf2', '0011311', '1fd9d51', '104f710',
        '1744ff1', '1748e96', '175a13b', '10409b0', '1fdb989'
    ];
    var MAPP_APPLE = '<svg viewBox="0 0 15 18" aria-hidden="true"><path d="M9.76 2.7C9.08 3.43 8.36 3.91 7.33 3.94a.1.1 0 0 1-.09-.09c-.01-1.06.3-1.93.93-2.61C8.85.51 9.57.03 10.59 0a.1.1 0 0 1 .1.09c.01 1.06-.3 1.93-.93 2.61zM5.96 17.39c-.51.19-1.33.45-1.89.24-.54-.2-.98-.51-1.31-.92C1.14 14.73.23 12.52.02 10.07c-.07-.82.03-1.7.31-2.62.36-1.2 1.07-2.03 2.22-2.68 1.54-.86 2.68-.4 4.33.15.25.08.54.09.87.02.13-.03.4-.13.81-.3 2.02-.83 3.77-.43 5.27 1.21.03.04.04.08 0 .12-.26.35-.73.7-1.03 1.12-1.2 1.72-.91 3.64.42 5.13.24.27.68.45 1.03.67.09.06.12.16.08.23-.53 1.5-1.29 2.77-2.29 3.81-.66.68-1.43.9-2.32.65-1.18-.34-1.76-.62-2.66-.49-.28.04-.64.14-1.1.3z"/></svg>';
    var MAPP_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14.33 8.66L11.78 10.1 9.49 7.83 11.8 5.54l2.53 1.43a.96.96 0 0 1 0 1.69zM.87.6A.97.97 0 0 0 .8.97v13.68c0 .14.03.27.08.39L8.14 7.83.87.6zm7.95 6.55l2.12-2.1L2.25.13a.96.96 0 0 0-.62-.12l7.19 7.14zm0 1.35L1.66 15.62c.19.02.4-.01.59-.12l8.67-4.91-2.1-2.09z"/></svg>';
    var MAPP_HUAWEI = '<svg viewBox="0 0 18 16" aria-hidden="true"><path d="M7 .34C5.71.34 4.71 1.49 4.71 3.59c0 1.38 2.04 4.91 3.85 8 0-8-.19-8.87-1.56-11.25zm3.82 0C9.43 2.68 9.26 3.59 9.26 11.59c1.81-3.09 3.85-6.62 3.85-8 0-2.1-1-3.25-2.29-3.25zM2.55 2.94C.65 4.29 1.27 7.49 2.23 8.53c.63.68 3.09 1.9 5.41 3.51L2.55 2.94zm12.73 0l-5.09 9.1c2.32-1.61 4.77-2.83 5.4-3.51.96-1.04 1.58-4.24-.31-5.59zM0 8.14c.03 3.6 2.18 4.55 3.64 4.55h3.64L0 8.14zm17.82 0l-7.27 4.55h3.63c1.46 0 3.61-.95 3.64-4.55zM1.98 13.34c.21 1.07.67 1.95 1.99 1.95 1.32 0 2.6-.78 3.31-1.95h-5.3zm8.57 0c.7 1.17 1.98 1.95 3.3 1.95 1.33 0 1.79-.88 1.99-1.95h-5.29z"/></svg>';
    function mappQrSvg() {
        var finders = [[0, 0], [18, 0], [0, 18]];
        var isFinder = function (r, c) {
            return (r < 7 && c < 7) || (r < 7 && c >= 18) || (r >= 18 && c < 7);
        };
        var out = '<svg class="dmapp__qr-svg" viewBox="0 0 25 25" role="img" aria-label="QR-код для скачивания приложения clever.by">';
        finders.forEach(function (f) {
            out += '<rect x="' + (f[0] + .5) + '" y="' + (f[1] + .5) + '" width="6" height="6" rx="1.6" fill="none" stroke="currentColor" stroke-width="1"/>' +
                '<rect x="' + (f[0] + 2) + '" y="' + (f[1] + 2) + '" width="3" height="3" rx=".8" fill="currentColor"/>';
        });
        for (var r = 0; r < 25; r++) {
            var bits = parseInt(MAPP_QR[r], 16);
            for (var c = 0; c < 25; c++) {
                if (isFinder(r, c)) continue;
                if ((bits >> (24 - c)) & 1) {
                    out += '<rect x="' + (c + .04).toFixed(2) + '" y="' + (r + .04).toFixed(2) + '" width=".92" height=".92" rx=".28" fill="currentColor"/>';
                }
            }
        }
        return out + '</svg>';
    }
    var mappEl = null, mappTimer = 0, mappScene = 0, mappPaused = false, mappReturnFocus = null;
    function mappStopCycle() { clearTimeout(mappTimer); mappTimer = 0; }
    function mappSetScene(idx, fromUser) {
        if (!mappEl || !mappEl.isConnected) return;
        mappScene = ((idx % 3) + 3) % 3;
        mappEl.dataset.scene = String(mappScene);
        $$('.dmapp__sc', mappEl).forEach(function (el, i) {
            el.classList.toggle('is-active', i === mappScene);
            el.setAttribute('aria-hidden', i === mappScene ? 'false' : 'true');
        });
        $$('.dmapp__feat', mappEl).forEach(function (btn, i) {
            var on = i === mappScene;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-pressed', String(on));
        });
        $$('.dmapp__dot', mappEl).forEach(function (dot, i) {
            var on = i === mappScene;
            dot.classList.toggle('is-active', on);
            dot.setAttribute('aria-pressed', String(on));
        });
        mappStopCycle();
        if (!fxOff() && !mappPaused) {
            var dur = mappScene === 1 ? (fromUser ? 7200 : 5800) : (fromUser ? 6200 : 4800);
            mappTimer = setTimeout(function () { mappSetScene(mappScene + 1, false); }, dur);
        }
    }
    function closeAppModal(instant) {
        mappStopCycle();
        if (!mappEl) return;
        var el = mappEl; mappEl = null;
        var ret = mappReturnFocus; mappReturnFocus = null;
        el.classList.remove('is-on');
        if (instant || fxOff()) {
            el.remove();
        } else {
            el.classList.add('is-out');
            setTimeout(function () { if (el.isConnected) el.remove(); }, 300);
        }
        if (ret && ret.isConnected && ret.focus) {
            try { ret.focus({ preventScroll: true }); } catch (e) {}
        }
    }
    function openAppModal(triggerEl) {
        if (!deskOn()) return;
        if (askEl) hideAskAddr();
        if (mappEl && mappEl.isConnected) { closeAppModal(); return; }
        mappReturnFocus = triggerEl || document.activeElement;
        mappScene = 0; mappPaused = false;
        var el = document.createElement('div');
        el.className = 'dmapp';
        el.id = 'dMobileApp';
        el.dataset.scene = '0';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'dmappTitle');
        var byn = A.BYN || '\u20c5';
        var miniTabbar = function (activeIdx, cartBadge) {
            var tabs = [
                [ic('i-pizza'), 'Главная'],
                [ic('i-user'), 'Профиль'],
                [ic('i-search'), 'Поиск'],
                [ic('i-heart'), 'Избранное'],
                [ic('i-bag'), cartBadge ? ('29,40\u00a0' + byn) : 'Мой заказ']
            ];
            return '<div class="dmapp__m-tb" aria-hidden="true">' + tabs.map(function (t, i) {
                return '<span class="' + (i === activeIdx ? 'is-on' : '') + (i === 4 && cartBadge ? ' has-b' : '') + '">' +
                    '<i class="dmapp__m-tic">' + t[0] + (i === 4 && cartBadge ? '<em class="num">1</em>' : '') + '</i>' +
                    '<b' + (i === 4 && cartBadge ? ' class="num"' : '') + '>' + t[1] + '</b>' +
                '</span>';
            }).join('') + '</div>';
        };
        el.innerHTML =
            '<div class="dmapp__scrim" data-mapp="close" aria-hidden="true"></div>' +
            '<div class="dmapp__card">' +
                '<button type="button" class="dmapp__x" data-mapp="close" aria-label="Закрыть">' +
                    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
                '</button>' +
                '<div class="dmapp__stage">' +
                    '<div class="dmapp__phone-rig">' +
                        '<div class="dmapp__phone">' +
                            '<i class="dmapp__btn-side dmapp__btn-side--1" aria-hidden="true"></i>' +
                            '<i class="dmapp__btn-side dmapp__btn-side--2" aria-hidden="true"></i>' +
                            '<i class="dmapp__btn-side dmapp__btn-side--3" aria-hidden="true"></i>' +
                            '<div class="dmapp__screen">' +
                                '<div class="dmapp__glare" aria-hidden="true"></div>' +
                                '<div class="dmapp__sbar" aria-hidden="true">' +
                                    '<span class="dmapp__time num">9:41</span>' +
                                    '<div class="dmapp__island"><span class="dmapp__island-lens"></span></div>' +
                                    '<span class="dmapp__sigs">' +
                                        '<svg viewBox="0 0 18 12"><rect x="1" y="7.5" width="2.4" height="3.5" rx=".7"/><rect x="5" y="5.5" width="2.4" height="5.5" rx=".7"/><rect x="9" y="3.2" width="2.4" height="7.8" rx=".7"/><rect x="13" y="1" width="2.4" height="10" rx=".7"/></svg>' +
                                        '<span class="dmapp__bat"><i></i></span>' +
                                    '</span>' +
                                '</div>' +
                                '<div class="dmapp__scenes">' +
                                    /* Экран 1: реальная Главная мобильной версии (светлая акция «Блюдо в подарок» и воздух между блоками) */
                                    '<div class="dmapp__sc dmapp__sc--home is-active" aria-hidden="false">' +
                                        '<div class="dmapp__mh-top">' +
                                            '<div class="dmapp__mh-addr">' +
                                                '<small>' + ic('i-courier') + '<span>Доставка · Минск</span>' + ic('i-down') + '</small>' +
                                                '<b><span>ул. Свердлова, 22</span>' + ic('i-down') + '</b>' +
                                            '</div>' +
                                            '<span class="dmapp__mh-bonus num"><img src="favicon.svg" alt="">1\u00a0240</span>' +
                                        '</div>' +
                                        '<div class="dmapp__mh-h">Что закажем?</div>' +
                                        '<div class="dmapp__mh-search">' + ic('i-search') + '<span>Блюда и рестораны</span></div>' +
                                        '<div class="dmapp__mh-cats">' +
                                            '<span><img src="img/u/c-pizza.webp" alt=""><b>Пицца</b></span>' +
                                            '<span><img src="img/u/c-sushi.webp" alt=""><b>Суши</b></span>' +
                                            '<span><img src="img/u/c-snacks.webp" alt=""><b>Закуски</b></span>' +
                                            '<span><img src="img/u/c-home.webp" alt=""><b>Домашняя</b></span>' +
                                        '</div>' +
                                        '<div class="dmapp__mh-promos">' +
                                            '<div class="dmapp__mh-promo is-light">' +
                                                '<div class="dmapp__mh-pban is-warm">' +
                                                    '<img class="dmapp__mh-pimg" src="img/u/pr-2-s.webp" alt="">' +
                                                    '<div class="dmapp__mh-ptx">' +
                                                        '<span class="dmapp__mh-ptag is-l">ПОДАРОК</span>' +
                                                        '<b>Блюдо\nв подарок</b>' +
                                                        '<small>К первому заказу от 40\u00a0' + byn + '</small>' +
                                                    '</div>' +
                                                '</div>' +
                                                '<div class="dmapp__mh-pfoot"><b>Пицца Темпо</b><span class="num"><i>★</i>4,8 · 288</span></div>' +
                                            '</div>' +
                                            '<div class="dmapp__mh-promo is-peek is-red" aria-hidden="true">' +
                                                '<div class="dmapp__mh-pban is-crimson">' +
                                                    '<img class="dmapp__mh-pimg" src="img/u/pr-3-s.webp" alt="">' +
                                                    '<div class="dmapp__mh-ptx">' +
                                                        '<span class="dmapp__mh-ptag">ДОСТАВКА</span>' +
                                                        '<b>Доставка\n0\u00a0' + byn + '</b>' +
                                                    '</div>' +
                                                '</div>' +
                                                '<div class="dmapp__mh-pfoot"><b>Terra</b></div>' +
                                            '</div>' +
                                        '</div>' +
                                        '<div class="dmapp__mh-pdots" aria-hidden="true"><i class="is-on"></i><i></i><i></i><i></i><i></i></div>' +
                                        '<div class="dmapp__mh-sech"><b>Снова хочется</b><span>Все заказы</span></div>' +
                                        '<div class="dmapp__mh-again">' +
                                            '<div class="dmapp__mh-acard is-warm">' +
                                                '<span class="dmapp__mh-atimes num">' + ic('i-repeat') + '3 раза</span>' +
                                                '<img src="img/p-country-s.webp?v=2811a" alt="" class="is-round">' +
                                            '</div>' +
                                            '<div class="dmapp__mh-acard">' +
                                                '<span class="dmapp__mh-atimes num">' + ic('i-repeat') + '2 раза</span>' +
                                                '<img src="img/u/dish-steak-s.webp" alt="">' +
                                            '</div>' +
                                        '</div>' +
                                        miniTabbar(0, false) +
                                    '</div>' +
                                    /* Экран 2: реальная витрина Terra — листающаяся галерея и перелёт блюда в корзину */
                                    '<div class="dmapp__sc dmapp__sc--rest" aria-hidden="true">' +
                                        '<div class="dmapp__mr-hero">' +
                                            '<img src="img/r-terra.jpg" alt="">' +
                                            '<span class="dmapp__mr-btn is-l" aria-hidden="true">' + ic('i-back') + '</span>' +
                                            '<span class="dmapp__mr-acts" aria-hidden="true">' + ic('i-heart') + ic('i-share-ios') + '</span>' +
                                            '<span class="dmapp__mr-rate num"><i>★ 4,7</i><em>219</em></span>' +
                                        '</div>' +
                                        '<div class="dmapp__mr-body">' +
                                            '<div class="dmapp__mr-title"><b>Terra</b>' + ic('i-info') + '</div>' +
                                            '<div class="dmapp__mr-meta">' + ic('i-courier') + '<span class="num">50–60 мин · бесплатно от 100\u00a0' + byn + '</span></div>' +
                                            '<div class="dmapp__mr-deals">' +
                                                '<div class="dmapp__mr-tk is-pick">' +
                                                    '<span class="dmapp__mr-tk-l"><b>−15% навынос</b><small>при самовывозе</small></span>' +
                                                    '<span class="dmapp__mr-tk-r"><b class="num">CLEVER15</b></span>' +
                                                '</div>' +
                                                '<div class="dmapp__mr-tk is-gift">' +
                                                    '<span class="dmapp__mr-tk-l"><b>Торт «Радуга» в подарок</b><small>при заказе от 40\u00a0' + byn + '</small></span>' +
                                                '</div>' +
                                            '</div>' +
                                            '<div class="dmapp__mr-tabs">' +
                                                '<span class="is-on">Популярное</span><span>Горячее</span><span>Салаты и боулы</span>' +
                                            '</div>' +
                                            '<div class="dmapp__mr-h">Популярное</div>' +
                                            '<div class="dmapp__mr-gal">' +
                                                '<div class="dmapp__mr-track">' +
                                                    '<div class="dmapp__mr-card is-target">' +
                                                        '<div class="dmapp__mr-pic"><img src="img/u/dish-steak-s.webp" alt=""></div>' +
                                                        '<div class="dmapp__mr-info">' +
                                                            '<b>Стейк рибай</b>' +
                                                            '<small class="num"><i>★</i>4,9 · 350 г</small>' +
                                                            '<div class="dmapp__mr-foot">' +
                                                                '<span class="num">24,90\u00a0' + byn + '</span>' +
                                                                '<span class="dmapp__mr-add">' +
                                                                    '<i class="dmapp__mr-plus is-anim">' + ic('i-plus') + '</i>' +
                                                                    '<em class="dmapp__mr-qty num">1</em>' +
                                                                '</span>' +
                                                            '</div>' +
                                                        '</div>' +
                                                    '</div>' +
                                                    '<div class="dmapp__mr-card">' +
                                                        '<div class="dmapp__mr-pic"><img src="img/u/dish-salmon_grill-s.webp" alt=""></div>' +
                                                        '<div class="dmapp__mr-info">' +
                                                            '<b>Лосось на гриле</b>' +
                                                            '<small class="num"><i>★</i>4,9 · 310 г</small>' +
                                                            '<div class="dmapp__mr-foot"><span class="num">29,90\u00a0' + byn + '</span><i class="dmapp__mr-plus">' + ic('i-plus') + '</i></div>' +
                                                        '</div>' +
                                                    '</div>' +
                                                    '<div class="dmapp__mr-card">' +
                                                        '<div class="dmapp__mr-pic"><img src="img/u/dish-caesar-s.webp" alt=""></div>' +
                                                        '<div class="dmapp__mr-info">' +
                                                            '<b>Цезарь с курицей</b>' +
                                                            '<small class="num"><i>★</i>4,8 · 260 г</small>' +
                                                            '<div class="dmapp__mr-foot"><span class="num">13,90\u00a0' + byn + '</span><i class="dmapp__mr-plus">' + ic('i-plus') + '</i></div>' +
                                                        '</div>' +
                                                    '</div>' +
                                                '</div>' +
                                            '</div>' +
                                        '</div>' +
                                        '<div class="dmapp__mr-fly" aria-hidden="true"><img src="img/u/dish-steak-s.webp" alt=""></div>' +
                                        '<div class="dmapp__mr-cart" aria-hidden="true">' +
                                            '<span class="dmapp__mr-cart-l"><em class="num">1</em><b>Мой заказ</b></span>' +
                                            '<span class="dmapp__mr-cart-r num">24,90\u00a0' + byn + '</span>' +
                                        '</div>' +
                                    '</div>' +
                                    /* Экран 3: реальный Профиль и карточка clever-баллы ×2 */
                                    '<div class="dmapp__sc dmapp__sc--prof" aria-hidden="true">' +
                                        '<div class="dmapp__mp-h">Профиль</div>' +
                                        '<div class="dmapp__mp-card">' +
                                            '<div class="dmapp__mp-tx">' +
                                                '<div class="dmapp__mp-top">' +
                                                    '<span class="dmapp__mp-lbl">clever-баллы</span>' +
                                                    '<span class="dmapp__mp-x2">×2 в приложении</span>' +
                                                '</div>' +
                                                '<b class="dmapp__mp-val num">1\u00a0240</b>' +
                                                '<p class="dmapp__mp-note">1 балл = 1 копейка. Списывайте до 30% заказа.</p>' +
                                            '</div>' +
                                            Splash.bigPepper('dmapp__mp-pep') +
                                        '</div>' +
                                        '<div class="dmapp__mp-list">' +
                                            '<div class="dmapp__mp-row">' + ic('i-bag') + '<span>Мои заказы</span><em class="num">13</em>' + ic('i-right') + '</div>' +
                                            '<div class="dmapp__mp-row">' + ic('i-pin') + '<span>Адреса</span><em class="num">3</em>' + ic('i-right') + '</div>' +
                                            '<div class="dmapp__mp-row">' + ic('i-card') + '<span>Оплата</span><em class="num">Visa ·· 4417</em>' + ic('i-right') + '</div>' +
                                            '<div class="dmapp__mp-row">' + ic('i-tag') + '<span>Промокоды</span><em class="num">2</em>' + ic('i-right') + '</div>' +
                                            '<div class="dmapp__mp-row">' + ic('i-heart') + '<span>Избранное</span><em class="num">5</em>' + ic('i-right') + '</div>' +
                                        '</div>' +
                                        miniTabbar(1, true) +
                                    '</div>' +
                                '</div>' +
                                '<div class="dmapp__homebar" aria-hidden="true"></div>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="dmapp__dots" role="group" aria-label="Экран приложения">' +
                        '<button type="button" class="dmapp__dot is-active" data-scene="0" aria-pressed="true" aria-label="Уникальные акции и промокоды"></button>' +
                        '<button type="button" class="dmapp__dot" data-scene="1" aria-pressed="false" aria-label="Быстрый заказ в пару тапов"></button>' +
                        '<button type="button" class="dmapp__dot" data-scene="2" aria-pressed="false" aria-label="×2 clever-баллов за каждый заказ"></button>' +
                    '</div>' +
                '</div>' +
                '<div class="dmapp__body">' +
                    '<div class="dmapp__brand">' +
                        '<span class="dmapp__appic" aria-hidden="true"><img class="dmapp__appic-img" src="favicon.svg" alt=""></span>' +
                        '<span class="dmapp__brand-name">clever.by</span>' +
                        '<span class="dmapp__brand-sep" aria-hidden="true">·</span>' +
                        '<span class="dmapp__brand-rate num"><i>★</i>4,8</span>' +
                        '<span class="dmapp__brand-rev">3,3 тыс. отзывов</span>' +
                    '</div>' +
                    '<h2 class="dmapp__title" id="dmappTitle">В приложении ещё быстрее и выгоднее</h2>' +
                    '<p class="dmapp__sub">Уникальные акции и промокоды, быстрый повтор любимых блюд и ×2 бонусных баллов за каждый заказ.</p>' +
                    '<div class="dmapp__feats">' +
                        '<button type="button" class="dmapp__feat is-active" data-scene="0" aria-pressed="true">' +
                            '<span class="dmapp__feat-ic" aria-hidden="true">%</span>' +
                            '<span class="dmapp__feat-tx"><b>Уникальные акции и промокоды</b><small>Скидки, подарки и предложения только в приложении</small></span>' +
                        '</button>' +
                        '<button type="button" class="dmapp__feat" data-scene="1" aria-pressed="false">' +
                            '<span class="dmapp__feat-ic dmapp__feat-ic--bolt" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z"/></svg></span>' +
                            '<span class="dmapp__feat-tx"><b>Быстрый заказ в пару тапов</b><small>Удобное меню, живые акции заведений и быстрая оплата</small></span>' +
                        '</button>' +
                        '<button type="button" class="dmapp__feat" data-scene="2" aria-pressed="false">' +
                            '<span class="dmapp__feat-ic" aria-hidden="true">×2</span>' +
                            '<span class="dmapp__feat-tx"><b>×2 clever-баллов за каждый заказ</b><small>Копите баллы вдвое быстрее и списывайте до 30% заказа</small></span>' +
                        '</button>' +
                    '</div>' +
                    '<div class="dmapp__dock">' +
                        '<div class="dmapp__qr-wrap">' +
                            '<i class="dmapp__qr-c dmapp__qr-c--tl" aria-hidden="true"></i>' +
                            '<i class="dmapp__qr-c dmapp__qr-c--tr" aria-hidden="true"></i>' +
                            '<i class="dmapp__qr-c dmapp__qr-c--bl" aria-hidden="true"></i>' +
                            '<i class="dmapp__qr-c dmapp__qr-c--br" aria-hidden="true"></i>' +
                            mappQrSvg() +
                        '</div>' +
                        '<div class="dmapp__dl">' +
                            '<b class="dmapp__dl-h">Наведите камеру телефона</b>' +
                            '<p class="dmapp__dl-p">Ссылка откроет нужный магазин приложений</p>' +
                            '<div class="dmapp__stores">' +
                                '<a class="dmapp__store" href="https://apps.apple.com/by/app/clever-by/id1291546650" target="_blank" rel="noopener">' + MAPP_APPLE + '<span>App Store</span></a>' +
                                '<a class="dmapp__store" href="https://play.google.com/store/apps/details?id=by.xlab.carte" target="_blank" rel="noopener">' + MAPP_PLAY + '<span>Google Play</span></a>' +
                                '<a class="dmapp__store" href="https://appgallery.huawei.com/app/C103435323" target="_blank" rel="noopener">' + MAPP_HUAWEI + '<span>AppGallery</span></a>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>';
        el.addEventListener('click', function (e) {
            if (e.target.closest('[data-mapp="close"]')) {
                e.stopPropagation();
                closeAppModal();
                return;
            }
            var scBtn = e.target.closest('[data-scene]');
            if (scBtn) {
                e.stopPropagation();
                mappSetScene(Number(scBtn.dataset.scene) || 0, true);
            }
        });
        // мягкий 3D-наклон телефона и блик стекла за курсором на левой сцене
        var stage = el.querySelector('.dmapp__stage');
        var rig = el.querySelector('.dmapp__phone-rig');
        if (stage && rig && !fxOff()) {
            stage.addEventListener('pointermove', function (e) {
                var r = stage.getBoundingClientRect();
                if (!r.width || !r.height) return;
                var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
                var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
                rig.style.setProperty('--rx', (-ny * 5).toFixed(2) + 'deg');
                rig.style.setProperty('--ry', (nx * 7).toFixed(2) + 'deg');
                rig.style.setProperty('--gx', ((nx + 1) * 50).toFixed(1) + '%');
                rig.style.setProperty('--gy', ((ny + 1) * 50).toFixed(1) + '%');
            });
            stage.addEventListener('pointerleave', function () {
                rig.style.setProperty('--rx', '0deg');
                rig.style.setProperty('--ry', '0deg');
                rig.style.setProperty('--gx', '35%');
                rig.style.setProperty('--gy', '18%');
            });
        }
        var card = el.querySelector('.dmapp__card');
        if (card) {
            card.addEventListener('pointerenter', function () {
                mappPaused = true;
                mappStopCycle();
                el.classList.add('is-paused');
            });
            card.addEventListener('pointerleave', function () {
                mappPaused = false;
                el.classList.remove('is-paused');
                if (mappEl === el && !fxOff()) {
                    mappStopCycle();
                    mappTimer = setTimeout(function () { mappSetScene(mappScene + 1, false); }, 3600);
                }
            });
        }
        mappEl = el;
        app.appendChild(el);
        requestAnimationFrame(function () {
            if (mappEl !== el) return;
            el.classList.add('is-on');
            mappSetScene(0, false);
            var xBtn = el.querySelector('.dmapp__x');
            if (xBtn && xBtn.focus) { try { xBtn.focus({ preventScroll: true }); } catch (e) {} }
        });
    }
    // полоса со ссылками, переключатель, значок поддержки — один раз, при первом включении десктопа
    (function () {
        var tb = document.getElementById('tabbar'); if (!tb || tb.querySelector('.dstrip')) return;
        var st = document.createElement('nav'); st.className = 'dstrip'; st.setAttribute('aria-label', 'О сервисе');
        st.innerHTML = [['desk-home', '', 'Доставка еды'], ['cat-go', '', 'Рестораны и кафе'], ['cat-go', 'flowers', 'Подарки'], ['desk-app', '', 'Мобильное приложение'], ['open-chat', '', 'Сообщить о проблеме']]
            .map(function (l) { return '<button type="button" data-act="' + l[0] + '"' + (l[1] ? ' data-id="' + l[1] + '"' : '') + '>' + l[2] + '</button>'; }).join('<i aria-hidden="true">·</i>');
        tb.insertBefore(st, tb.firstChild);
        var seg = document.createElement('div'); seg.className = 'cseg dseg'; seg.dataset.key = 'desk-mode';
        seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Как получить');
        var pk = false; try { pk = localStorage.getItem('clever2-mode') === 'pick'; } catch (e) {}
        seg.style.setProperty('--n', 2);
        seg.innerHTML = '<span class="cseg__th" aria-hidden="true"></span>' +
            '<button type="button" role="radio" data-m="dl">Доставка</button>' +
            '<button type="button" role="radio" data-m="pk"><span>Навынос</span><em class="dseg__sale"><i>\u221215%</i></em></button>';
        var setM = function (on) {
            seg.classList.toggle('is-pk', on);
            seg.style.setProperty('--i', on ? 1 : 0);
            [].forEach.call(seg.querySelectorAll(':scope > button'), function (b) {
                var sel = (b.dataset.m === 'pk') === on;
                b.setAttribute('aria-pressed', String(sel));
                b.setAttribute('aria-checked', String(sel));
            });
        };
        setM(pk);
        /* 24.11: маленькие искры из-под капсулы «−15%» при клике/переключении на «Навынос» */
        function deskPickSparks(btn, delay) {
            if (fxOff() || !btn) return;
            var pill = btn.querySelector('.dseg__sale'); if (!pill) return;
            var run = function () {
                if (pill.animate) pill.animate(
                    [{ transform: 'scale(1)' }, { transform: 'scale(.92)', offset: .2 }, { transform: 'scale(1.1)', offset: .55 }, { transform: 'scale(1)' }],
                    { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' }
                );
                var fx = document.createElement('div');
                fx.className = 'dseg__fx';
                fx.setAttribute('aria-hidden', 'true');
                fx.style.left = (btn.offsetLeft + pill.offsetLeft + pill.offsetWidth / 2) + 'px';
                fx.style.top = (btn.offsetTop + pill.offsetTop + pill.offsetHeight / 2) + 'px';
                var glow = document.createElement('i');
                glow.className = 'dseg__glow';
                fx.appendChild(glow);
                if (glow.animate) glow.animate([
                    { transform: 'scale(.72)', opacity: .45 },
                    { transform: 'scale(1.65)', opacity: 0 }
                ], { duration: 440, easing: 'cubic-bezier(.16, .84, .32, 1)', fill: 'both' });
                var cols = ['#ff3b2f', '#ff7a1a', '#ffb800', '#e3141c', '#ff5533', '#ffc82e'];
                var rx = pill.offsetWidth * .44, ry = pill.offsetHeight * .38, N = 14;
                for (var i = 0; i < N; i++) {
                    var dot = i % 3 === 1, sp = document.createElement('i');
                    sp.className = dot ? 'dseg__sp dseg__sp--dot' : 'dseg__sp';
                    sp.style.color = cols[i % cols.length];
                    var deg = i * (360 / N) + (Math.random() - .5) * 18;
                    var rad = deg * Math.PI / 180;
                    var sx = Math.cos(rad) * rx, sy = Math.sin(rad) * ry;
                    var dist = (dot ? 20 : 24) + Math.random() * 14;
                    var ex = Math.cos(rad) * (rx + dist), ey = Math.sin(rad) * (ry + dist * .86) + 4 + Math.random() * 4;
                    var rot = Math.atan2(ey - sy, ex - sx) * 180 / Math.PI + 90;
                    fx.appendChild(sp);
                    if (sp.animate) sp.animate([
                        { transform: 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) rotate(' + rot.toFixed(0) + 'deg) scale(.35)', opacity: 0 },
                        { transform: 'translate(' + (sx + (ex - sx) * .36).toFixed(1) + 'px,' + (sy + (ey - sy) * .36).toFixed(1) + 'px) rotate(' + rot.toFixed(0) + 'deg) scale(' + (dot ? '1.2' : '1,1.3') + ')', opacity: 1, offset: .22 },
                        { transform: 'translate(' + ex.toFixed(1) + 'px,' + ey.toFixed(1) + 'px) rotate(' + rot.toFixed(0) + 'deg) scale(.15)', opacity: 0 }
                    ], { duration: 540 + Math.round(Math.random() * 200), delay: (i % 4) * 16, easing: 'cubic-bezier(.16, .84, .32, 1)', fill: 'both' });
                }
                seg.appendChild(fx);
                setTimeout(function () { fx.remove(); }, 840);
            };
            if (delay) setTimeout(run, delay); else run();
        }
        seg.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) return;
            e.stopPropagation();
            var on = b.dataset.m === 'pk', prev = seg.classList.contains('is-pk') ? 1 : 0, next = on ? 1 : 0;
            if (prev === next) {
                if (on) deskPickSparks(b, 0);
                return;
            }
            setM(on);
            if (A.segPlay && A.segStart) A.segPlay(seg, A.segStart(prev), next);
            if (on) deskPickSparks(b, 140);
            try { localStorage.setItem('clever2-mode', on ? 'pick' : ''); } catch (er) {}
        });
        tb.insertBefore(seg, document.getElementById('dAddr'));
        var tel = document.createElement('button'); tel.type = 'button'; tel.className = 'dh dh-ic dh-tel'; tel.dataset.act = 'open-chat'; tel.setAttribute('aria-label', 'Поддержка'); tel.innerHTML = TEL;
        tb.insertBefore(tel, document.getElementById('dSearch').nextSibling);
        var pf = tb.querySelector('.tab[data-tab="profile"]');
        if (pf && !pf.querySelector('.dh-user__ic')) pf.insertAdjacentHTML('afterbegin', USR);
        // профиль на десктопе: без входа — сразу авторизация, со входом — модальное окно поверх текущей страницы
        tb.addEventListener('click', function (e) {
            var t = e.target.closest('.tab[data-tab="profile"]'); if (!t || !deskOn()) return;
            e.stopPropagation(); e.preventDefault();
            if (!S.auth) { document.getElementById('dLogin').click(); return; }
            if (S.stack.indexOf('profile') >= 0) { deskClose(); return; }
            deskClose(); pushScreen('profile');
        }, true);
    })();
    // категории на главной — текстом: «Все» и «Акции» впереди (их нет в разметке главной — добавляем после каждой отрисовки)
    function deskCats() {
        var row = document.querySelector('#homeScroll .cats'); if (!row || !deskOn()) return;
        var all = row.querySelector('.dcat-all'), pr = row.querySelector('.dcat-promo');
        if (!all) { all = document.createElement('button'); all.type = 'button'; all.className = 'cat dcat-all'; all.dataset.act = 'reset-filters'; all.innerHTML = '<span>Все</span>'; row.insertBefore(all, row.firstChild); }
        if (!pr) { pr = document.createElement('button'); pr.type = 'button'; pr.className = 'cat dcat-promo'; pr.dataset.act = 'filter'; pr.dataset.id = 'promo'; pr.innerHTML = '<span>🔥 Акции</span>'; row.insertBefore(pr, all.nextSibling); }
        all.setAttribute('aria-pressed', String(!S.cat && !S.filters.promo));
        // 21.11: «и так их и называй — акции»: заголовок над лентой акций, как у остальных блоков
        deskPromo();
        pr.setAttribute('aria-pressed', String(!!S.filters.promo));
    }
    function deskPromo() {
        var row = document.getElementById('promoRow'), sec = row && row.closest('.sec');
        if (!sec || sec.querySelector('.dpromo-h')) return;
        var hd = document.createElement('div'); hd.className = 'sec__head pad dpromo-h';
        hd.innerHTML = '<h2 class="h">Акции</h2><span class="dpromo-nav">' +
            '<button type="button" aria-label="Назад" aria-controls="promoRow">' + ic('i-right') + '</button>' +
            '<button type="button" aria-label="Вперёд" aria-controls="promoRow">' + ic('i-right') + '</button></span>';
        sec.insertBefore(hd, row);
        promoShadows(sec, row);
        var buttons = hd.querySelectorAll('button');
        function sync() {
            buttons[0].disabled = row.scrollLeft < 1;
            buttons[1].disabled = row.scrollLeft >= row.scrollWidth - row.clientWidth - 1;
            placePromoShadow(row);
        }
        [-1, 1].forEach(function (direction, i) {
            buttons[i].addEventListener('click', function () {
                if (row.children.length < 2) return;
                var pitch = row.children[1].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
                var next = (Math.round(row.scrollLeft / pitch) + direction) * pitch;
                row.scrollTo({ left: next, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
            });
        });
        row.addEventListener('scroll', sync, { passive: true });
        row.addEventListener('mouseover', function () { placePromoShadow(row); });
        row.addEventListener('mouseleave', function () {
            promoShadows(sec, row).forEach(function (s) { s.classList.remove('is-on'); });
        });
        sync();
    }
    function promoShadows(sec, row) {
        var list = sec.querySelectorAll(':scope > .dpromo-shadow'), n = row.children.length;
        if (list.length !== n) {
            for (var i = list.length; i < n; i++) {
                var sh = document.createElement('div');
                sh.className = 'dpromo-shadow';
                sh.setAttribute('aria-hidden', 'true');
                sec.insertBefore(sh, row);
            }
            for (var j = list.length - 1; j >= n; j--) list[j].remove();
            list = sec.querySelectorAll(':scope > .dpromo-shadow');
        }
        return list;
    }
    function placePromoShadow(row) {
        var sec = row.parentElement; if (!sec) return;
        var cards = row.children, shadows = promoShadows(sec, row);
        var hovered = row.querySelector('.promo:hover');
        var track = row.getBoundingClientRect(), host = sec.getBoundingClientRect();
        for (var i = 0; i < cards.length; i++) {
            var card = cards[i], sh = shadows[i];
            var box = card.getBoundingClientRect();
            var inView = box.left >= track.left - 1 && box.right <= track.right + 1;
            var banner = card.querySelector('.promo__banner');
            if (inView && banner) {
                sh.style.left = (box.left - host.left) + 'px';
                sh.style.top = (box.top - host.top) + 'px';
                sh.style.width = box.width + 'px';
                sh.style.height = banner.offsetHeight + 'px';
            }
            sh.classList.toggle('is-on', card === hovered && inView && !!banner);
        }
    }
    /* 27.11: ленты карточек блюд («Снова хочется», «Часто заказывают», «Популярное») — стрелки сверху в шапке, как у «Акций»,
       ровный шаг по ширине карточки (6/5/4 целых на экране) + перетягивание мышкой */
    var DRAG_SEL = '#promoRow, #s-home .hscroll:not(.cats), #s-rest .pop-row';
    function mountRowNav(row, host) {
        if (!row || !host) return;
        if (!row._dnavSync) {
            var nav = document.createElement('span'); nav.className = 'dpromo-nav';
            nav.innerHTML = '<button type="button" aria-label="Назад">' + ic('i-right') + '</button>' +
                '<button type="button" aria-label="Вперёд">' + ic('i-right') + '</button>';
            var exist = host.querySelector(':scope > .link');
            if (exist) {
                var wrap = document.createElement('span'); wrap.className = 'dsec-acts';
                host.insertBefore(wrap, exist); wrap.appendChild(exist); wrap.appendChild(nav);
            } else {
                host.appendChild(nav);
            }
            var btns = nav.querySelectorAll('button');
            var sync = row._dnavSync = function () {
                var max = row.scrollWidth - row.clientWidth;
                nav.hidden = max < 4;
                btns[0].disabled = row.scrollLeft < 2;
                btns[1].disabled = row.scrollLeft >= max - 2;
            };
            [-1, 1].forEach(function (dir, i) {
                btns[i].addEventListener('click', function () {
                    if (row.children.length < 2) return;
                    var pitch = row.children[1].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
                    if (!pitch) return;
                    var next = (Math.round(row.scrollLeft / pitch) + dir) * pitch;
                    row.scrollTo({ left: next, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
                });
            });
            row.addEventListener('scroll', sync, { passive: true });
        }
        row._dnavSync();
    }
    function deskDcardNavs() {
        if (!deskOn()) return;
        document.querySelectorAll('#s-home .sec').forEach(function (sec) {
            var row = sec.querySelector(':scope > .hscroll');
            if (!row || row.id === 'promoRow' || !row.querySelector('.dcard')) return;
            var hd = sec.querySelector(':scope > .sec__head');
            if (hd) mountRowNav(row, hd);
        });
        var psec = document.getElementById('m-popular'), prow = psec && psec.querySelector('.pop-row');
        if (psec && prow) {
            var phd = psec.querySelector('.dpop-h');
            if (!phd) {
                var pt = psec.querySelector(':scope > h2.h');
                if (pt) { phd = document.createElement('div'); phd.className = 'dpop-h'; psec.insertBefore(phd, pt); phd.appendChild(pt); }
            }
            if (phd) mountRowNav(prow, phd);
        }
        syncDraggable();
    }
    function syncDraggable() {
        if (!deskOn()) return;
        document.querySelectorAll(DRAG_SEL).forEach(function (el) {
            el.classList.toggle('is-draggable', el.scrollWidth - el.clientWidth > 4);
            if (el._dnavSync) el._dnavSync();
        });
    }
    function deskPop() { if (deskOn()) requestAnimationFrame(deskDcardNavs); }
    window.addEventListener('resize', function () {
        var row = document.getElementById('promoRow');
        if (deskOn() && row) placePromoShadow(row);
        if (deskOn()) syncDraggable();
        if (askEl) placeAskAddr();
        clearTimeout(deskAddrRun._t); deskAddrRun._t = setTimeout(deskAddrRun, 180);
    });
    (function () { var hs = document.getElementById('homeScroll'); if (!hs || !window.MutationObserver) return; new MutationObserver(function () { deskCats(); requestAnimationFrame(deskDcardNavs); }).observe(hs, { childList: true }); deskCats(); requestAnimationFrame(deskDcardNavs); })();
    (function () { var rs = document.getElementById('s-rest'); if (!rs || !window.MutationObserver) return; new MutationObserver(function () { if (deskOn()) { deskPlaceHead(); deskRestMount(); deskPop(); } }).observe(rs, { childList: true }); })();
    // курьер в карточке заведения: при наведении сразу бежит (crGame('run')) ровно из позы статичной иконки #i-courier
    // (кадр 22 — максимальное совпадение силуэта, головы, сумки, передней ноги и рук при viewBox 0.7 0.1 19.5 19.5);
    // begin="indefinite" + beginElement() при каждом наведении гарантирует старт строго с кадра 22 без случайного сдвига фазы SMIL
    var RUN_KT = '0;0.0511;0.105;0.1559;0.1997;0.2387;0.2767;0.3059;0.33;0.3444;0.3718;0.3918;0.4067;0.4257;0.4527;0.488;0.528;0.5699;0.612;0.6532;0.6945;0.7374;0.7809;0.8226;0.8566;0.8791;0.8898;0.9004;0.9225;0.9562;1';
    function deskRunSvg() {
        return A.crGame('run', { bag: 'red', rate: .86 })
            .replace('viewBox="0 0 21 21"', 'viewBox="0.7 0.1 19.5 19.5"')
            .replace(/(<path\b[^>]*?\bd=")([^"]*)("[^>]*><animate\b[^>]*?) repeatCount="indefinite" values="([^"]+)"/g, function (m, p1, d0, p3, vals) {
                var f = vals.split(';'); if (f.length !== 31) return m;
                var r = f.slice(22, 30).concat(f.slice(0, 22)); r.push(r[0]);
                return p1 + r[0] + p3 + ' begin="indefinite" keyTimes="' + RUN_KT + '" repeatCount="indefinite" values="' + r.join(';') + '"';
            });
    }
    app.addEventListener('mouseover', function (e) {
        if (!deskOn() || !A.crGame) return;
        var r = e.target.closest('.rest'), m = r && r.querySelector('.rest__meta > span:first-child');
        if (!m || r._dcr) return;
        r._dcr = 1;
        var c = m.querySelector('.dcr'), cour = m.querySelector('.cour');
        if (!c) {
            c = document.createElement('i');
            c.className = cour ? 'dcr' : 'dcr dcr--own';
            c.setAttribute('aria-hidden', 'true');
            c.innerHTML = deskRunSvg();
            if (cour) cour.appendChild(c);
            else m.insertBefore(c, m.firstChild);
            void c.offsetWidth;
        }
        var sv = c.querySelector('svg');
        if (sv) {
            try {
                if (sv.unpauseAnimations) sv.unpauseAnimations();
                [].forEach.call(sv.querySelectorAll('animate'), function (a) { if (a.beginElement) a.beginElement(); });
            } catch (er) {}
        }
    });
    app.addEventListener('mouseout', function (e) {
        var r = e.target.closest('.rest'); if (!r || !r._dcr || (e.relatedTarget && r.contains(e.relatedTarget))) return;
        r._dcr = 0;
        var sv = r.querySelector('.dcr svg');
        if (sv) { try { if (sv.pauseAnimations) sv.pauseAnimations(); } catch (er) {} }
    });
    /* 24.11: навигация браузера («Назад» / «Вперёд») на десктопе: переходы на страницу заведения и между вкладками
       пишутся в history.pushState, а нажатие кнопки «Назад» в браузере (или на странице заведения) возвращает обратно */
    var BASE_TITLE = document.title;
    var navReady = false, navKey = '', navIdx = 0, navTrail = [], fromPop = false;
    function navStateNow() {
        var rid = A.curRest && A.curRest();
        if (S.stack.indexOf('rest') >= 0 && rid) return { dnav: 1, key: 'rest:' + rid, page: 'rest', id: rid };
        return { dnav: 1, key: 'tab:' + S.tab, page: 'tab', tab: S.tab };
    }
    function navUrl(st) {
        var base = location.pathname + location.search;
        if (st.page === 'rest') return base + '#rest=' + st.id;
        if (st.tab && st.tab !== 'home') return base + '#' + st.tab;
        return base;
    }
    function navTitle(st) {
        var baseT = A.tr ? A.tr(BASE_TITLE) : BASE_TITLE;
        if (st.page === 'rest') {
            var r = A.rest && A.rest(st.id);
            document.title = r ? (A.tr ? A.tr(r.name) : r.name) + ' — clever.by' : baseT;
        } else if (st.tab === 'search') document.title = (A.tr ? A.tr('Поиск') : 'Поиск') + ' — clever.by';
        else if (st.tab === 'profile') document.title = (A.tr ? A.tr('Профиль') : 'Профиль') + ' — clever.by';
        else document.title = baseT;
    }
    function deskNavSync() {
        if (!deskOn() || fromPop) return;
        var st = navStateNow();
        if (!navReady) {
            if (st.page === 'tab' && st.tab === 'home' && /^#rest=([\w-]+)$/.test(location.hash || '')) return;
            navReady = true;
            navKey = st.key;
            var prev = history.state && history.state.dnav ? history.state : null;
            navIdx = prev && typeof prev.idx === 'number' ? prev.idx : 0;
            st.idx = navIdx;
            navTrail[navIdx] = st.key;
            navTrail.length = navIdx + 1;
            try { history.replaceState(st, '', navUrl(st)); } catch (e) {}
            navTitle(st);
            return;
        }
        if (st.key === navKey) { navTitle(st); return; }
        navKey = st.key;
        navIdx++;
        st.idx = navIdx;
        navTrail[navIdx] = st.key;
        navTrail.length = navIdx + 1;
        try { history.pushState(st, '', navUrl(st)); } catch (e) {}
        navTitle(st);
    }
    function canHistBack() {
        return deskOn() && navReady && navIdx > 0 && S.stack.length === 1 && S.stack[0] === 'rest' && navTrail[navIdx - 1] === 'tab:' + S.tab;
    }
    function applyNavState(st) {
        fromPop = true;
        navKey = st.key;
        navIdx = typeof st.idx === 'number' ? st.idx : 0;
        navTrail[navIdx] = st.key;
        try {
            if (A.sheetKind && A.sheetKind() && A.closeSheet) A.closeSheet();
            deskClose();
            if (st.page === 'rest' && A.rest && A.rest(st.id)) {
                if (S.stack[S.stack.length - 1] !== 'rest' || (A.curRest && A.curRest() !== st.id)) {
                    if (S.stack.length && A.resetStack) A.resetStack();
                    pushScreen('rest', st.id);
                }
            } else {
                var tab = st.tab || 'home';
                if (S.stack.length === 1 && S.stack[0] === 'rest' && S.tab === tab) {
                    popScreen();
                } else {
                    var had = S.stack.length;
                    if (had && A.resetStack) A.resetStack();
                    if ((S.tab !== tab || had) && A.setTab) A.setTab(tab, had ? 2 : 1);
                }
            }
            navTitle(st);
        } finally {
            fromPop = false;
        }
    }
    window.addEventListener('popstate', function (e) {
        if (!deskOn()) return;
        var st = e.state && e.state.dnav ? e.state : null;
        if (!st) {
            var h = location.hash || '', m = /^#rest=([\w-]+)$/.exec(h);
            if (m && A.rest && A.rest(m[1])) st = { dnav: 1, idx: 0, page: 'rest', id: m[1], key: 'rest:' + m[1] };
            else if (h === '#search' || h === '#profile' || h === '#fav' || h === '#orders') {
                var tb = h.slice(1);
                st = { dnav: 1, idx: 0, page: 'tab', tab: tb, key: 'tab:' + tb };
            } else st = { dnav: 1, idx: 0, page: 'tab', tab: 'home', key: 'tab:home' };
        }
        applyNavState(st);
    });
    app.addEventListener('click', function (e) {
        if (!deskOn()) return;
        var b = e.target.closest('#s-rest [data-act="back"]');
        if (!b || !canHistBack()) return;
        e.stopPropagation();
        e.preventDefault();
        history.back();
    }, true);
    /* 28.11: на десктопе клик по любой некнопочной области карточки блюда (.item или .dcard) открывает карточку товара */
    app.addEventListener('click', function (e) {
        if (!deskOn() || e.defaultPrevented) return;
        if (e.target.closest('button, a, [data-act]')) return;
        var card = e.target.closest('.item, .dcard');
        if (!card) return;
        var open = card.querySelector('[data-act="open-dish"]');
        if (open) open.click();
    });
    /* 24.11: шапка — статичный блок в потоке активной страницы (не плавает и не догоняет скролл через JS) */
    var lastHeadTab = '';
    function deskPlaceHead() {
        var tb = document.getElementById('tabbar'); if (!tb) return;
        if (!deskOn()) { if (tb.parentNode !== app) app.appendChild(tb); return; }
        var onRest = S.stack.indexOf('rest') >= 0;
        var host = onRest ? document.getElementById('restScroll') : document.getElementById('s-' + S.tab);
        if (host && tb.parentNode !== host) host.insertBefore(tb, host.firstChild);
        if (!onRest && lastHeadTab && lastHeadTab !== S.tab && host) host.scrollTop = 0;
        if (!onRest) lastHeadTab = S.tab;
    }
    app.addEventListener('scroll', function (e) {
        if (askEl && deskOn() && e.target && e.target.scrollTop > 24) hideAskAddr();
    }, true);
    /* 27.11: страница заведения на десктопе — кнопки .rtop на обложке .rhero, статичное крупное меню #rtabs в потоке
       (переносится на 2 ряда без стрелок), а как только корзина #cartTab в шапке уходит за верхний край — сверху плавно
       появляется панель #drnavBar: слева мини-аватар и название (без стрелки «Назад»), по центру разделы меню с «Каплей»,
       справа живая корзина; красной линии прогресса нет */
    function deskRestScroll() {
        var bar = document.getElementById('drnavBar');
        if (!bar) return;
        if (!deskOn() || S.stack.indexOf('rest') < 0) {
            if (bar.classList.contains('is-on')) { bar.classList.remove('is-on'); bar.setAttribute('aria-hidden', 'true'); }
            return;
        }
        var sc = document.getElementById('restScroll'), scr = document.getElementById('s-rest'), ct = document.getElementById('cartTab');
        if (!sc || !scr) return;
        var sr = scr.getBoundingClientRect();
        var ctBot = ct && ct.isConnected && scr.contains(ct) ? (ct.getBoundingClientRect().bottom - sr.top) : (84 - sc.scrollTop);
        var was = bar.classList.contains('is-on');
        var on = was ? (ctBot < 14 && sc.scrollTop > 20) : (ctBot <= 2);
        if (on !== was) {
            bar.classList.toggle('is-on', on);
            bar.setAttribute('aria-hidden', on ? 'false' : 'true');
            if (on && A.selFit) requestAnimationFrame(A.selFit);
        }
    }
    function deskBagHtml() {
        return '<span class="bag" aria-hidden="true">' +
            '<span class="bag__in"><i class="bag__liq"></i><i class="bag__lines"></i>' +
            '<i class="bag__lay"></i><i class="bag__lay"></i><i class="bag__lay"></i><i class="bag__lay"></i><i class="bag__lay"></i></span>' +
            '<svg class="i tbi" viewBox="0 0 24 24" aria-hidden="true"><g class="tbi__g">' +
            '<path class="tbi__bagb tbi__fillable" d="M5 8h14l-1 12H6z"/>' +
            '<path class="tbi__handle" d="M9 8V6.5a3 3 0 0 1 6 0V8"/></g></svg></span>';
    }
    function deskBagSync(bag, n, snap) {
        if (!bag || !A.bagSet) return;
        A.bagSet(n, 0, !!snap, bag);
        if (snap) {
            [].forEach.call(bag.querySelectorAll('.bag__liq, .bag__lay'), function (x) {
                if (x._ly) { x._ly.cancel(); x._ly = null; }
                if (x.getAnimations) x.getAnimations().forEach(function (a) { a.cancel(); });
            });
        }
    }
    function deskRestMount() {
        if (!deskOn() || S.stack.indexOf('rest') < 0) return;
        var scr = document.getElementById('s-rest'); if (!scr) return;
        var hero = scr.querySelector('.rhero'), rtop = document.getElementById('rtop');
        if (hero && rtop && rtop.parentNode !== hero) hero.appendChild(rtop);
        var row = scr.querySelector('#rtabs .rtabs__row');
        if (!row || document.getElementById('drnavBar')) return;
        var r = A.rest && A.curRest && A.rest(A.curRest());
        var himg = hero && hero.querySelector('img'), src = himg ? himg.getAttribute('src') : '';
        var btnsHtml = $$('button[data-act="rtab"]', row).map(function (b) {
            return '<button type="button" data-act="rtab" data-id="' + esc(b.dataset.id) + '" aria-current="' + (b.getAttribute('aria-current') === 'true' ? 'true' : 'false') + '">' + esc(b.textContent) + '</button>';
        }).join('');
        var bar = document.createElement('header');
        bar.className = 'drnav-bar';
        bar.id = 'drnavBar';
        bar.setAttribute('aria-hidden', 'true');
        bar.innerHTML =
            '<div class="drnav-id">' +
                '<button type="button" class="drnav-who" aria-label="Наверх страницы">' +
                    (src ? '<img src="' + esc(src) + '" alt="">' : '') +
                    '<span>' + esc(r ? r.name : '') + '</span>' +
                '</button>' +
            '</div>' +
            '<nav class="drnav-tabs" aria-label="Разделы меню">' +
                '<div class="rtabs__row">' +
                    '<span class="rtabs__ink" aria-hidden="true"><span class="rtabs__th"><span class="rtabs__clip"><span class="rtabs__lit"></span></span></span></span>' +
                    btnsHtml +
                '</div>' +
            '</nav>' +
            '<div class="drnav-cart">' +
                '<button type="button" class="drnav-cart__btn" aria-label="Открыть корзину">' +
                    '<span class="drnav-cart__bag" aria-hidden="true">' + deskBagHtml() + '<span class="drnav-cart__n" hidden>0</span></span>' +
                    '<span class="drnav-cart__sum">Корзина</span>' +
                '</button>' +
            '</div>';
        bar.querySelector('.drnav-who').addEventListener('click', function (e) {
            e.stopPropagation();
            var sc = document.getElementById('restScroll');
            if (sc) sc.scrollTo({ top: 0, behavior: fxOff() ? 'auto' : 'smooth' });
        });
        bar.querySelector('.drnav-cart__btn').addEventListener('click', function (e) {
            e.stopPropagation();
            deskCartToggle();
        });
        scr.appendChild(bar);
        if (A.selAdd) A.selAdd(bar.querySelector('.rtabs__row'));
        if (A.selFit) requestAnimationFrame(A.selFit);
        var n = A.cartCount ? A.cartCount() : 0;
        var sum = n && A.cartTotals && A.moneyShort ? A.moneyShort(A.cartTotals().total) + '\u00a0' + (A.BYN || '⃅') : '';
        deskBagSync(bar.querySelector('.drnav-cart__bag > .bag'), n, true);
        deskCartSync(n, sum, 0, 0);
        deskRestScroll();
    }
    /* 25.11: плавающая круглая корзина на главной (.dfcart) с живой водой:
       • при добавлении блюда со скроллом выпрыгивает справа и ловит комету; при повторном скролле вниз с товарами
         плавно появляется справа фейд-ином;
       • при подъезде вверх (−135…+2 px) кружок оживает капиллярными волнами по контуру (SVG-сплайн) и вытягивает
         подвижный носик капли к ближайшему краю кнопки #cartTab;
       • как только #cartTab выехала целиком (ctTop ≥ 2 px), вся масса без фейд-аута быстро врезается в неё по
         естественной траектории (справа, снизу-справа или снизу — в зависимости от ширины окна) на слое z-index:0,
         поднимая брызги и несимметричную, долго стихающую волну по контуру — без transform на самой #cartTab,
         поэтому жирность цены остаётся идеально чёткой */
    var homeFloatEl = null, homeFloatFly = null, homeFloatOn = false, homeFloatDocking = false, homeFloatRaf = 0;
    var homeDropSt = { pull: 0, target: 0, ang: Math.PI, raf: 0, imp: [], E: 0, lastImp: -1e9 };
    var homeFloatLast = (function () {
        var n = A.cartCount ? A.cartCount() : 0;
        var sum = n && A.cartTotals && A.moneyShort ? A.moneyShort(A.cartTotals().total) + '\u00a0' + (A.BYN || '⃅') : '';
        return { n: n, sum: sum };
    })();
    var DROP_CIRC = 'M58 29A29 29 0 1 0 0 29A29 29 0 1 0 58 29Z';
    function homeCanFloat() {
        return deskOn() && S.tab === 'home' && S.stack.indexOf('rest') < 0;
    }
    function homeCartTop() {
        var ct = document.getElementById('cartTab');
        if (!ct) return 999;
        var cr = ct.getBoundingClientRect(), ar = app.getBoundingClientRect();
        return cr.top - ar.top;
    }
    function homeCartHidden() {
        var hs = document.getElementById('s-home');
        return !!(hs && hs.scrollTop > 92 && homeCartTop() < -22);
    }
    function homeFloatFlyClear() {
        if (homeFloatFly) { homeFloatFly.remove(); homeFloatFly = null; }
    }
    function homeFloatEnsure() {
        if (homeFloatEl) return homeFloatEl;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dfcart';
        b.hidden = true;
        b.setAttribute('aria-label', 'Открыть корзину');
        b.innerHTML =
            '<span class="dfcart__in">' +
                '<span class="dfcart__sh" aria-hidden="true"></span>' +
                '<svg class="dfcart__svg" viewBox="-260 -260 578 578" aria-hidden="true"><path class="dfcart__p" d="' + DROP_CIRC + '"/></svg>' +
                '<span class="dfcart__bag" aria-hidden="true">' + deskBagHtml() + '</span>' +
                '<span class="dfcart__n num" hidden>0</span>' +
            '</span>';
        b.addEventListener('click', function (e) {
            e.stopPropagation();
            deskCartToggle();
        });
        app.appendChild(b);
        homeFloatEl = b;
        return b;
    }
    // живой, каждый раз разный водяной всплеск по контуру круглой плашки .dfcart при прилёте товара (без красных волн;
    // при серии добавлений волны складываются и энергия копится — капля волнуется сильнее)
    function homeDropSplash() {
        if (fxOff() || !homeFloatEl || !homeFloatOn || homeFloatDocking) return;
        var R = function (a, b) { return a + Math.random() * (b - a); }, now = performance.now();
        homeDropSt.E = homeDropSt.E * Math.exp(-(now - homeDropSt.lastImp) / 1400) + 1;
        homeDropSt.lastImp = now;
        var boost = Math.min(1.55, 1 + .25 * (homeDropSt.E - 1));
        // удар преимущественно с левой/нижней стороны (откуда прилетает комета), но со случайным углом и фазами
        var a0 = R(1.75, 3.55), dir = Math.random() < .5 ? 1 : -1;
        homeDropSt.imp.push({
            t0: now,
            end: R(2250, 2750) * Math.min(1.2, .96 + .08 * homeDropSt.E),
            a0: a0,
            dir: dir,
            amp: R(3.0, 3.9) * boost,
            f0: R(2.35, 3.05), tau0: R(480, 650),
            f2: R(2.0, 2.65), tau2: R(700, 940), ph2: R(0, 6.28), k2: R(.52, .72),
            f3: R(2.9, 3.7), tau3: R(600, 820), ph3: R(0, 6.28), k3: R(.38, .56),
            f4: R(3.8, 4.7), tau4: R(440, 620), ph4: R(0, 6.28), k4: R(.18, .3),
            spL: R(2.4, 3.3), spR: R(2.0, 2.9)
        });
        if (homeDropSt.imp.length > 6) homeDropSt.imp.shift();
        homeDropWake();
    }
    function homeFloatPaint(n, sum, pop, snap) {
        if (!homeFloatEl) return;
        var cnt = homeFloatEl.querySelector('.dfcart__n');
        if (cnt) {
            cnt.hidden = !n;
            cnt.textContent = String(n);
            if (pop && n > 0 && !fxOff() && cnt.animate) cnt.animate([{ scale: .4 }, { scale: 1.28, offset: .52 }, { scale: 1 }], { duration: 400, easing: 'cubic-bezier(.22, 1.25, .36, 1)' });
        }
        deskBagSync(homeFloatEl.querySelector('.dfcart__bag > .bag'), n, !!snap);
        if (pop && n > 0 && !fxOff() && homeFloatOn && !homeFloatDocking) {
            homeDropSplash();
        }
    }
    // живой контур капли: замкнутый Catmull-Rom сплайн из 40 точек — вытягивание носика к #cartTab + водяные волны от попаданий
    function homeDropRender(now, pull, ang, noseBoost, waveBoost, scaleAll, pathEl) {
        var path = pathEl || (homeFloatEl && homeFloatEl.querySelector('.dfcart__p'));
        if (!path) return;
        var imps = !pathEl ? homeDropSt.imp : null;
        if (imps && imps.length) {
            homeDropSt.imp = imps = imps.filter(function (w) { return now - w.t0 < w.end; });
        }
        var hasImp = !!(imps && imps.length);
        if (pull <= .004 && !waveBoost && !hasImp) { path.setAttribute('d', DROP_CIRC); return; }
        var M = 40, pts = [], t = now * .001, R0 = 29 * (scaleAll || 1);
        var nb = noseBoost != null ? noseBoost : 13.5;
        var wAmp = (.6 + 1.65 * Math.min(1, pull)) * (waveBoost != null ? waveBoost : 1) * Math.min(1, pull * 2.2);
        var ss = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
        // предвычисляем временные коэффициенты активных водяных всплесков один раз на кадр
        var act = null;
        if (hasImp) {
            act = [];
            for (var m = 0; m < imps.length; m++) {
                var w = imps[m], dt = now - w.t0;
                if (dt <= 0 || dt >= w.end) continue;
                var q = dt / w.end, fade = 1 - ss((q - .68) / .32), rise = ss(dt / 45), s = dt * .001;
                var c0 = fade * rise * w.amp * Math.exp(-dt / w.tau0) * -Math.sin(2 * Math.PI * w.f0 * s);
                var c2 = fade * rise * w.amp * w.k2 * Math.exp(-dt / w.tau2);
                var c3 = fade * rise * w.amp * w.k3 * Math.exp(-dt / w.tau3);
                var c4 = fade * rise * w.amp * w.k4 * Math.exp(-dt / w.tau4);
                var crest = fade * ss(dt / 60) * w.amp * .62 * Math.exp(-dt / 640);
                act.push({
                    a0: w.a0, dir: w.dir, c0: c0,
                    c2: c2, om2: 2 * Math.PI * w.f2 * s + w.ph2,
                    c3: c3, om3: 2 * Math.PI * w.f3 * s + w.ph3,
                    c4: c4, om4: 2 * Math.PI * w.f4 * s + w.ph4,
                    crest: crest, pL: w.spL * s, pR: w.spR * s
                });
            }
        }
        var wrap = function (a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
        for (var i = 0; i < M; i++) {
            var th = (i / M) * Math.PI * 2;
            var d = wrap(th - ang);
            var nose = pull * nb * Math.exp(-(d * d) / .29);
            var pinch = -pull * (3.2 * (scaleAll || 1)) * Math.sin(d) * Math.sin(d);
            var ww = wAmp * (
                Math.sin(3 * d - t * 6.6) * .52 +
                Math.sin(4 * d + t * 9.1 + 1.3) * .30 +
                Math.sin(2 * d - t * 4.5 + 2.7) * .36
            );
            var impR = 0;
            if (act) {
                for (var k = 0; k < act.length; k++) {
                    var a = act[k], da = wrap(th - a.a0);
                    // локальное вмятие/выплеск в точке удара + два асинхронных бегущих гребня по ободу + мягкие капиллярные моды
                    var loc = a.c0 * Math.exp(-(da * da) / .42);
                    var dL = wrap(da - a.pL), dR = wrap(da + a.pR);
                    var run = a.crest * (Math.exp(-(dL * dL) / .28) + .82 * Math.exp(-(dR * dR) / .34));
                    var modes = a.c2 * Math.cos(2 * da - a.dir * a.om2)
                        + a.c3 * Math.cos(3 * da + a.dir * a.om3)
                        + a.c4 * Math.cos(4 * da - a.dir * a.om4);
                    impR += loc + run + modes;
                }
                // мягкое насыщение, чтобы при серии быстрых кликов волнение заметно нарастало, но оставалось округлым
                impR = 8.2 * Math.tanh(impR / 8.2);
            }
            var r = Math.max(6, R0 + nose + pinch + ww + impR);
            pts.push([29 + Math.cos(th) * r, 29 + Math.sin(th) * r]);
        }
        var dStr = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
        for (var j = 0; j < M; j++) {
            var p0 = pts[(j - 1 + M) % M], p1 = pts[j], p2 = pts[(j + 1) % M], p3 = pts[(j + 2) % M];
            var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
            var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
            dStr += 'C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
        }
        path.setAttribute('d', dStr + 'Z');
    }
    function homeDropStop() {
        if (homeDropSt.raf) { cancelAnimationFrame(homeDropSt.raf); homeDropSt.raf = 0; }
        homeDropSt.pull = 0;
        homeDropSt.target = 0;
        homeDropSt.imp = [];
        homeDropSt.E = 0;
    }
    function homeDropWake() {
        if (homeDropSt.raf || fxOff()) return;
        (function tick(now) {
            if (!homeFloatOn || homeFloatDocking || !homeFloatEl) { homeDropSt.raf = 0; return; }
            homeDropSt.pull += (homeDropSt.target - homeDropSt.pull) * .22;
            homeDropSt.imp = homeDropSt.imp.filter(function (w) { return now - w.t0 < w.end; });
            if (homeDropSt.target === 0 && homeDropSt.pull < .008 && !homeDropSt.imp.length) {
                homeDropSt.pull = 0;
                homeDropSt.raf = 0;
                homeDropRender(now, 0, homeDropSt.ang);
                return;
            }
            homeDropRender(now, homeDropSt.pull, homeDropSt.ang);
            homeDropSt.raf = requestAnimationFrame(tick);
        })(performance.now());
    }
    function homeFloatResetStyle() {
        homeDropStop();
        homeFloatFlyClear();
        if (!homeFloatEl) return;
        homeFloatEl.style.top = '22px';
        homeFloatEl.style.right = '24px';
        homeFloatEl.style.left = '';
        homeFloatEl.style.width = '58px';
        homeFloatEl.style.height = '58px';
        homeFloatEl.style.transform = '';
        homeFloatEl.style.opacity = '';
        var bag = homeFloatEl.querySelector('.dfcart__bag'), cnt = homeFloatEl.querySelector('.dfcart__n');
        if (bag) bag.style.opacity = '';
        if (cnt) cnt.style.opacity = '';
        homeDropRender(0, 0, Math.PI);
    }
    function homeFloatHide(immediate) {
        homeFloatOn = false;
        homeFloatDocking = false;
        homeDropStop();
        homeFloatFlyClear();
        if (homeFloatRaf) { cancelAnimationFrame(homeFloatRaf); homeFloatRaf = 0; }
        if (!homeFloatEl || homeFloatEl.hidden) return;
        homeFloatEl.classList.remove('is-on', 'is-morphing');
        if (immediate || fxOff()) {
            homeFloatEl.hidden = true;
            homeFloatResetStyle();
            return;
        }
        var el = homeFloatEl, inn = el.querySelector('.dfcart__in');
        var anim = inn && inn.animate ? inn.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'translateX(14px) scale(.65)', opacity: 0 }], { duration: 210, easing: 'ease-in', fill: 'forwards' }) : null;
        if (anim) anim.onfinish = function () { if (!homeFloatOn) { el.hidden = true; homeFloatResetStyle(); inn.getAnimations().forEach(function (a) { a.cancel(); }); } };
        else { el.hidden = true; homeFloatResetStyle(); }
    }
    /* мягкая, живая несимметричная водная волна по контуру #cartTab (в духе мобильного стики-бара, но под удар капли):
       • мягкая амплитуда и плавные перекошенные гребни без мелкой тряски;
       • живая скорость пробега (0,82–1,06 с) + два мягких переотражения туда-обратно;
       • верхняя и нижняя кромки вразнобой, спокойное доигрывание ~3,4–3,9 с.
       Сама #cartTab не трансформируется — шрифт цены сохраняет идеальную жирность */
    var DC_PADX = 12, DC_PADY = 22;
    var dcSS = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    // несимметричный профиль гребня (крутой фронт, более пологий хвост — без зеркальной симметрии)
    var dcWave = function (u, skew) {
        if (u <= -4.2 || u >= 4.2) return 0;
        var s = u > 0 ? u * skew : u / skew;
        return (1 - s * s) * Math.exp(-s * s / 2);
    };
    function homeCartWaterImpact(ct, ix, iy, ivx, ivy) {
        if (!ct || fxOff()) return;
        var W = ct.offsetWidth, H = ct.offsetHeight;
        if (!W || !H) return;
        var st = ct._dwv || (ct._dwv = { list: [], raf: 0 }), now = performance.now();
        var R = function (a, b) { return a + Math.random() * (b - a); };
        var xi = ix != null ? ix : W * .78;
        var yi = iy != null ? iy : H * .55;
        // основное направление импульса: если удар справа — волна идёт влево (−1), если снизу ближе к центру — расходится в обе стороны
        var fromRight = xi > W * .52;
        var fromBottom = yi > H * .58 || (ivy != null && ivy < -40);
        var mainDir = fromRight ? -1 : 1;
        var A = H * .092 * R(.9, 1.12);

        // 1. мягкий локальный всплеск в точке входа (спокойный отклик 2–3 Гц, без резкого дребезга)
        var xiTop = Math.max(14, Math.min(W - 14, xi + R(-12, 8) + mainDir * R(3, 10)));
        var xiBot = Math.max(14, Math.min(W - 14, xi + R(-8, 12)));
        var sdTop = R(20, 28), sdBot = R(22, 31);
        var fTop = R(2.0, 2.65), fBot = R(2.4, 3.1);
        var tauTop = R(540, 740), tauBot = R(480, 680);
        var topLag = fromBottom ? R(22, 46) : R(0, 18);
        var botLag = fromBottom ? 0 : R(14, 36);
        var topK = R(.62, .84), botK = fromBottom ? R(.72, .94) : R(.52, .76);
        var T0 = R(1800, 2300);
        var hCapSign = xi > W * .55 ? 1 : (xi < W * .45 ? -1 : 0);
        var hCapK = hCapSign ? R(.28, .44) : R(.12, .22), fCap = R(1.9, 2.6);
        st.list.push({
            t0: now, end: T0,
            f: function (t) {
                if (t <= 0 || t >= T0) return null;
                var fade = 1 - dcSS((t / T0 - .7) / .3);
                var tt = t > topLag ? fade * topK * A * dcSS((t - topLag) / 48) * Math.exp(-(t - topLag) / tauTop) * Math.cos(2 * Math.PI * fTop * (t - topLag) / 1000) : 0;
                var bt = t > botLag ? fade * botK * A * dcSS((t - botLag) / 44) * Math.exp(-(t - botLag) / tauBot) * Math.cos(2 * Math.PI * fBot * (t - botLag) / 1000) : 0;
                var hc = fade * hCapK * A * dcSS(t / 46) * Math.exp(-t / 480) * Math.cos(2 * Math.PI * fCap * t / 1000);
                var invT = 1 / (sdTop * sdTop), invB = 1 / (sdBot * sdBot);
                return function (x) {
                    var dt = x - xiTop, db = x - xiBot;
                    return [
                        tt * Math.exp(-dt * dt * invT),
                        bt * Math.exp(-db * db * invB),
                        hCapSign >= 0 ? hc : 0,
                        hCapSign < 0 ? hc : 0
                    ];
                };
            }
        });

        // 2. плавные асинхронные гребни (верх и низ вразнобой) + пара мягких переотражений
        var env = function (q) { return (q < .11 ? dcSS(q / .11) : 1 - .52 * dcSS((q - .11) / .71)) * (1 - dcSS((q - .78) / .22)); };
        var makeCrest = function (edgeIdx, d, a, sw, dur, x0, x1, skew, bleed, bleedShift, wallPush) {
            return { t0: now, end: d + dur, f: function (t) {
                var q = (t - d) / dur; if (q <= 0 || q >= 1) return null;
                var c = x0 + (x1 - x0) * (1 - Math.pow(1 - q, 1.38)), w = sw * (1 + .42 * q), h = a * env(q);
                var wp = wallPush ? wallPush * Math.exp(-Math.pow((q - .25) / .15, 2)) : 0;
                return function (x) {
                    var primary = h * dcWave((x - c) / w, skew);
                    var other = bleed ? bleed * h * dcWave((x - c + bleedShift) / (w * 1.15), 1 / skew) : 0;
                    return edgeIdx === 0
                        ? [primary, other, 0, wp]
                        : [other, primary, wp * .5, 0];
                };
            } };
        };
        var sBase = Math.max(20, Math.min(30, W * .165));
        var xStart = Math.max(8, Math.min(W - 8, xi));
        var xFar = mainDir < 0 ? -28 : W + 28;
        var xNear = mainDir < 0 ? W + 24 : -24;
        var xWallFar = mainDir < 0 ? 8 : W - 8;
        var xWallNear = mainDir < 0 ? W - 8 : 8;

        // верхняя кромка: основной гребень + второй + два мягких отражения
        var tTop = R(820, 1060), skTop = mainDir < 0 ? R(1.16, 1.34) : R(.74, .87);
        st.list.push(makeCrest(0, R(0, 26), A * R(.92, 1.1), sBase * R(.88, 1.12), tTop, xStart, xFar, skTop, R(.16, .3) * (Math.random() < .35 ? -1 : 1), R(-14, 16), A * .24));
        st.list.push(makeCrest(0, R(210, 310), A * R(.5, .68), sBase * R(1.04, 1.26), tTop * R(.94, 1.12), xStart + R(-8, 8), xFar, skTop * R(.92, 1.08), R(.1, .22), R(-12, 14), 0));
        st.list.push(makeCrest(0, R(560, 740), A * R(.36, .52), sBase * R(1.12, 1.34), R(960, 1220), xWallFar, xNear, 1 / skTop, R(.1, .22) * -1, R(-14, 14), 0));
        st.list.push(makeCrest(0, R(1240, 1520), A * R(.2, .32), sBase * R(1.22, 1.46), R(1120, 1420), xWallNear, xFar, skTop * R(.92, 1.08), R(.06, .16), R(-12, 12), 0));

        // нижняя кромка: свой ритм, другая скорость и независимое мягкое отражение
        var tBot = tTop * R(.86, 1.16), skBot = mainDir < 0 ? R(1.12, 1.32) : R(.76, .89);
        st.list.push(makeCrest(1, R(38, 102), A * R(.78, 1.04), sBase * R(.92, 1.18), tBot, xStart + R(-10, 10), xFar, skBot, R(.14, .26) * (Math.random() < .4 ? -1 : 1), R(-14, 14), 0));
        st.list.push(makeCrest(1, R(290, 415), A * R(.4, .58), sBase * R(1.08, 1.32), tBot * R(.92, 1.1), xStart + R(-8, 10), xFar, skBot, R(.08, .2), R(-14, 14), 0));
        st.list.push(makeCrest(1, R(710, 920), A * R(.26, .42), sBase * R(1.18, 1.42), R(1000, 1280), xWallFar, xNear, 1 / skBot, R(.08, .18), R(-12, 12), 0));
        if (Math.random() < .75) st.list.push(makeCrest(1, R(1440, 1740), A * R(.14, .24), sBase * R(1.26, 1.5), R(1140, 1440), xWallNear, xFar, skBot * R(.92, 1.08), R(.05, .14), R(-10, 12), 0));

        // если удар пришёлся ближе к центру — мягкая встречная волна в обратную сторону
        if (xi < W * .78) {
            st.list.push(makeCrest(Math.random() < .5 ? 0 : 1, R(20, 65), A * R(.46, .66), sBase * R(.86, 1.08), R(760, 960), xStart, xNear, R(.76, .89), R(.12, .24), R(-10, 10), 0));
        }

        // 3. спокойное несимметричное доигрывание (мягкий slosh 1,5–2,6 Гц без мелкой тряски) — плавно тает ~3,4–3,9 с
        var tSlosh = R(3400, 3950), tauS = R(1150, 1450);
        var fS1 = R(1.5, 1.95), fS2 = R(2.1, 2.65), ph1 = R(0, 6.28), ph2 = R(0, 6.28);
        var aS1 = A * R(.24, .34), aS2 = A * R(.2, .3);
        var dirS = Math.random() < .5 ? 1 : -1;
        st.list.push({
            t0: now, end: tSlosh,
            f: function (t) {
                if (t <= 0 || t >= tSlosh) return null;
                var q = t / tSlosh;
                var dec = dcSS(t / 130) * Math.exp(-t / tauS) * (1 - dcSS((q - .7) / .3));
                var om1 = 2 * Math.PI * fS1 * t / 1000 + ph1;
                var om2 = 2 * Math.PI * fS2 * t / 1000 + ph2;
                return function (x) {
                    var u = x / W;
                    var sTop = dec * aS1 * (Math.sin(Math.PI * (u * 1.4 + .15) + dirS * om1) * .68 + Math.sin(Math.PI * (u * 2.15) - om2) * .32);
                    var sBot = dec * aS2 * (Math.sin(Math.PI * (u * 1.2 + .45) - dirS * om2) * .64 + Math.sin(Math.PI * (u * 1.9) + om1) * .36);
                    return [sTop, sBot, 0, 0];
                };
            }
        });

        if (!st.raf) homeCartWaterRun(ct);
    }
    /* iOS smooth corners (continuous corners, сглаживание 60% — ровно по алгоритму Figma / Apple HIG, как в index.html):
       используем тот же контур и в статическом ободке тёмной темы, и как базовую форму во время волны — без скачка углов */
    var DC_SQ_SMOOTH = .6, DC_CART_R = 15;
    function dcSqCorner(r, bud) {
        r = Math.min(r, bud);
        var s = Math.max(0, Math.min(DC_SQ_SMOOTH, bud / r - 1)), p = Math.min((1 + s) * r, bud);
        var arc = 90 * (1 - s), L = Math.sin(arc / 2 * Math.PI / 180) * r * Math.SQRT2;
        var al = (90 - arc) / 2, p34 = r * Math.tan(al / 2 * Math.PI / 180), be = 45 * s;
        var c = p34 * Math.cos(be * Math.PI / 180), d = c * Math.tan(be * Math.PI / 180);
        var b = (p - L - c - d) / 3, a = 2 * b;
        return { r: r, a: a, b: b, c: c, d: d, p: p, L: L, be: be };
    }
    function dcSqPath(w, h, r, ox, oy) {
        var bud = Math.min(w, h) / 2, k = dcSqCorner(r, bud), f = function (v) { return Math.round(v * 100) / 100; };
        var p = k.p, a = k.a, b = k.b, c = k.c, d = k.d, L = k.L, x = ox || 0, y = oy || 0;
        return 'M' + f(x + w - p) + ' ' + f(y) +
            'c' + f(a) + ' 0 ' + f(a + b) + ' 0 ' + f(a + b + c) + ' ' + f(d) +
            'a' + f(k.r) + ' ' + f(k.r) + ' 0 0 1 ' + f(L) + ' ' + f(L) +
            'c' + f(d) + ' ' + f(c) + ' ' + f(d) + ' ' + f(b + c) + ' ' + f(d) + ' ' + f(a + b + c) +
            'L' + f(x + w) + ' ' + f(y + h - p) +
            'c0 ' + f(a) + ' 0 ' + f(a + b) + ' ' + f(-d) + ' ' + f(a + b + c) +
            'a' + f(k.r) + ' ' + f(k.r) + ' 0 0 1 ' + f(-L) + ' ' + f(L) +
            'c' + f(-c) + ' ' + f(d) + ' ' + f(-(b + c)) + ' ' + f(d) + ' ' + f(-(a + b + c)) + ' ' + f(d) +
            'L' + f(x + p) + ' ' + f(y + h) +
            'c' + f(-a) + ' 0 ' + f(-(a + b)) + ' 0 ' + f(-(a + b + c)) + ' ' + f(-d) +
            'a' + f(k.r) + ' ' + f(k.r) + ' 0 0 1 ' + f(-L) + ' ' + f(-L) +
            'c' + f(-d) + ' ' + f(-c) + ' ' + f(-d) + ' ' + f(-(b + c)) + ' ' + f(-d) + ' ' + f(-(a + b + c)) +
            'L' + f(x) + ' ' + f(y + p) +
            'c0 ' + f(-a) + ' 0 ' + f(-(a + b)) + ' ' + f(d) + ' ' + f(-(a + b + c)) +
            'a' + f(k.r) + ' ' + f(k.r) + ' 0 0 1 ' + f(L) + ' ' + f(-L) +
            'c' + f(c) + ' ' + f(-d) + ' ' + f(b + c) + ' ' + f(-d) + ' ' + f(a + b + c) + ' ' + f(-d) + 'Z';
    }
    // дискретизация iOS smooth-corner контура в [x, y, ny, nx] с точными внешними нормалями для волн на #cartTab
    function dcSqPts(W, H, R0) {
        var bud = Math.min(W, H) / 2, k = dcSqCorner(R0, bud), r = k.r;
        var pts = [], push = function (x, y, nx, ny) { var l = Math.hypot(nx, ny) || 1; pts.push([x, y, ny / l, nx / l]); };
        var cubic = function (x0, y0, x1, y1, x2, y2, x3, y3, n, skipLast) {
            var lim = skipLast ? n - 1 : n;
            for (var i = 1; i <= lim; i++) {
                var t = i / n, it = 1 - t;
                var x = it * it * it * x0 + 3 * it * it * t * x1 + 3 * it * t * t * x2 + t * t * t * x3;
                var y = it * it * it * y0 + 3 * it * it * t * y1 + 3 * it * t * t * y2 + t * t * t * y3;
                var tx = 3 * it * it * (x1 - x0) + 6 * it * t * (x2 - x1) + 3 * t * t * (x3 - x2);
                var ty = 3 * it * it * (y1 - y0) + 6 * it * t * (y2 - y1) + 3 * t * t * (y3 - y2);
                push(x, y, ty, -tx);
            }
        };
        var arcSeg = function (cx, cy, a0, a1, n) {
            for (var i = 1; i <= n; i++) {
                var a = a0 + (a1 - a0) * i / n;
                push(cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a));
            }
        };
        var p = k.p, a = k.a, b = k.b, c = k.c, d = k.d, L = k.L, eX = Math.max(0, W - 2 * p), eY = Math.max(0, H - 2 * p);
        var nxTop = Math.max(2, Math.round(eX / 3)), nySide = Math.max(0, Math.round(eY / 4)), nb = 5, na = 5, i;
        var aRad = k.be * Math.PI / 180;
        for (i = 0; i <= nxTop; i++) push(p + eX * i / nxTop, 0, 0, -1);
        var tx = W - p, ty = 0;
        cubic(tx, ty, tx + a, ty, tx + a + b, ty, tx + a + b + c, ty + d, nb);
        arcSeg(tx + a + b + c - r * Math.sin(aRad), ty + d + r * Math.cos(aRad), -Math.PI / 2 + aRad, -aRad, na);
        var trx2 = tx + a + b + c + L, try2 = ty + d + L;
        cubic(trx2, try2, trx2 + d, try2 + c, trx2 + d, try2 + b + c, W, p, nb);
        for (i = 1; i <= nySide; i++) push(W, p + eY * i / nySide, 1, 0);
        var brx = W, bry = H - p;
        cubic(brx, bry, brx, bry + a, brx, bry + a + b, brx - d, bry + a + b + c, nb);
        arcSeg(brx - d - r * Math.cos(aRad), bry + a + b + c - r * Math.sin(aRad), aRad, Math.PI / 2 - aRad, na);
        var brx2 = brx - d - L, bry2 = bry + a + b + c + L;
        cubic(brx2, bry2, brx2 - c, bry2 + d, brx2 - (b + c), bry2 + d, W - p, H, nb);
        for (i = 1; i <= nxTop; i++) push(W - p - eX * i / nxTop, H, 0, 1);
        var blx = p, bly = H;
        cubic(blx, bly, blx - a, bly, blx - (a + b), bly, blx - (a + b + c), bly - d, nb);
        arcSeg(blx - (a + b + c) + r * Math.sin(aRad), bly - d - r * Math.cos(aRad), Math.PI / 2 + aRad, Math.PI - aRad, na);
        var blx2 = blx - (a + b + c) - L, bly2 = bly - d - L;
        cubic(blx2, bly2, blx2 - d, bly2 - c, blx2 - d, bly2 - (b + c), 0, H - p, nb);
        for (i = 1; i <= nySide; i++) push(0, H - p - eY * i / nySide, -1, 0);
        var tlx = 0, tly = p;
        cubic(tlx, tly, tlx, tly - a, tlx, tly - (a + b), tlx + d, tly - (a + b + c), nb);
        arcSeg(tlx + d + r * Math.cos(aRad), tly - (a + b + c) + r * Math.sin(aRad), Math.PI + aRad, 1.5 * Math.PI - aRad, na);
        var tlx2 = tlx + d + L, tly2 = tly - (a + b + c) - L;
        cubic(tlx2, tly2, tlx2 + c, tly2 - d, tlx2 + (b + c), tly2 - d, p, 0, nb, true);
        return pts;
    }
    // iOS smooth corners + тонкий 1px ободок тёмной темы на #cartTab (в светлой теме stroke прозрачен)
    function homeCartRingSync(ct) {
        if (!ct || !deskOn() || ct.classList.contains('is-wave')) return;
        var W = ct.offsetWidth, H = ct.offsetHeight;
        if (!W || !H) return;
        var bodyD = 'path("' + dcSqPath(W, H, DC_CART_R, 0, 0) + '")';
        if (ct.getAttribute('data-sq') !== 'clip') ct.setAttribute('data-sq', 'clip');
        if (ct.style.getPropertyValue('--sq') !== bodyD) ct.style.setProperty('--sq', bodyD);
        var NS = 'http://www.w3.org/2000/svg', sv = ct.querySelector(':scope > .dcart-ring');
        if (!sv) {
            sv = document.createElementNS(NS, 'svg');
            sv.setAttribute('class', 'dcart-ring');
            sv.setAttribute('aria-hidden', 'true');
            sv.innerHTML = '<path/>';
            ct.insertBefore(sv, ct.firstChild);
        }
        var d = dcSqPath(W - 1, H - 1, DC_CART_R - .5, .5, .5);
        if (sv.firstChild.getAttribute('d') !== d) sv.firstChild.setAttribute('d', d);
        if (!ct._dSqRo && window.ResizeObserver) {
            ct._dSqRo = new ResizeObserver(function () { homeCartRingSync(ct); });
            ct._dSqRo.observe(ct);
        }
    }
    function homeCartWaterRun(ct) {
        var st = ct._dwv, NS = 'http://www.w3.org/2000/svg';
        var bg = ct.querySelector(':scope > .dcart-bg'), sv = ct.querySelector(':scope > .dcart-ring');
        if (!bg) { bg = document.createElement('span'); bg.className = 'dcart-bg'; bg.setAttribute('aria-hidden', 'true'); ct.insertBefore(bg, ct.firstChild); }
        if (!sv) { sv = document.createElementNS(NS, 'svg'); sv.setAttribute('class', 'dcart-ring'); sv.setAttribute('aria-hidden', 'true'); sv.innerHTML = '<path/>'; ct.insertBefore(sv, bg.nextSibling); }
        var ring = sv.firstChild;
        var ringCol = getComputedStyle(ct).getPropertyValue('--cta-ring-c');
        var ringOn = !/^\s*$|transparent|rgba\(0, 0, 0, 0\)/.test(ringCol);
        var W = ct.offsetWidth, H = ct.offsetHeight;
        // базовый контур — точные iOS smooth corners (60%), чтобы углы оставались гладкими и во время волны
        var pts = dcSqPts(W, H, DC_CART_R);
        var OM = .21 * H, IM = .13 * H, HM = 3.6;
        var sat = function (v) { return v > 0 ? OM * Math.tanh(v / OM) : IM * Math.tanh(v / IM); };
        var satX = function (v) { return HM * Math.tanh(v / HM); };
        var stop = function () {
            cancelAnimationFrame(st.raf); st.raf = 0; st.list = [];
            ct.classList.remove('is-wave');
            bg.style.webkitClipPath = bg.style.clipPath = '';
            homeCartRingSync(ct);
        };
        var frame = function (now) {
            if (!bg.isConnected || !ct.isConnected) { stop(); return; }
            var fs = [], k, still = true;
            st.list = st.list.filter(function (w) { return now - w.t0 < w.end; });
            st.list.forEach(function (w) { var f = w.f(now - w.t0); if (f) fs.push(f); });
            var edge = function (x) {
                var t = 0, b = 0, hr = 0, hl = 0, v;
                for (k = 0; k < fs.length; k++) { v = fs[k](x); t += v[0]; b += v[1]; hr += v[2]; hl += v[3]; }
                return [sat(t), sat(b), satX(hr), satX(hl)];
            };
            var cp = '', rd = '', j, p, e, x, y, cache = {};
            for (j = 0; j < pts.length; j++) {
                p = pts[j]; e = cache[p[0]] || (cache[p[0]] = edge(p[0]));
                x = p[3] > 0 ? p[0] + p[3] * e[2] : (p[3] < 0 ? p[0] + p[3] * e[3] : p[0]);
                y = p[2] < 0 ? p[1] + p[2] * e[0] : p[1] + p[2] * e[1];
                if (Math.abs(y - p[1]) > .04 || Math.abs(x - p[0]) > .04) still = false;
                cp += (j ? 'L' : 'M') + (x + DC_PADX).toFixed(1) + ' ' + (y + DC_PADY).toFixed(1);
                if (ringOn) rd += (j ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(2);
            }
            bg.style.webkitClipPath = bg.style.clipPath = 'path("' + cp + 'Z")';
            if (ringOn) ring.setAttribute('d', rd + 'Z');
            if (!st.list.length && still) { stop(); return; }
            st.raf = requestAnimationFrame(frame);
        };
        ct.classList.add('is-wave');
        frame(performance.now());
    }
    // живые баллистические брызги жидкости из реальной точки и направления удара (единый SVG-слой на z-index:0)
    function homeCartSplash(ct, ix, iy, ivx, ivy) {
        if (!ct || fxOff()) return;
        var NS = 'http://www.w3.org/2000/svg';
        var st = ct._dsp || (ct._dsp = { list: [], raf: 0, last: 0 });
        var sv = ct.querySelector(':scope > .dcart-sp');
        if (!sv) {
            sv = document.createElementNS(NS, 'svg');
            sv.setAttribute('class', 'dcart-sp');
            sv.setAttribute('aria-hidden', 'true');
            sv.innerHTML = '<path/>';
            ct.insertBefore(sv, ct.firstChild);
        }
        var path = sv.firstChild, now = performance.now(), W = ct.offsetWidth || 150, H = ct.offsetHeight || 48;
        var R = function (a, b) { return a + Math.random() * (b - a); };
        var inAng = Math.atan2(ivy || -40, ivx || -100), outAng = inAng + Math.PI;
        var spawn = function (baseAng, spreadMin, spreadMax, spMin, spMax, rMin, rMax, sx, sy) {
            var a = baseAng + R(spreadMin, spreadMax) * Math.PI / 180, sp = R(spMin, spMax);
            st.list.push({
                x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                r: R(rMin, rMax), t0: now, life: R(360, 560)
            });
        };
        // отбойный веер и касательные брызги от реальной точки и угла удара + 1–2 перелива через противоположный край
        spawn(outAng, -58, -14, 130, 225, 3.4, 5.4, ix, iy);
        spawn(outAng, 14, 62, 120, 210, 3.0, 4.8, ix, iy);
        spawn(outAng, -108, -68, 125, 215, 2.8, 4.6, ix, iy);
        spawn(outAng, 68, 112, 115, 200, 2.4, 4.2, ix, iy);
        spawn(outAng, -42, 42, 180, 275, 1.6, 2.8, ix, iy);
        spawn(outAng, -95, 95, 170, 265, 1.5, 2.6, ix, iy);
        var farY = iy > H * .5 ? 3 : H - 3;
        var farX = Math.max(12, Math.min(W - 12, ix + Math.cos(inAng) * 14));
        spawn(iy > H * .5 ? -Math.PI / 2 : Math.PI / 2, -48, 48, 125, 205, 2.6, 4.2, farX, farY);
        if (Math.random() < .75) spawn(iy > H * .5 ? -Math.PI / 2 : Math.PI / 2, -65, 65, 155, 235, 1.6, 2.8, farX, farY);
        if (st.raf) return;
        st.last = now;
        (function tick(t) {
            if (!sv.isConnected || !ct.isConnected) { st.raf = 0; st.list = []; return; }
            var dt = Math.min(.04, Math.max(.004, (t - st.last) / 1000));
            st.last = t;
            var drag = Math.exp(-2.0 * dt), d = '', alive = [];
            for (var i = 0; i < st.list.length; i++) {
                var p = st.list[i], age = (t - p.t0) / p.life;
                if (age >= 1) continue;
                p.vx *= drag;
                p.vy = p.vy * drag + 480 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                var pop = age < .12 ? .55 + .45 * (age / .12) : 1;
                var rad = p.r * pop * Math.pow(1 - age, .72);
                if (rad < .3) continue;
                var spd = Math.hypot(p.vx, p.vy), ang = Math.atan2(p.vy, p.vx);
                var k = 1 + Math.min(1.15, spd / 205), rx = rad * k, ry = rad / Math.sqrt(k);
                var dx = rx * Math.cos(ang), dy = rx * Math.sin(ang), deg = (ang * 180 / Math.PI).toFixed(1);
                d += 'M' + (p.x - dx).toFixed(1) + ' ' + (p.y - dy).toFixed(1) +
                    'A' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' ' + deg + ' 1 0 ' + (p.x + dx).toFixed(1) + ' ' + (p.y + dy).toFixed(1) +
                    'A' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' ' + deg + ' 1 0 ' + (p.x - dx).toFixed(1) + ' ' + (p.y - dy).toFixed(1) + 'Z';
                alive.push(p);
            }
            st.list = alive;
            if (!alive.length) {
                st.raf = 0;
                sv.remove();
                return;
            }
            path.setAttribute('d', d);
            st.raf = requestAnimationFrame(tick);
        })(now);
    }
    /* летящая капля — струна: на старте (u=0, extraL=0) задняя половина — точный полукруг радиуса R0 (целая круглая плашка),
       с первого же кадра плашка сама вытягивается в каплю и затем в тонкую нить (1−u)^1.85 с сохранением массы */
    function homeDropStringRender(path, hist, cx, cy, now, tailMs, tailMax, R0, ang, ph, nosePull, minBack, uFlight) {
        if (!path) return '';
        var cut = now - tailMs, raw = [[cx, cy]], i, k;
        for (i = hist.length - 2; i >= 0; i--) {
            var h = hist[i], nx = hist[i + 1];
            if (h.t >= cut) { raw.push([h.x, h.y]); continue; }
            var f = (nx.t - cut) / Math.max(1, nx.t - h.t);
            raw.push([nx.x + (h.x - nx.x) * f, nx.y + (h.y - nx.y) * f]);
            break;
        }
        var acc = [0];
        for (i = 1; i < raw.length; i++) acc.push(acc[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
        var Lraw = acc[acc.length - 1], minL = minBack != null ? minBack : R0;
        // пока кончик хвоста короче minL (на первых кадрах), дотягиваем ось до задней кромки плашки — задняя половина не срезается
        if (Lraw < minL) {
            var bdx, bdy;
            if (raw.length >= 2 && Lraw > .5) {
                var last = raw[raw.length - 1], prev = raw[raw.length - 2];
                bdx = last[0] - prev[0]; bdy = last[1] - prev[1];
                var bl = Math.hypot(bdx, bdy) || 1; bdx /= bl; bdy /= bl;
            } else {
                bdx = -Math.cos(ang); bdy = -Math.sin(ang);
            }
            var end = raw[raw.length - 1];
            raw.push([end[0] + bdx * (minL - Lraw), end[1] + bdy * (minL - Lraw)]);
            acc.push(minL);
            Lraw = minL;
        }
        var ss = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
        var L = Math.min(tailMax, Lraw);
        var extraL = Math.max(0, L - R0);
        // морфинг из круглой плашки в каплю начинается с самого старта полёта (работает и на узких экранах, и при быстром скролле)
        var stretch = Math.max(ss((uFlight || 0) / .42), ss(extraL / 52));
        var rH = Math.max(R0 * .38, R0 / Math.sqrt(1 + extraL / (1.3 * 29) + stretch * .35));
        var noseEnv = Math.max(nosePull || 0, Math.sin(Math.min(1, (uFlight || 0) / .38) * Math.PI) * .55);
        var noseKeep = noseEnv * (1 - ss(Math.max((uFlight || 0) / .38, extraL / 44)));
        var toLoc = function (x, y) { return [x - cx + 29, y - cy + 29]; };
        var pts = [], t = now * .001, N = 16, sp = [];
        for (i = 0, k = 1; i < N; i++) {
            var s = L * i / (N - 1);
            while (k < acc.length - 1 && acc[k] < s) k++;
            var seg = acc[k] - acc[k - 1] || 1, q = Math.max(0, Math.min(1, (s - acc[k - 1]) / seg));
            sp.push([raw[k - 1][0] + (raw[k][0] - raw[k - 1][0]) * q, raw[k - 1][1] + (raw[k][1] - raw[k - 1][1]) * q]);
        }
        var hdx = sp[0][0] - sp[1][0], hdy = sp[0][1] - sp[1][1];
        var hAng = Math.hypot(hdx, hdy) > .5 ? Math.atan2(hdy, hdx) : ang;
        // передняя полуокружность головы (с плавно уходящим носиком noseKeep)
        for (i = 0; i <= 10; i++) {
            var a = hAng + Math.PI / 2 - Math.PI * i / 10, da = a - hAng, fr = Math.cos(da);
            var nH = noseKeep * 12 * Math.exp(-(da * da) / .3);
            var pH = -noseKeep * 3.0 * Math.sin(da) * Math.sin(da);
            var wHead = (.3 + .55 * stretch) * Math.sin(3 * a - t * 9 + ph);
            var r = Math.max(2, rH * (1 - .07 * stretch * Math.max(0, fr)) + nH + pH + wHead);
            pts.push(toLoc(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
        }
        // задняя часть: плавный морф от полукруга sqrt(1−u²) к тонкой струне (1−u)^1.85 с тем же pinch на экваторе
        var side = function (j, sign) {
            var p = sp[j], a1 = sp[Math.max(0, j - 1)], b1 = sp[Math.min(N - 1, j + 1)];
            var ta = Math.atan2(a1[1] - b1[1], a1[0] - b1[0]), u = j / (N - 1);
            var circ = Math.sqrt(Math.max(0, 1 - u * u));
            var str = Math.pow(1 - u, 1.85);
            var prof = circ * (1 - stretch) + str * stretch;
            var wob = 1 + .14 * stretch * u * Math.sin(u * 11 - t * 14 + ph + (sign > 0 ? 0 : 1.7));
            var rSide = Math.max(2, rH - noseKeep * 3.0 * (1 - u));
            var w = Math.max(.7 * stretch, rSide * prof) * wob;
            var na = ta + sign * Math.PI / 2;
            return toLoc(p[0] + Math.cos(na) * w, p[1] + Math.sin(na) * w);
        };
        for (i = 1; i < N - 1; i++) pts.push(side(i, -1));
        pts.push(toLoc(sp[N - 1][0], sp[N - 1][1]));
        for (i = N - 2; i >= 1; i--) pts.push(side(i, 1));
        var M = pts.length, d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
        for (var j = 0; j < M; j++) {
            var p0 = pts[(j - 1 + M) % M], p1 = pts[j], p2 = pts[(j + 1) % M], p3 = pts[(j + 2) % M];
            d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' +
                (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' +
                p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
        }
        var res = d + 'Z';
        path.setAttribute('d', res);
        return res;
    }
    function homeFloatLaunchMagnet(ct) {
        if (!homeFloatEl || homeFloatDocking) return;
        if (fxOff() || !ct) { homeFloatHide(true); return; }
        // сохраняем текущее вытягивание носика до остановки цикла — чтобы не было ни кадра схлопывания в круг
        var pull0 = homeDropSt.pull, ang0 = homeDropSt.ang;
        homeDropStop();
        homeFloatFlyClear();
        homeFloatDocking = true;
        var el = homeFloatEl, inn = el.querySelector('.dfcart__in');
        if (inn) inn.getAnimations().forEach(function (a) { a.cancel(); });
        var ar0 = app.getBoundingClientRect(), er = el.getBoundingClientRect(), cr0 = ct.getBoundingClientRect();
        var tw0 = cr0.width || 150, th0 = cr0.height || 48;
        // летит САМА круглая плашка .dfcart (в координатах app — ничего не исчезает и не обрезается скроллом #s-home!)
        var p0x = (er.left + er.width / 2) - ar0.left;
        var p0y = (er.top + er.height / 2) - ar0.top;
        el.classList.add('is-morphing');
        el.style.right = 'auto';
        el.style.left = (p0x - 29).toFixed(1) + 'px';
        el.style.top = (p0y - 29).toFixed(1) + 'px';
        el.style.transform = '';
        var elPath = el.querySelector('.dfcart__p'), bag = el.querySelector('.dfcart__bag');
        var R = function (a, b) { return a + Math.random() * (b - a); };
        var near = Math.hypot((cr0.left - ar0.left + tw0 * .5) - p0x, (cr0.top - ar0.top + th0 * .5) - p0y) < 160;
        var rx = near ? R(.3, .54) : R(.46, .72), ry = R(.38, .62);
        var p2x0 = (cr0.left - ar0.left) + tw0 * rx, p2y0 = (cr0.top - ar0.top) + th0 * ry;
        var dist0 = Math.hypot(p2x0 - p0x, p2y0 - p0y) || 1;
        var bend = (near ? R(22, 34) : R(12, 26)) * (Math.random() < .5 ? 1 : -1);
        var t0 = null, D = Math.min(440, Math.max(300, 220 + dist0 * .45)), DRAIN = 150;
        var tailMs = 165, tailMax = Math.max(58, Math.min(280, dist0 * .9)), ph = R(0, 6.28);
        var initAng = pull0 > .05 ? ang0 : Math.atan2(p2y0 - p0y, p2x0 - p0x);
        var hist = null;
        var absorbed = false, uHit = 1, lastAng = initAng;
        var fly = null, flyPath = null;
        homeFloatRaf = requestAnimationFrame(function step(now) {
            if (!homeFloatDocking || !ct.isConnected) return;
            // t0 берём строго из первого rAF-кадра: в Chrome now может быть меньше performance.now() из scroll,
            // из-за чего раньше tt < 0 давало Math.pow(u, 1.85) === NaN и отравляло hist на 165 мс (кружок исчезал!)
            if (t0 === null) {
                t0 = now;
                hist = [
                    { x: p0x - Math.cos(initAng) * 29, y: p0y - Math.sin(initAng) * 29, t: t0 - 115 },
                    { x: p0x, y: p0y, t: t0 }
                ];
            }
            var ar = app.getBoundingClientRect(), cr = ct.getBoundingClientRect();
            var offX = cr.left - ar.left, offY = cr.top - ar.top, tw = cr.width || tw0, th = cr.height || th0;
            // цель отслеживает живое положение #cartTab (скролл вверх не сдвигает плашку с места!)
            var p2x = offX + tw * rx, p2y = offY + th * ry;
            var ddx = p2x - p0x, ddy = p2y - p0y, dist = Math.hypot(ddx, ddy) || 1;
            var p1x = (p0x + p2x) * .5 + (-ddy / dist) * bend;
            var p1y = (p0y + p2y) * .5 + (ddx / dist) * bend;
            var tt = Math.max(0, now - t0), u = Math.max(0, Math.min(1, tt / D));
            // мягкий ненулевой старт: плашка трогается сразу с первого кадра и сама вытягивается в комету
            var e = .14 * u + .86 * Math.pow(u, 1.85), ie = 1 - e;
            var cx = u < 1 ? (ie * ie * p0x + 2 * ie * e * p1x + e * e * p2x) : p2x;
            var cy = u < 1 ? (ie * ie * p0y + 2 * ie * e * p1y + e * e * p2y) : p2y;
            var vx = 2 * ie * (p1x - p0x) + 2 * e * (p2x - p1x);
            var vy = 2 * ie * (p1y - p0y) + 2 * e * (p2y - p1y);
            if (u < 1) lastAng = Math.atan2(vy, vx);
            if (tt > 0) hist.push({ x: cx, y: cy, t: now });
            while (hist.length > 2 && hist[0].t < now - 280) hist.shift();
            // локальные координаты головы относительно #cartTab; не срабатываем раньше u >= 0.42, чтобы на ноутбуках
            // (где #cartTab рядом с .dfcart) плашка сначала успела зримо превратиться в каплю, а не исчезла в 1-м кадре
            var relX = cx - offX, relY = cy - offY;
            var clX = Math.max(0, Math.min(tw, relX)), clY = Math.max(0, Math.min(th, relY));
            if (!absorbed && ((u >= .42 && Math.hypot(relX - clX, relY - clY) <= 12) || u >= .82)) {
                absorbed = true;
                uHit = Math.min(.9, u);
                // только в момент касания #cartTab переносим хвост в .dcart-fly (z-index:0 внутри #cartTab),
                // чтобы белая цена #cartLabel оставалась строго поверх — переключение в одном paint-кадре, без шва
                fly = document.createElement('span');
                fly.className = 'dcart-fly is-in';
                fly.setAttribute('aria-hidden', 'true');
                fly.innerHTML = '<svg class="dfcart__svg" viewBox="-260 -260 578 578" aria-hidden="true"><path class="dfcart__p"/></svg>';
                flyPath = fly.querySelector('.dfcart__p');
                ct.insertBefore(fly, ct.firstChild);
                homeFloatFly = fly;
                el.hidden = true;
                el.classList.remove('is-on', 'is-morphing');
                homeCartWaterImpact(ct, clX, clY, vx, vy);
                homeCartSplash(ct, clX, clY, vx, vy);
            }
            var inP = absorbed ? Math.max(0, Math.min(1, (tt / D - uHit) / Math.max(.08, 1 - uHit + DRAIN / D))) : 0;
            var sc = !absorbed ? 1.0 : Math.max(.22, 1.0 - Math.pow(inP, 1.1) * .78);
            var activePath = absorbed ? flyPath : elPath;
            if (absorbed && fly) {
                fly.style.left = (relX - 29).toFixed(1) + 'px';
                fly.style.top = (relY - 29).toFixed(1) + 'px';
            } else {
                el.style.left = (cx - 29).toFixed(1) + 'px';
                el.style.top = (cy - 29).toFixed(1) + 'px';
            }
            homeDropStringRender(activePath, hist, cx, cy, now, tailMs, tailMax, 29 * sc, lastAng, ph, pull0, 29 * sc * (1 - inP), u);
            if (!absorbed) {
                if (bag) bag.style.opacity = String(Math.max(0, 1 - u * 4.2));
            } else if (flyPath) {
                flyPath.style.strokeOpacity = String(Math.max(0, 1 - inP * 2.4));
            }
            if (tt < D + DRAIN) {
                homeFloatRaf = requestAnimationFrame(step);
            } else {
                homeFloatRaf = 0;
                homeFloatOn = false;
                homeFloatDocking = false;
                homeFloatResetStyle();
            }
        });
    }
    function homeFloatShow(mode) {
        if (!homeCanFloat() || !homeCartHidden()) return null;
        var el = homeFloatEnsure(), wasOn = homeFloatOn, wasDocking = homeFloatDocking;
        if (wasDocking) {
            homeFloatDocking = false;
            if (homeFloatRaf) { cancelAnimationFrame(homeFloatRaf); homeFloatRaf = 0; }
        }
        homeFloatOn = true;
        el.hidden = false;
        el.classList.remove('is-morphing');
        el.classList.add('is-on');
        if (!wasOn || wasDocking) homeFloatResetStyle();
        if (!wasOn) {
            var inn = el.querySelector('.dfcart__in');
            if (inn) inn.getAnimations().forEach(function (a) { a.cancel(); });
            homeFloatPaint(homeFloatLast.n, homeFloatLast.sum, false, true);
            if (!fxOff() && inn && inn.animate) {
                if (mode === 'fade') {
                    inn.animate([
                        { transform: 'translateX(18px) scale(.86)', opacity: 0 },
                        { transform: 'translateX(0) scale(1)', opacity: 1 }
                    ], { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' });
                } else {
                    inn.animate([
                        { transform: 'scale(.32) translateY(-8px)', opacity: 0 },
                        { transform: 'scale(1.08) translateY(0)', opacity: 1, offset: .62 },
                        { transform: 'scale(1) translateY(0)', opacity: 1 }
                    ], { duration: 380, easing: 'cubic-bezier(.22, 1.15, .36, 1)' });
                }
            }
        }
        return el.querySelector('.dfcart__bag');
    }
    function homeFloatScroll() {
        if (!homeCanFloat()) { if (homeFloatOn) homeFloatHide(true); return; }
        var hs = document.getElementById('s-home'), ct = document.getElementById('cartTab');
        if (!hs || !ct) return;
        var ctTop = homeCartTop();
        var n = A.cartCount ? A.cartCount() : homeFloatLast.n;
        // листаем вниз, а в корзине уже есть товары — плавно показываем кружок справа фейд-ином
        if (!homeFloatOn) {
            if (n > 0 && hs.scrollTop > 115 && ctTop < -44) {
                homeFloatLast.n = n;
                homeFloatShow('fade');
            }
            return;
        }
        if (homeFloatDocking || !homeFloatEl) return;
        // подкатываем вверх: как только #cartTab выехала целиком (ctTop ≥ 2 px), капля срывается и естественно врезается в неё
        if (ctTop >= 2 || hs.scrollTop <= 69) {
            homeFloatLaunchMagnet(ct);
            return;
        }
        if (ctTop > -135) {
            var pull = Math.max(0, Math.min(1, (ctTop + 135) / 137));
            var e = Math.pow(pull, 1.12);
            var cr = ct.getBoundingClientRect(), ar = app.getBoundingClientRect();
            var baseCx = ar.width - 24 - 29, baseCy = 22 + 29;
            // тянемся к ближайшей части #cartTab от реального положения кружка
            var tcx = Math.max(cr.left - ar.left + 20, Math.min(cr.right - ar.left - 16, baseCx));
            var tcy = Math.max(cr.top - ar.top + 12, Math.min(cr.bottom - ar.top - 8, baseCy));
            var dx = tcx - baseCx, dy = tcy - baseCy, dist = Math.hypot(dx, dy) || 1;
            var move = Math.min(18, Math.max(0, (dist - 80) * .12)) * e;
            homeFloatEl.style.transform = move > .2 ? 'translate(' + (dx / dist * move).toFixed(1) + 'px,' + (dy / dist * move).toFixed(1) + 'px)' : '';
            homeDropSt.target = e;
            homeDropSt.ang = Math.atan2(dy, dx);
            homeDropWake();
        } else {
            homeFloatEl.style.transform = '';
            homeDropSt.target = 0;
        }
    }
    var homeScrEl = document.getElementById('s-home');
    if (homeScrEl) homeScrEl.addEventListener('scroll', homeFloatScroll, { passive: true });
    window.addEventListener('resize', function () { if (homeFloatOn) homeFloatScroll(); });

    function deskCartSync(n, sum, dir, delay) {
        if (dir > 0 && n > 0 && homeCanFloat() && homeCartHidden() && !homeFloatOn) homeFloatShow('pop');
        var run = function () {
            homeFloatLast = { n: n, sum: sum || '' };
            if (n <= 0 && homeFloatOn) { homeFloatPaint(0, '', false, false); homeFloatHide(false); }
            else if (homeFloatEl) homeFloatPaint(n, sum, dir > 0, false);
            var btn = document.querySelector('#s-rest .drnav-cart__btn');
            if (!btn || !btn.isConnected) return;
            var cnt = btn.querySelector('.drnav-cart__n'), sm = btn.querySelector('.drnav-cart__sum'), barBag = btn.querySelector('.drnav-cart__bag > .bag');
            btn.classList.toggle('has-sum', n > 0);
            if (cnt) {
                cnt.hidden = !n;
                cnt.textContent = String(n);
                if (n > 0 && dir > 0 && !fxOff() && cnt.animate) cnt.animate([{ scale: .45 }, { scale: 1.24, offset: .55 }, { scale: 1 }], { duration: 380, easing: 'cubic-bezier(.22, 1.2, .36, 1)' });
            }
            if (sm) sm.textContent = n > 0 && sum ? sum : 'Корзина';
            deskBagSync(barBag, n, false);
            if (dir > 0 && n > 0 && !fxOff() && btn.animate && btn.closest('.drnav-bar.is-on')) {
                btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .35 }, { transform: 'scale(.98)', offset: .72 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' });
            }
        };
        if (delay) setTimeout(run, delay); else run();
    }
    function deskCartBag() {
        if (deskOn() && S.stack.indexOf('rest') >= 0) {
            var stuck = document.querySelector('#s-rest .drnav-bar.is-on .drnav-cart__bag');
            if (stuck) return stuck;
        }
        if (homeCanFloat() && homeCartHidden()) {
            var fb = homeFloatShow('pop');
            if (fb) return fb;
        }
        return document.getElementById('cartBag');
    }
    /* 28.11: десктопная поддержка (#s-chat) — двухколоночное окно: слева телефоны МТС/А1 (как на clever.by),
       форма обратного звонка и время работы; справа живой чат с поддержкой; крестик закрытия — справа сверху */
    function byPhoneDigits(raw) {
        var d = String(raw || '').replace(/\D/g, '');
        if (d.indexOf('375') === 0) d = d.slice(3);
        else if (d.indexOf('80') === 0 && d.length > 2) d = d.slice(2);
        return d.slice(0, 9);
    }
    function fmtByPhone(raw, prev) {
        var digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (prev && raw.length < prev.length && digits.length <= 3 && ('375'.indexOf(digits) === 0)) return '';
        var d = byPhoneDigits(raw);
        if (!d) return '+375 ';
        var out = '+375 (' + d.slice(0, 2);
        if (d.length > 2) out += ') ' + d.slice(2, 5);
        if (d.length > 5) out += '-' + d.slice(5, 7);
        if (d.length > 7) out += '-' + d.slice(7, 9);
        return out;
    }
    // 28.11: дискретизация iOS smooth-corner контура с 4 разными радиусами [лв, пв, пн, лн] и внешними нормалями — для «желе» баллонов чата
    function dcSqPts4(W, H, rr) {
        var bud = Math.min(W, H) / 2;
        var kTL = dcSqCorner(rr[0], bud), kTR = dcSqCorner(rr[1], bud), kBR = dcSqCorner(rr[2], bud), kBL = dcSqCorner(rr[3], bud);
        var pts = [], push = function (x, y, nx, ny) { var l = Math.hypot(nx, ny) || 1; pts.push([x, y, ny / l, nx / l]); };
        var cubic = function (x0, y0, x1, y1, x2, y2, x3, y3, n, skipLast) {
            var lim = skipLast ? n - 1 : n;
            for (var i = 1; i <= lim; i++) {
                var t = i / n, it = 1 - t;
                var x = it * it * it * x0 + 3 * it * it * t * x1 + 3 * it * t * t * x2 + t * t * t * x3;
                var y = it * it * it * y0 + 3 * it * it * t * y1 + 3 * it * t * t * y2 + t * t * t * y3;
                var tx = 3 * it * it * (x1 - x0) + 6 * it * t * (x2 - x1) + 3 * t * t * (x3 - x2);
                var ty = 3 * it * it * (y1 - y0) + 6 * it * t * (y2 - y1) + 3 * t * t * (y3 - y2);
                push(x, y, ty, -tx);
            }
        };
        var arcSeg = function (cx, cy, r, a0, a1, n) {
            for (var i = 1; i <= n; i++) {
                var a = a0 + (a1 - a0) * i / n;
                push(cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a));
            }
        };
        var nb = 4, na = 4, i;
        var eT = Math.max(0, W - kTL.p - kTR.p), nT = Math.max(2, Math.round(eT / 6));
        for (i = 0; i <= nT; i++) push(kTL.p + eT * i / nT, 0, 0, -1);
        var tx = W - kTR.p, ty = 0, aR = kTR.be * Math.PI / 180;
        cubic(tx, ty, tx + kTR.a, ty, tx + kTR.a + kTR.b, ty, tx + kTR.a + kTR.b + kTR.c, ty + kTR.d, nb);
        arcSeg(tx + kTR.a + kTR.b + kTR.c - kTR.r * Math.sin(aR), ty + kTR.d + kTR.r * Math.cos(aR), kTR.r, -Math.PI / 2 + aR, -aR, na);
        var trx2 = tx + kTR.a + kTR.b + kTR.c + kTR.L, try2 = ty + kTR.d + kTR.L;
        cubic(trx2, try2, trx2 + kTR.d, try2 + kTR.c, trx2 + kTR.d, try2 + kTR.b + kTR.c, W, kTR.p, nb);
        var eR = Math.max(0, H - kTR.p - kBR.p), nR = Math.max(1, Math.round(eR / 6));
        for (i = 1; i <= nR; i++) push(W, kTR.p + eR * i / nR, 1, 0);
        var brx = W, bry = H - kBR.p; aR = kBR.be * Math.PI / 180;
        cubic(brx, bry, brx, bry + kBR.a, brx, bry + kBR.a + kBR.b, brx - kBR.d, bry + kBR.a + kBR.b + kBR.c, nb);
        arcSeg(brx - kBR.d - kBR.r * Math.cos(aR), bry + kBR.a + kBR.b + kBR.c - kBR.r * Math.sin(aR), kBR.r, aR, Math.PI / 2 - aR, na);
        var brx2 = brx - kBR.d - kBR.L, bry2 = bry + kBR.a + kBR.b + kBR.c + kBR.L;
        cubic(brx2, bry2, brx2 - kBR.c, bry2 + kBR.d, brx2 - (kBR.b + kBR.c), bry2 + kBR.d, W - kBR.p, H, nb);
        var eB = Math.max(0, W - kBR.p - kBL.p), nB = Math.max(2, Math.round(eB / 6));
        for (i = 1; i <= nB; i++) push(W - kBR.p - eB * i / nB, H, 0, 1);
        var blx = kBL.p, bly = H; aR = kBL.be * Math.PI / 180;
        cubic(blx, bly, blx - kBL.a, bly, blx - (kBL.a + kBL.b), bly, blx - (kBL.a + kBL.b + kBL.c), bly - kBL.d, nb);
        arcSeg(blx - (kBL.a + kBL.b + kBL.c) + kBL.r * Math.sin(aR), bly - kBL.d - kBL.r * Math.cos(aR), kBL.r, Math.PI / 2 + aR, Math.PI - aR, na);
        var blx2 = blx - (kBL.a + kBL.b + kBL.c) - kBL.L, bly2 = bly - kBL.d - kBL.L;
        cubic(blx2, bly2, blx2 - kBL.d, bly2 - kBL.c, blx2 - kBL.d, bly2 - (kBL.b + kBL.c), 0, H - kBL.p, nb);
        var eL = Math.max(0, H - kBL.p - kTL.p), nL = Math.max(1, Math.round(eL / 6));
        for (i = 1; i <= nL; i++) push(0, H - kBL.p - eL * i / nL, -1, 0);
        var tlx = 0, tly = kTL.p; aR = kTL.be * Math.PI / 180;
        cubic(tlx, tly, tlx, tly - kTL.a, tlx, tly - (kTL.a + kTL.b), tlx + kTL.d, tly - (kTL.a + kTL.b + kTL.c), nb);
        arcSeg(tlx + kTL.d + kTL.r * Math.cos(aR), tly - (kTL.a + kTL.b + kTL.c) + kTL.r * Math.sin(aR), kTL.r, Math.PI + aR, 1.5 * Math.PI - aR, na);
        var tlx2 = tlx + kTL.d + kTL.L, tly2 = tly - (kTL.a + kTL.b + kTL.c) - kTL.L;
        cubic(tlx2, tly2, tlx2 + kTL.c, tly2 - kTL.d, tlx2 + (kTL.b + kTL.c), tly2 - kTL.d, kTL.p, 0, nb, true);
        return pts;
    }
    // упругое колыхание новой реплики чата «как желе»: объёмное сжатие-растяжение + покачивание верха + мягкая кривизна граней
    function msgJelly(el) {
        if (!el || !el.isConnected || fxOff() || el._dJly) return;
        var W = el.offsetWidth, H = el.offsetHeight;
        if (W < 12 || H < 12) return;
        var isTyping = el.classList.contains('msg--typing'), isMe = el.classList.contains('msg--me');
        var rr = isTyping ? [15, 15, 15, 6] : isMe ? [18, 18, 6, 18] : [18, 18, 18, 6];
        var pts = dcSqPts4(W, H, rr);
        var PAD = 20, DUR = 1280, ax = isMe ? W : 0, ay = H, dir = isMe ? -1 : 1;
        var bg = document.createElement('span');
        bg.className = 'dmsg-bg';
        bg.setAttribute('aria-hidden', 'true');
        el.insertBefore(bg, el.firstChild);
        el.classList.add('is-jelly');
        var t0 = performance.now();
        var ampY = Math.min(9.5, H * .145) * (isTyping ? .72 : 1);
        var ampX = Math.min(8.2, W * .062) * (isTyping ? .75 : 1);
        var ampSway = dir * Math.min(9.2, W * .052 + 3.2) * (isTyping ? .62 : 1);
        var ampBY = Math.min(4.4, H * .072) * (isTyping ? .75 : 1);
        var ampBX = Math.min(3.8, W * .034) * (isTyping ? .75 : 1);
        var st = el._dJly = { raf: 0 };
        var stop = function () {
            cancelAnimationFrame(st.raf); st.raf = 0; el._dJly = null;
            el.classList.remove('is-jelly');
            el.style.opacity = '';
            el.style.transform = '';
            if (bg.parentNode) bg.remove();
        };
        var frame = function (now) {
            if (!el.isConnected || !bg.isConnected) { stop(); return; }
            var t = Math.max(0, now - t0);
            if (t >= DUR) { stop(); return; }
            var tail = 1 - dcSS((t - 920) / 360);
            var pop = 1 - .19 * Math.exp(-t / 52) * Math.cos(t * .024);
            var sq = Math.exp(-t / 380) * Math.sin(2 * Math.PI * 2.55 * t / 1000 - .3) * tail;
            var sw = ampSway * Math.exp(-t / 420) * Math.sin(2 * Math.PI * 1.95 * t / 1000 - .75) * tail;
            var bl = Math.exp(-t / 330) * Math.sin(2 * Math.PI * 3.25 * t / 1000 - .42) * tail;
            var sy = 1 + (ampY / (H * .5)) * sq;
            var sx = 1 - (ampX / (W * .5)) * sq;
            var bY = ampBY * bl, bX = ampBX * bl;
            var cp = '', j, p, u, v, px, py, x, y;
            for (j = 0; j < pts.length; j++) {
                p = pts[j];
                u = p[0] / W; v = p[1] / H;
                // 1) выход из уголка хвостика (pop) + объёмное сжатие-растяжение желе вокруг центра
                px = ax + (p[0] - ax) * pop;
                py = ay + (p[1] - ay) * pop;
                x = W * .5 + (px - W * .5) * sx;
                y = H * .5 + (py - H * .5) * sy;
                // 2) упругое покачивание вершины (низ держится, верх колеблется как желе)
                x += sw * Math.pow(1 - v, 1.25);
                // 3) мягкая подушкообразная кривизна граней (объёмная противофаза по X и Y)
                y += p[2] * bY * Math.sin(Math.PI * u);
                x -= p[3] * bX * Math.sin(Math.PI * v);
                // безопасный коридор внутри запасного поля PAD
                x = Math.max(-PAD + 1, Math.min(W + PAD - 1, x));
                y = Math.max(-PAD + 1, Math.min(H + PAD - 1, y));
                cp += (j ? 'L' : 'M') + (x + PAD).toFixed(1) + ' ' + (y + PAD).toFixed(1);
            }
            bg.style.webkitClipPath = bg.style.clipPath = 'path("' + cp + 'Z")';
            var op = .15 + .85 * Math.min(1, t / 55);
            var lift = 7 * Math.exp(-t / 70) * Math.cos(t * .021) * tail;
            el.style.opacity = op < .999 ? op.toFixed(3) : '';
            el.style.transform = Math.abs(lift) > .08 ? 'translateY(' + lift.toFixed(2) + 'px)' : '';
            st.raf = requestAnimationFrame(frame);
        };
        frame(t0);
    }
    function deskSupportMount() {
        var scr = document.getElementById('s-chat');
        if (!scr || !deskOn() || S.stack.indexOf('chat') < 0) return;
        if (scr.querySelector('.dsup')) return;
        var bar = scr.querySelector(':scope > .bar');
        var chatScroll = document.getElementById('chatScroll');
        var chatForm = document.getElementById('chatForm');
        if (!chatScroll || !chatForm) return;
        var avaSvg = bar ? bar.querySelector('.ophead svg') : null;
        if (bar) bar.remove();

        var COPY_IC = '<svg class="dsup__copy-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"/></svg>';
        var OK_IC = '<svg class="dsup__ok-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        var prePhone = (S.auth && S.me && S.me.phone) ? fmtByPhone(S.me.phone) : '';

        var wrap = document.createElement('div');
        wrap.className = 'dsup';

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'dsup__close';
        closeBtn.dataset.act = 'back';
        closeBtn.setAttribute('aria-label', 'Закрыть');
        closeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
        wrap.appendChild(closeBtn);

        var side = document.createElement('aside');
        side.className = 'dsup__side';
        side.innerHTML =
            '<div class="dsup__head">' +
                '<h2 class="dsup__title">Служба поддержки</h2>' +
                '<p class="dsup__sub">Поможем с заказом, доставкой или оплатой</p>' +
            '</div>' +
            '<div class="dsup__phones">' +
                '<div class="dsup__pwrap">' +
                    '<div class="dsup__prow">' +
                        '<a class="dsup__phone" href="tel:+375295550505">' +
                            '<span class="dsup__op dsup__op--mts" aria-hidden="true"></span>' +
                            '<span class="dsup__num" translate="no">+375 (29) 555-05-05</span>' +
                        '</a>' +
                        '<button type="button" class="dsup__copy" data-copy="+375 (29) 555-05-05" aria-label="Скопировать номер">' + COPY_IC + OK_IC + '</button>' +
                    '</div>' +
                    '<span class="dsup__copied" aria-live="polite">Скопировано</span>' +
                '</div>' +
                '<div class="dsup__pwrap">' +
                    '<div class="dsup__prow">' +
                        '<a class="dsup__phone" href="tel:+375445550505">' +
                            '<span class="dsup__op dsup__op--a1" aria-hidden="true"></span>' +
                            '<span class="dsup__num" translate="no">+375 (44) 555-05-05</span>' +
                        '</a>' +
                        '<button type="button" class="dsup__copy" data-copy="+375 (44) 555-05-05" aria-label="Скопировать номер">' + COPY_IC + OK_IC + '</button>' +
                    '</div>' +
                    '<span class="dsup__copied" aria-live="polite">Скопировано</span>' +
                '</div>' +
            '</div>' +
            '<div class="dsup__cb" id="dsupCb">' +
                '<p class="dsup__cb-h" id="dsupCbTitle">Перезвоним за 2 минуты</p>' +
                '<form class="dsup__cb-form" id="dsupCbForm" novalidate>' +
                    '<div class="dsup__cb-field"><input class="dsup__cb-in" id="dsupCbPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+375 (29) 123-45-67" aria-label="Ваш номер телефона" value="' + esc(prePhone) + '"></div>' +
                    '<button type="submit" class="dsup__cb-btn">Жду звонка</button>' +
                '</form>' +
                '<div class="dsup__cb-ok" id="dsupCbOk" hidden>' +
                    '<div class="dsup__cb-okrow">' +
                        '<span class="dsup__cb-badge" aria-hidden="true">' + OK_IC + '</span>' +
                        '<div class="dsup__cb-okt">' +
                            '<b>Заявка принята</b>' +
                            '<span class="dsup__cb-okp">Перезвоним в течение 2 минут</span>' +
                            '<span class="dsup__cb-okn" id="dsupCbSent" translate="no"></span>' +
                        '</div>' +
                    '</div>' +
                    '<button type="button" class="dsup__cb-again" id="dsupCbAgain">Указать другой номер</button>' +
                '</div>' +
            '</div>' +
            '<div class="dsup__sched">' +
                '<div class="dsup__sched-top">' +
                    '<span class="dsup__sched-h">Время работы</span>' +
                    '<span class="dsup__online"><i aria-hidden="true"></i><span>На связи</span></span>' +
                '</div>' +
                '<div class="dsup__sched-row">' +
                    '<span class="dsup__sched-days">Пн–Вс</span>' +
                    '<span class="dsup__sched-time" translate="no">09:00 – 01:00</span>' +
                '</div>' +
                '<p class="dsup__sched-note">Заказы и предзаказы на сайте и в мобильном приложении принимаются круглосуточно</p>' +
            '</div>';

        var chatCol = document.createElement('div');
        chatCol.className = 'dsup__chat';
        var chead = document.createElement('div');
        chead.className = 'dsup__chead';
        chead.innerHTML =
            '<span class="dsup__ava" aria-hidden="true"><i class="dsup__dot"></i></span>' +
            '<div class="dsup__ctxt">' +
                '<b class="dsup__cname">Чат с поддержкой</b>' +
                '<small class="dsup__csub">Оля · отвечаем за 2 мин</small>' +
            '</div>';
        if (avaSvg) chead.querySelector('.dsup__ava').insertBefore(avaSvg, chead.querySelector('.dsup__dot'));
        var chatIn = chatForm.querySelector('#chatInput');
        if (chatIn && !chatIn.closest('.dsup__inwrap')) {
            var inWrap = document.createElement('div');
            inWrap.className = 'dsup__inwrap';
            chatIn.parentNode.insertBefore(inWrap, chatIn);
            inWrap.appendChild(chatIn);
        }
        chatCol.appendChild(chead);
        chatCol.appendChild(chatScroll);
        chatCol.appendChild(chatForm);

        wrap.appendChild(side);
        wrap.appendChild(chatCol);
        scr.appendChild(wrap);

        // 28.11: желеобразное колыхание контура новых реплик в чате (тот же 60% iOS smooth-corner контур, что и у волны корзины)
        var chatBox = document.getElementById('chatBox');
        if (chatBox && window.MutationObserver && !chatBox._dJellyObs) {
            chatBox._dJellyObs = new MutationObserver(function (ms) {
                if (!deskOn() || fxOff()) return;
                ms.forEach(function (m) {
                    m.addedNodes.forEach(function (n) {
                        if (n.nodeType === 1 && n.classList && n.classList.contains('msg')) msgJelly(n);
                    });
                });
            });
            chatBox._dJellyObs.observe(chatBox, { childList: true });
        }

        // Копирование телефона
        side.addEventListener('click', function (e) {
            var btn = e.target.closest('.dsup__copy');
            if (!btn) return;
            var row = btn.closest('.dsup__pwrap');
            var val = btn.dataset.copy || '';
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(val).catch(function () {});
            }
            if (row) {
                row.classList.add('is-copied');
                clearTimeout(row._ct);
                row._ct = setTimeout(function () { row.classList.remove('is-copied'); }, 1800);
            }
        });

        // Форма обратного звонка
        var cbBox = side.querySelector('#dsupCb');
        var cbTitle = side.querySelector('#dsupCbTitle');
        var cbForm = side.querySelector('#dsupCbForm');
        var cbPhone = side.querySelector('#dsupCbPhone');
        var cbOk = side.querySelector('#dsupCbOk');
        var cbSent = side.querySelector('#dsupCbSent');
        var cbAgain = side.querySelector('#dsupCbAgain');
        var prevVal = cbPhone.value;

        function cbClearErr() {
            if (!cbBox.classList.contains('is-err')) return;
            cbBox.classList.remove('is-err');
            cbTitle.textContent = 'Перезвоним за 2 минуты';
        }
        cbPhone.addEventListener('focus', function () {
            if (!cbPhone.value) { cbPhone.value = '+375 '; prevVal = cbPhone.value; }
        });
        cbPhone.addEventListener('blur', function () {
            if (cbPhone.value.trim() === '+375') { cbPhone.value = ''; prevVal = ''; }
        });
        cbPhone.addEventListener('input', function () {
            var next = fmtByPhone(cbPhone.value, prevVal);
            cbPhone.value = next;
            prevVal = next;
            cbClearErr();
        });
        cbForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var d = byPhoneDigits(cbPhone.value);
            if (d.length < 9) {
                cbBox.classList.add('is-err');
                cbTitle.textContent = 'Введите номер телефона';
                var cbField = cbPhone.closest('.dsup__cb-field') || cbPhone;
                if (!fxOff() && cbField.animate) {
                    cbField.animate([
                        { transform: 'translateX(0)' }, { transform: 'translateX(-6px)' },
                        { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' },
                        { transform: 'translateX(0)' }
                    ], { duration: 320, easing: 'ease-out' });
                }
                cbPhone.focus();
                return;
            }
            var formatted = fmtByPhone(d);
            cbPhone.value = formatted; prevVal = formatted;
            cbClearErr();
            cbSent.textContent = formatted;
            cbForm.hidden = true;
            cbTitle.hidden = true;
            cbOk.hidden = false;
            if (!fxOff() && cbOk.animate) {
                cbOk.animate([
                    { opacity: 0, transform: 'translateY(8px) scale(.97)' },
                    { opacity: 1, transform: 'none' }
                ], { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' });
            }
        });
        cbAgain.addEventListener('click', function () {
            cbOk.hidden = true;
            cbTitle.hidden = false;
            cbForm.hidden = false;
            if (!fxOff() && cbForm.animate) {
                cbForm.animate([
                    { opacity: 0, transform: 'translateY(6px)' },
                    { opacity: 1, transform: 'none' }
                ], { duration: 240, easing: 'cubic-bezier(.22, 1, .36, 1)' });
            }
            cbPhone.focus();
            try { cbPhone.select(); } catch (er) {}
        });

        requestAnimationFrame(function () {
            if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight;
        });
    }

    /* 28.11: профиль (#s-profile) на десктопе — центрированное модальное окно (как корзина и заказы)
       с липкой стеклянной шапкой, заголовком «Профиль» слева и круглым крестиком справа */
    function deskProfileMount() {
        var scr = document.getElementById('s-profile');
        if (!scr || !deskOn() || S.stack.indexOf('profile') < 0) return;
        var bar = scr.querySelector(':scope > .dprof__bar');
        var sc = document.getElementById('profileScroll');
        var tTxt = A.tr ? A.tr('Профиль') : 'Профиль';
        var cTxt = A.tr ? A.tr('Закрыть') : 'Закрыть';
        if (!bar) {
            bar = document.createElement('div');
            bar.className = 'dh dprof__bar';
            bar.innerHTML =
                '<h2 class="dprof__title">' + esc(tTxt) + '</h2>' +
                '<button type="button" class="dprof__close" data-act="back" aria-label="' + esc(cTxt) + '">' +
                    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>' +
                '</button>';
            var ttl = bar.querySelector('.dprof__title');
            if (ttl && ttl.firstChild) { ttl.firstChild._ru = 'Профиль'; ttl.firstChild._tv = ttl.firstChild.nodeValue; }
            var cls = bar.querySelector('.dprof__close');
            if (cls) { cls._ra = { 'aria-label': 'Закрыть' }; cls._ta = { 'aria-label': cTxt }; }
            scr.insertBefore(bar, scr.firstChild);
            if (sc && !sc._dprofSc) {
                sc._dprofSc = true;
                sc.addEventListener('scroll', function () {
                    var b = scr.querySelector(':scope > .dprof__bar');
                    if (b) b.classList.toggle('is-over', sc.scrollTop > 4);
                }, { passive: true });
            }
        }
        if (sc) bar.classList.toggle('is-over', sc.scrollTop > 4);
    }

    /* 28.11: избранное (#s-fav) на десктопе — такое же модальное окно поверх профиля со стрелкой назад и крупным заголовком */
    function deskFavMount() {
        var scr = document.getElementById('s-fav');
        if (!scr || !deskOn() || S.stack.indexOf('fav') < 0) return;
        var bar = scr.querySelector(':scope > .dfav__bar');
        var sc = document.getElementById('favScroll');
        var tTxt = A.tr ? A.tr('Избранное') : 'Избранное';
        var bTxt = A.tr ? A.tr('Назад') : 'Назад';
        if (!bar) {
            bar = document.createElement('div');
            bar.className = 'dh dfav__bar';
            bar.innerHTML =
                '<button type="button" class="ibtn dfav__back" data-act="back" aria-label="' + esc(bTxt) + '">' + ic('i-back') + '</button>' +
                '<h2 class="dfav__title">' + esc(tTxt) + '</h2>';
            var ttl = bar.querySelector('.dfav__title');
            if (ttl && ttl.firstChild) { ttl.firstChild._ru = 'Избранное'; ttl.firstChild._tv = ttl.firstChild.nodeValue; }
            var bk = bar.querySelector('.dfav__back');
            if (bk) { bk._ra = { 'aria-label': 'Назад' }; bk._ta = { 'aria-label': bTxt }; }
            scr.insertBefore(bar, scr.firstChild);
            if (sc && !sc._dfavSc) {
                sc._dfavSc = true;
                sc.addEventListener('scroll', function () {
                    var b = scr.querySelector(':scope > .dfav__bar');
                    if (b) b.classList.toggle('is-over', sc.scrollTop > 4);
                }, { passive: true });
            }
        }
        if (sc) bar.classList.toggle('is-over', sc.scrollTop > 4);
    }
    // 28.11: на десктопе «Избранное» из профиля открывается модалкой поверх профиля; переход в ресторан из него — закрывает модалки
    app.addEventListener('click', function (e) {
        if (!deskOn()) return;
        var gf = e.target.closest('[data-act="go-fav"]');
        if (gf) {
            e.stopPropagation(); e.preventDefault();
            if (S.stack.indexOf('fav') < 0) pushScreen('fav');
            return;
        }
        var fr = e.target.closest('#s-fav [data-act="open-rest"]');
        if (fr && S.stack.indexOf('fav') >= 0) {
            e.stopPropagation(); e.preventDefault();
            var rid = fr.dataset.id;
            deskClose();
            if (rid) pushScreen('rest', rid);
        }
    }, true);

    function deskChrome() {
        if (!deskOn()) { homeFloatHide(true); deskAddrStop(); deskPlaceHead(); var tb = document.getElementById('tabbar'); if (tb) tb._dk = ''; if (askEl) hideAskAddr(true); if (mappEl) closeAppModal(true); if (app.dataset.dtop != null) { delete app.dataset.dtop; delete app.dataset.dpage; } return; }
        if ((S.tab === 'profile' || S.tab === 'fav') && A.setTab) {
            var want = S.tab;
            A.setTab('home');
            if (want === 'profile' && S.auth && S.stack.indexOf('profile') < 0) pushScreen('profile');
            else if (want === 'fav' && S.stack.indexOf('fav') < 0) pushScreen('fav');
            return;
        }
        if (askEl && (S.tab !== 'home' || S.stack.length || A.sheetKind())) hideAskAddr();
        var top = S.stack[S.stack.length - 1];
        app.dataset.dtop = deskKind(top);
        app.dataset.dpage = S.stack.indexOf('rest') >= 0 ? 'rest' : S.tab;
        // затемнение — прямо под первым экраном-панелью или окном: у экранов порядок слоёв — по глубине стопки (11, 12…)
        var k = 0; while (k < S.stack.length && deskKind(S.stack[k]) === 'page') k++;
        document.getElementById('dscrim').style.zIndex = String(10 + k);
        $$('.screen.dk-first').forEach(function (s) { if (s.id !== 's-' + S.stack[k]) s.classList.remove('dk-first'); });
        if (S.stack[k]) document.getElementById('s-' + S.stack[k]).classList.add('dk-first');
        deskPlaceHead(); deskHead(); deskCats(); deskRestMount(); deskRestScroll(); deskPop(); deskNavSync(); deskSupportMount(); deskProfileMount(); deskFavMount();
        homeCartRingSync(document.getElementById('cartTab'));
        homeFloatScroll();
    }
    // закрыть всё, что поверх страницы (панель корзины, окна): по затемнению и по Esc
    function deskClose() { var n = 0; while (/drawer|win/.test(deskKind(S.stack[S.stack.length - 1])) && n++ < 6) popScreen(); }
    // корзина в шапке: открыть панель справа; открыта — закрыть. Страница под ней остаётся
    function deskCartToggle() {
        if (S.stack.indexOf('cart') >= 0) { deskClose(); return; }
        deskClose(); pushScreen('cart');
    }
    document.addEventListener('keydown', function (e) {
        if (!deskOn() || e.isComposing) return;
        var ed = /^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '');
        if (e.key === 'Escape') {
            if (mappEl) { closeAppModal(); e.preventDefault(); }
            else if (askEl) { hideAskAddr(); e.preventDefault(); }
            else if (A.sheetKind()) { closeSheetNice(); e.preventDefault(); }
            else if (/drawer|win/.test(deskKind(S.stack[S.stack.length - 1]))) { popScreen(); e.preventDefault(); }
            else if (S.stack.length) { if (canHistBack()) history.back(); else popScreen(); e.preventDefault(); }
        } else if (e.key === '/' && !ed && !mappEl && !A.sheetKind() && !e.ctrlKey && !e.metaKey) { e.preventDefault(); document.getElementById('dSearch').click(); }
    });
    // 28.11: пока открыто модальное окно (корзина, оформление, профиль, избранное, мобильное приложение и т. д.), не даём колесу/трекпаду тянуть пустоту за край списка или крутить фон
    app.addEventListener('wheel', function (e) {
        if (!deskOn()) return;
        if (mappEl) { e.preventDefault(); return; }
        if (A.sheetKind() || !/win|drawer/.test(app.dataset.dtop || '')) return;
        if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
        var win = e.target && e.target.closest ? e.target.closest('.screen:is(:not(.is-tab):not(#s-rest), #s-profile, #s-fav).is-on') : null;
        var sc = win && e.target.closest ? e.target.closest('.scroll, .dsup__side') : null;
        if (!sc || !win.contains(sc)) { e.preventDefault(); return; }
        var max = sc.scrollHeight - sc.clientHeight;
        if (max <= 1 || (e.deltaY > 0 && sc.scrollTop >= max - 1) || (e.deltaY < 0 && sc.scrollTop <= 1)) e.preventDefault();
    }, { passive: false });
    /* 26.11: добавление из окна блюда на десктопе — кнопка мягко продавливается, комета летит прямо в корзину в шапке
       (без портала на краю окна, ныряния под затемнение и прорезания вуали), пакет ловит комету лёгким отскоком */
    function deskDishAdded(btn, q, from) {
        A.dishState().qty = 1; cntSet(document.getElementById('dqty'), 1); syncDish();
        if (!fxOff() && btn && btn.isConnected) {
            if (btn._addAn) { try { btn._addAn.cancel(); } catch (e) {} }
            btn._addAn = btn.animate(
                [{ scale: '.985' }, { scale: '.94', offset: .24, easing: 'cubic-bezier(.3, 0, .4, 1)' }, { scale: '1.018', offset: .66 }, { scale: '1' }],
                { duration: 460, easing: 'ease-out' }
            );
        }
        var bag = deskCartBag();
        if (fxOff() || !from || !bag) return;
        A.setFxTarget({ el: bag, kind: 'portal',
            land: function () {
                bag.animate([{ scale: 1 }, { scale: '1.12 .84', offset: .24 }, { scale: '.95 1.06', offset: .52 }, { scale: 1 }], { duration: 600, easing: 'ease-out' });
            } });
        var d = fxFly(from, q);
        if (!d) A.setFxTarget(null);
    }
    /* стрелки у горизонтальных лент (мышью ленту не протянуть): две общие кнопки встают по краям ленты под курсором */
    (function () {
        var cur = null, B = [-1, 1].map(function (d) {
            var b = document.createElement('button'); b.type = 'button'; b.className = 'hsnav'; b.setAttribute('aria-label', d < 0 ? 'Назад' : 'Вперёд');
            b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>';
            b.addEventListener('click', function (e) { e.stopPropagation(); if (cur) cur.scrollBy({ left: d * Math.max(200, cur.clientWidth * .8), behavior: 'smooth' }); });
            app.appendChild(b); return b;
        });
        function put() {
            if (!cur || !cur.isConnected || !deskOn()) { B[0].classList.remove('is-on'); B[1].classList.remove('is-on'); cur = null; return; }
            var r = cur.getBoundingClientRect(), a = app.getBoundingClientRect(), max = cur.scrollWidth - cur.clientWidth, sm = r.height < 190 || r.width < 520, hw = sm ? 18 : 22;
            var host = cur.closest('.sheet') ? 85 : cur.closest('.screen:not(.is-tab):not(#s-rest)') ? 26 : cur.closest('#s-rest') ? 11 : 2;
            var x0 = r.left - a.left, x1 = r.right - a.left, box = cur.closest('.sheet, .screen:not(.is-tab):not(#s-rest)');
            if (box) { var br = box.getBoundingClientRect(); x0 = Math.max(x0, br.left - a.left + hw + 8); x1 = Math.min(x1, br.right - a.left - hw - 8); }
            B.forEach(function (b) { b.classList.toggle('is-sm', sm); b.style.zIndex = host; b.style.top = (r.top - a.top + r.height / 2 - hw) + 'px'; });
            B[0].style.left = Math.max(8, x0 - hw) + 'px'; B[1].style.left = Math.min(a.width - hw * 2 - 8, x1 - hw) + 'px';
            B[0].classList.toggle('is-on', cur.scrollLeft > 4); B[1].classList.toggle('is-on', cur.scrollLeft < max - 4);
        }
        app.addEventListener('mouseover', function (e) {
            if (!deskOn() || e.target.closest('.hsnav') || document.documentElement.classList.contains('is-hdrag')) return;
            var h = e.target.closest('.hscroll:not(#promoRow):not(.pop-row):not(:has(.dcard)), .filters, .ri-tks, .cdays, .slots');
            if (h && h.scrollWidth - h.clientWidth < 8) h = null;
            if (h !== cur) { cur = h; put(); }
        });
        app.addEventListener('mouseleave', function () { cur = null; put(); });
        app.addEventListener('scroll', function () { if (cur) put(); }, true);
    })();

    /* 27.11: перетягивание мышкой лент «Акции», «Снова хочется», «Часто заказывают» и «Популярное» — как пальцем на смартфоне:
       1-к-1 за курсором, инерция после отпускания и мягкий довод к целой карточке, без случайного клика по карточке */
    (function () {
        var st = null, suppressUntil = 0;
        function stopAnim(el) {
            if (el && el._dragRaf) { cancelAnimationFrame(el._dragRaf); el._dragRaf = 0; }
        }
        function endDrag() {
            if (!st) return;
            var s = st; st = null;
            document.documentElement.classList.remove('is-hdrag');
            if (!s.dragged) { s.el.classList.remove('is-dragging'); return; }
            suppressUntil = performance.now() + 120;
            var el = s.el, max = Math.max(0, el.scrollWidth - el.clientWidth);
            // вычисляем скорость по последним ~90 мс
            var now = performance.now(), pts = s.pts, v = 0;
            for (var i = pts.length - 1; i >= 0; i--) {
                if (now - pts[i].t > 90) { pts = pts.slice(i); break; }
            }
            if (pts.length >= 2) {
                var a = pts[0], b = pts[pts.length - 1], dt = Math.max(8, b.t - a.t);
                if (now - b.t < 75) v = (a.x - b.x) / dt * 16;   // px за кадр 16 мс
            }
            v = Math.max(-60, Math.min(60, v));
            var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (el.children.length > 1) {
                var pitch = el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
                var proj = el.scrollLeft + (reduced ? 0 : v * 11);
                var target = pitch > 10 ? Math.round(proj / pitch) * pitch : proj;
                target = Math.max(0, Math.min(max, target));
                var start = el.scrollLeft, diff = target - start;
                if (reduced || Math.abs(diff) < 1) { el.scrollLeft = target; el.classList.remove('is-dragging'); return; }
                var t0 = performance.now(), dur = Math.min(420, Math.max(220, 200 + Math.abs(diff) * .35));
                (function step(t) {
                    var u = Math.min(1, (t - t0) / dur);
                    var e = 1 - Math.pow(1 - u, 3);
                    el.scrollLeft = start + diff * e;
                    if (u < 1) el._dragRaf = requestAnimationFrame(step);
                    else { el._dragRaf = 0; el.classList.remove('is-dragging'); }
                })(t0);
            } else {
                el.classList.remove('is-dragging');
            }
        }
        document.addEventListener('pointerdown', function (e) {
            if (!deskOn() || e.pointerType !== 'mouse' || e.button !== 0) return;
            var el = e.target.closest(DRAG_SEL);
            if (!el || el.scrollWidth - el.clientWidth <= 4) return;
            stopAnim(el);
            st = { el: el, x0: e.clientX, y0: e.clientY, s0: el.scrollLeft, dragged: false, pts: [{ x: e.clientX, t: performance.now() }] };
        }, true);
        window.addEventListener('pointermove', function (e) {
            if (!st) return;
            var dx = e.clientX - st.x0, dy = e.clientY - st.y0;
            if (!st.dragged) {
                if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
                if (Math.abs(dy) > Math.abs(dx) * 1.25) { st = null; return; }   // вертикальный жест — не мешаем
                st.dragged = true;
                st.el.classList.add('is-dragging');
                document.documentElement.classList.add('is-hdrag');
            }
            st.el.scrollLeft = st.s0 - dx;
            st.pts.push({ x: e.clientX, t: performance.now() });
            if (st.pts.length > 10) st.pts.shift();
        }, { passive: true });
        window.addEventListener('pointerup', endDrag, true);
        window.addEventListener('pointercancel', endDrag, true);
        window.addEventListener('blur', endDrag);
        document.addEventListener('dragstart', function (e) {
            if (deskOn() && e.target.closest && e.target.closest(DRAG_SEL)) e.preventDefault();
        }, true);
        document.addEventListener('click', function (e) {
            if (performance.now() < suppressUntil) { e.preventDefault(); e.stopPropagation(); }
        }, true);
    })();

    /* 26.11: карточка товара на десктопе — двухколоночное окно без прокрутки и без скруглений у фото:
       слева во всю высоту фото (с переключением кадров, если их несколько), справа — название, описание, КБЖУ,
       размер / 2×2 борт / добавки и закреплённый в правой колонке футер со степпером и кнопкой добавления */
    function deskDishFmt(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }
    function deskDishPhotos(stage) {
        var track = stage && stage.querySelector('.dph');
        var slides = track ? track.querySelectorAll('.dph__s') : null;
        if (!slides || slides.length < 2 || stage.querySelector('.ddish-pnav')) return;
        var dots = stage.querySelectorAll('.dph__dots i'), idx = 0, total = slides.length;
        var prev = document.createElement('button');
        prev.type = 'button'; prev.className = 'ddish-pnav ddish-pnav--prev'; prev.setAttribute('aria-label', 'Предыдущее фото');
        prev.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
        var next = document.createElement('button');
        next.type = 'button'; next.className = 'ddish-pnav ddish-pnav--next'; next.setAttribute('aria-label', 'Следующее фото');
        next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
        var go = function (k) {
            idx = (k + total) % total;
            track.style.transform = 'translateX(' + (-idx * 100) + '%)';
            dots.forEach(function (dot, i) { dot.classList.toggle('is-on', i === idx); });
        };
        prev.addEventListener('click', function (e) { e.stopPropagation(); go(idx - 1); });
        next.addEventListener('click', function (e) { e.stopPropagation(); go(idx + 1); });
        dots.forEach(function (dot, i) { dot.addEventListener('click', function (e) { e.stopPropagation(); go(i); }); });
        stage.appendChild(prev); stage.appendChild(next);
    }
    function deskDishSync() {
        var sh = document.getElementById('sheet');
        if (!sh || !deskOn() || A.sheetKind() !== 'dish') return;
        var ds = A.dishState && A.dishState(), d = ds && A.DISHES && A.DISHES[ds.id];
        if (!d) return;
        var pg = sh.querySelector('.dpg.is-cur') || sh;
        var body = pg.querySelector('.dish__body');
        if (!body) return;
        var adKeys = A.dishAddons ? A.dishAddons(ds.id) : [];
        var extKeys = A.dishExtras ? A.dishExtras(ds.id) : [];
        var exKeys = A.dishExcludes ? A.dishExcludes(ds.id) : [];
        var isRich = extKeys.length > 0 || exKeys.length > 0 || adKeys.length > 6;
        var nutr = A.dishNutr ? A.dishNutr(ds.id) : null;
        var sweet = ds.id === 'cinnabon' || ds.id === 'pancakes' || ds.id === 'syrniki' || ds.id === 'bliny' || ds.id === 'granola_bowl';
        sh.classList.toggle('is-dish-cfg', !!(d.pizza || (d.sizes && d.sizes.length > 1)));
        sh.classList.toggle('is-dish-add', !d.pizza && !(d.sizes && d.sizes.length > 1) && (adKeys.length > 0 || extKeys.length > 0 || exKeys.length > 0));
        sh.classList.toggle('is-dish-rich', !d.pizza && !(d.sizes && d.sizes.length > 1) && isRich);
        var first = !pg.querySelector('.ddish-grid');
        if (first) {
            var scr = pg.querySelector('.scroll'), stage = scr && scr.querySelector('.dish__stage'), foot = pg.querySelector('.sheet__foot.dfoot');
            if (scr && stage && body) {
                var grid = document.createElement('div'); grid.className = 'ddish-grid';
                var side = document.createElement('div'); side.className = 'ddish-side';
                grid.appendChild(stage);
                side.appendChild(body);
                if (foot) side.appendChild(foot);
                grid.appendChild(side);
                scr.parentNode.insertBefore(grid, scr);
                scr.remove();
                // убираем мобильную пустую распорку в конце .dish__body
                var last = body.lastElementChild;
                if (last && last.tagName === 'DIV' && !last.className && last.style.height) last.remove();
                // название заведения тонкой подписью над заголовком
                var r = ds.rest && A.rest ? A.rest(ds.rest) : null;
                var head = body.firstElementChild;
                if (r && head && !head.querySelector('.ddish-eyebrow')) {
                    var ey = document.createElement('div'); ey.className = 'ddish-eyebrow'; ey.textContent = r.name;
                    head.insertBefore(ey, head.firstChild);
                }
                // блок КБЖУ в плашке с переключателем «На 100 г / На порцию (На N шт)»:
                // учитывает размер, борт, добавки и количество позиций; полосы БЖУ всегда дают 100% в сумме
                if (nutr) {
                    var perUnit = d.ml ? 'На 100 мл' : 'На 100 г';
                    var nEl = document.createElement('div');
                    nEl.className = 'ddish-nutr';
                    nEl.dataset.mode = 'total';
                    nEl.innerHTML =
                        '<div class="ddish-nutr__top">' +
                            '<div class="ddish-nutr__info">' +
                                '<span class="ddish-nutr__title">Пищевая ценность</span>' +
                                '<span class="ddish-nutr__dot" aria-hidden="true">·</span>' +
                                '<b class="ddish-nutr__b ddish-nutr__kcal num"></b>' +
                                '<span class="ddish-nutr__wwrap"><span class="ddish-nutr__dot" aria-hidden="true">·</span><span class="ddish-nutr__w num"></span></span>' +
                            '</div>' +
                            '<div class="cseg ddish-nutr__seg" data-key="nutr" role="radiogroup" aria-label="Режим расчёта пищевой ценности" style="--n:2;--i:1">' +
                                '<span class="cseg__th" aria-hidden="true"></span>' +
                                '<button type="button" role="radio" class="ddish-nutr__tab" data-mode="100" aria-pressed="false" aria-checked="false">' + perUnit + '</button>' +
                                '<button type="button" role="radio" class="ddish-nutr__tab" data-mode="total" aria-pressed="true" aria-checked="true"><span class="ddish-nutr__t num">На порцию</span></button>' +
                            '</div>' +
                        '</div>' +
                        '<div class="ddish-nutr__cols">' +
                            '<div class="ddish-nutr__c is-p"><b class="num"></b><div class="ddish-nutr__lbl"><span>Белки</span><em class="ddish-nutr__pct num"></em></div><i class="ddish-nutr__track" aria-hidden="true"><b></b></i></div>' +
                            '<div class="ddish-nutr__c is-f"><b class="num"></b><div class="ddish-nutr__lbl"><span>Жиры</span><em class="ddish-nutr__pct num"></em></div><i class="ddish-nutr__track" aria-hidden="true"><b></b></i></div>' +
                            '<div class="ddish-nutr__c is-c"><b class="num"></b><div class="ddish-nutr__lbl"><span>Углеводы</span><em class="ddish-nutr__pct num"></em></div><i class="ddish-nutr__track" aria-hidden="true"><b></b></i></div>' +
                        '</div>';
                    var segBox = nEl.querySelector('.ddish-nutr__seg');
                    if (segBox) {
                        segBox.addEventListener('click', function (ev) {
                            var btn = ev.target.closest('.ddish-nutr__tab');
                            if (!btn || !btn.dataset.mode) return;
                            ev.stopPropagation();
                            var prev = nEl.dataset.mode === '100' ? 0 : 1;
                            var next = btn.dataset.mode === '100' ? 0 : 1;
                            if (prev === next) return;
                            // завершаем перекат текста на вкладке до копирования подписей в линзу
                            var tot = segBox.querySelector('.ddish-nutr__tab[data-mode="total"] .ddish-nutr__t');
                            if (tot && tot._dd) {
                                var fin = tot._dd.to;
                                tot._dd.a.forEach(function (a) { a.cancel(); });
                                clearTimeout(tot._dd.t);
                                tot._dd = null;
                                tot.textContent = fin;
                            }
                            nEl.dataset.mode = btn.dataset.mode;
                            segBox.style.setProperty('--i', next);
                            $$(':scope > button', segBox).forEach(function (b) {
                                var on = b.dataset.mode === nEl.dataset.mode;
                                b.setAttribute('aria-pressed', String(on));
                                b.setAttribute('aria-checked', String(on));
                            });
                            if (A.segPlay && A.segStart) A.segPlay(segBox, A.segStart(prev), next);
                            deskDishSync();
                        });
                    }
                    var descEl = body.querySelector('.dish__desc');
                    if (descEl && descEl.nextSibling) body.insertBefore(nEl, descEl.nextSibling);
                    else body.appendChild(nEl);
                }
                // размер — с общим заголовком секции, в ритм «Борта» и «Добавок»
                var szSeg = body.querySelector('.cseg[data-key="size"]');
                if (szSeg && !szSeg.parentElement.classList.contains('ddish-size')) {
                    var szWrap = document.createElement('div'); szWrap.className = 'ddish-size';
                    szWrap.innerHTML = '<h3>Размер</h3>';
                    szSeg.parentNode.insertBefore(szWrap, szSeg);
                    szWrap.appendChild(szSeg);
                }
                // борт — компактной сеткой 2×2 вместо длинного списка
                var opts = body.querySelector('.opts');
                if (opts && !opts.querySelector('.ddish-crust')) {
                    var cg = document.createElement('div'); cg.className = 'ddish-crust';
                    $$(':scope > .opt', opts).forEach(function (opt) {
                        var inp = opt.querySelector('input[type="radio"]');
                        var sm = opt.querySelector('small');
                        if (inp && inp.value === 'classic' && sm) sm.textContent = 'Базовый';
                        cg.appendChild(opt);
                    });
                    opts.appendChild(cg);
                }
                // вспомогательная разметка одной карточки добавки (без кнопки «+» до выбора)
                var mkAddonCard = function (k, hasPic, showW) {
                    var a = A.ADDONS[k]; if (!a) return '';
                    var ctl = '<span class="ddish-addon__ctl">' +
                        '<button type="button" class="ddish-addon__btn ddish-addon__dec" data-act="addon" data-id="' + k + '" data-d="-1" aria-label="Убрать порцию" tabindex="-1">' +
                            '<svg class="i" viewBox="0 0 24 24"><path d="M6 12h12"/></svg>' +
                        '</button>' +
                        '<span class="ddish-addon__q num" aria-live="polite">1</span>' +
                        '<button type="button" class="ddish-addon__btn ddish-addon__inc" data-act="addon" data-id="' + k + '" data-d="1" aria-label="Добавить порцию" tabindex="-1">' +
                            '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>' +
                        '</button>' +
                    '</span>';
                    var priceStr = '+' + A.moneyShort(a.add) + '\u00a0' + (A.BYN || '⃅');
                    if (hasPic) {
                        return '<div class="ddish-addon has-pic" data-id="' + k + '" data-qty="0">' +
                            '<button type="button" class="ddish-addon__hit" data-act="addon" data-id="' + k + '" data-d="1" aria-label="' + esc(a.name) + '"></button>' +
                            '<span class="ddish-addon__pic">' +
                                '<img src="img/addons/' + k + '.webp" alt="" loading="eager" decoding="async">' +
                            '</span>' +
                            '<span class="ddish-addon__body"><b class="ddish-addon__name">' + esc(a.name) + '</b></span>' +
                            '<span class="ddish-addon__foot">' +
                                '<small class="ddish-addon__price num">' + priceStr + '</small>' +
                                ctl +
                            '</span>' +
                        '</div>';
                    }
                    var hasW = showW && a.w && a.w >= 10;
                    var gLbl = A.tr ? A.tr('г') : 'г';
                    var wHtml = hasW ? '<span class="ddish-addon__sep" aria-hidden="true">\u00a0·\u00a0</span><span class="ddish-addon__w"><span class="ddish-addon__wn">' + a.w + '</span>\u00a0' + esc(gLbl) + '</span>' : '';
                    return '<div class="ddish-addon" data-id="' + k + '" data-qty="0"' + (hasW ? (' data-w="' + a.w + '"') : '') + '>' +
                        '<button type="button" class="ddish-addon__hit" data-act="addon" data-id="' + k + '" data-d="1" aria-label="' + esc(a.name) + '"></button>' +
                        '<span class="ddish-addon__txt"><b>' + esc(a.name) + '</b><small class="num"><span class="ddish-addon__p">' + priceStr + '</span>' + wHtml + '</small></span>' + ctl +
                    '</div>';
                };
                // 1) Дополнительно (например, «Удвоить соус, 50 г»)
                if (extKeys.length && A.ADDONS) {
                    var extBox = document.createElement('div'); extBox.className = 'ddish-extras';
                    extBox.innerHTML =
                        '<div class="ddish-addons__head"><h3>Дополнительно</h3></div>' +
                        '<div class="ddish-addons__grid ddish-addons__grid--' + (extKeys.length === 1 ? '1' : '2') + '">' +
                        extKeys.map(function (k) { return mkAddonCard(k, false, true); }).join('') +
                        '</div>';
                    body.appendChild(extBox);
                }
                // 2) Убрать из состава (бесплатные переключатели-чипы: «Без яйца», «Без арахиса», «Без кунжута»…)
                if (exKeys.length && A.EXCLUDES) {
                    var exBox = document.createElement('div'); exBox.className = 'ddish-excludes';
                    exBox.innerHTML =
                        '<div class="ddish-addons__head">' +
                            '<h3>Убрать из состава</h3>' +
                            '<span class="ddish-addons__cnt ddish-excl__cnt" hidden><span class="ddish-addons__dot" aria-hidden="true">·</span><span class="ddish-addons__val"><span class="ddish-addons__pre"></span><span class="ddish-addons__num num"></span><span class="ddish-addons__suf"></span></span></span>' +
                        '</div>' +
                        '<div class="ddish-excl__list">' +
                        exKeys.map(function (k) {
                            var ex = A.EXCLUDES[k]; if (!ex) return '';
                            return '<button type="button" class="ddish-excl" data-act="exclude" data-id="' + k + '" aria-pressed="false">' +
                                '<span class="ddish-excl__ic" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></span>' +
                                '<span class="ddish-excl__t">' + esc(ex.name) + '</span>' +
                            '</button>';
                        }).join('') +
                        '</div>';
                    body.appendChild(exBox);
                }
                // 3) добавки / топпинги / начинка — с выбором количества порций (1..5): по тапу на карточку появляется степпер «− N +»;
                // для демонстрации картинок добавок включены на выбранных блюдах: «Кантри» и «Панкейки с бананом»
                if (adKeys.length && A.ADDONS) {
                    var adPicOn = ds.id === 'country' || ds.id === 'pancakes';
                    var isPt = ds.id.indexOf('pt_') === 0;
                    var adPics = { mozzarella: 1, olives: 1, onion: 1, jalapeno: 1, mushrooms: 1, bacon: 1, icecream: 1, blueberry: 1, maple: 1, caramel: 1 };
                    var adTitle = sweet ? 'Топпинги' : (isPt ? 'Начинка' : 'Добавки');
                    var adBox = document.createElement('div'); adBox.className = 'ddish-addons' + (adPicOn ? ' is-pics' : '');
                    adBox.innerHTML =
                        '<div class="ddish-addons__head">' +
                            '<h3>' + adTitle + '</h3>' +
                            '<span class="ddish-addons__cnt" hidden><span class="ddish-addons__dot" aria-hidden="true">·</span><span class="ddish-addons__val"><span class="ddish-addons__pre"></span><span class="ddish-addons__num num"></span><span class="ddish-addons__suf"></span></span></span>' +
                        '</div>' +
                        '<div class="ddish-addons__grid ' + (adPicOn ? ('ddish-addons__grid--v' + (adKeys.length <= 4 ? '4' : '6')) : (adKeys.length <= 4 ? 'ddish-addons__grid--2' : 'ddish-addons__grid--3')) + '">' +
                        adKeys.map(function (k) { return mkAddonCard(k, adPicOn && !!adPics[k], isPt); }).join('') +
                        '</div>';
                    body.appendChild(adBox);
                }
                deskDishPhotos(stage);
            }
        }
        // плавная прокрутка цифр (как в корзине — «Перекат») при изменении значения; при первом открытии — сразу текст
        var loc = function (s) { return A.tr ? A.tr(s) : s; };
        var rollVal = function (el, txt, numVal) {
            if (!el) return;
            var t = loc(txt), prevTxt = el._tx, prevNum = el._nv;
            el._tx = t; el._nv = numVal;
            if (first || prevTxt == null || !A.odoQ) { el.textContent = t; return; }
            if (prevTxt === t) return;
            A.odoQ(el, t, numVal >= prevNum ? 1 : -1);
        };
        // формат граммов БЖУ: до 100 г — с десятыми («12,6 г»), от 100 г — целые («168 г»)
        var fmtMacro = function (v) { return v >= 100 ? String(Math.round(v)) : deskDishFmt(v); };
        // доли Б, Ж и У методом наибольших остатков — сумма всегда ровно 100%
        var macroPcts = function (p, f, c) {
            var s = p + f + c;
            if (s <= 0) return [0, 0, 0];
            var raw = [p / s * 100, f / s * 100, c / s * 100];
            var fl = [Math.floor(raw[0]), Math.floor(raw[1]), Math.floor(raw[2])];
            var rem = 100 - (fl[0] + fl[1] + fl[2]);
            var ord = [0, 1, 2].sort(function (a, b) { return (raw[b] - fl[b]) - (raw[a] - fl[a]); });
            for (var i = 0; i < rem; i++) fl[ord[i]]++;
            return fl;
        };
        // живые обновления: пересчёт веса и КБЖУ с учётом размера, борта, добавок и количества позиций (ds.qty)
        var selAds = ds.addons || [];
        var adCnt = {};
        selAds.forEach(function (k) { adCnt[k] = (adCnt[k] || 0) + 1; });
        var qty = Math.max(1, Number(ds.qty) || 1);
        var nutrBox = body.querySelector('.ddish-nutr');
        var metaEl = body.querySelector('#dishMeta');
        if (nutrBox && nutr) {
            var baseW = d.w || 0, szObj = null;
            if (d.pizza && A.SIZES) {
                szObj = A.SIZES.filter(function (s) { return s.k === ds.size; })[0] || A.SIZES[0];
                baseW = Math.round(d.w * szObj.mul / 5) * 5;
            } else if (d.sizes && d.sizes.length) {
                var vsz = d.sizes.filter(function (s) { return s[0] === String(ds.size); })[0] || d.sizes[0];
                baseW = vsz[4] || d.w || 0;
            }
            var addW = 0, addP = 0, addF = 0, addC = 0;
            if (d.pizza && A.BASES) {
                var bsObj = A.BASES.filter(function (b) { return b.k === ds.base; })[0];
                if (bsObj && bsObj.w) {
                    var pMul = szObj && szObj.k === 'L' ? 1.4 : szObj && szObj.k === 'M' ? 1.2 : 1;
                    addW += Math.round(bsObj.w * pMul / 5) * 5;
                    addP += (bsObj.p || 0) * pMul;
                    addF += (bsObj.f || 0) * pMul;
                    addC += (bsObj.c || 0) * pMul;
                }
            }
            if (A.ADDONS && selAds.length) {
                selAds.forEach(function (k) {
                    var a = A.ADDONS[k]; if (!a) return;
                    addW += a.w || 0; addP += a.p || 0; addF += a.f || 0; addC += a.c || 0;
                });
            }
            // на 1 собранную позицию
            var oneW = baseW + addW;
            var oneP = nutr[1] * baseW / 100 + addP;
            var oneF = nutr[2] * baseW / 100 + addF;
            var oneC = nutr[3] * baseW / 100 + addC;
            var oneKcal = (addW > 0) ? (4 * oneP + 9 * oneF + 4 * oneC) : (nutr[0] * baseW / 100);
            // на 100 г / 100 мл собранной позиции
            var p100 = oneW > 0 ? oneP * 100 / oneW : nutr[1];
            var f100 = oneW > 0 ? oneF * 100 / oneW : nutr[2];
            var c100 = oneW > 0 ? oneC * 100 / oneW : nutr[3];
            var k100 = (addW > 0) ? Math.round(4 * p100 + 9 * f100 + 4 * c100) : Math.round(nutr[0]);
            // на всё выбранное количество (qty)
            var allW = oneW * qty;
            var allP = oneP * qty;
            var allF = oneF * qty;
            var allC = oneC * qty;
            var allKcal = Math.round(oneKcal * qty);

            var mode = nutrBox.dataset.mode === '100' ? '100' : 'total';
            var is100 = mode === '100';
            var showKcal = is100 ? k100 : allKcal;
            var showP = is100 ? p100 : allP;
            var showF = is100 ? f100 : allF;
            var showC = is100 ? c100 : allC;

            // подпись второй вкладки: «На порцию» при 1 шт, «На N шт» при qty > 1 (внутри inline-span, чтобы flex-gap кнопки не раздвигал цифры при перекате)
            var totTab = nutrBox.querySelector('.ddish-nutr__tab[data-mode="total"] .ddish-nutr__t');
            if (totTab) {
                var prevQ = totTab._nQty || 0;
                totTab._nQty = qty;
                var tabTxt = loc(qty > 1 ? ('На ' + qty + ' шт') : 'На порцию');
                if (first || (prevQ <= 1) !== (qty <= 1) || !A.odoQ) {
                    if (totTab._dd) { totTab._dd.a.forEach(function (a) { a.cancel(); }); clearTimeout(totTab._dd.t); totTab._dd = null; }
                    totTab.textContent = tabTxt;
                } else if (prevQ !== qty) {
                    A.odoQ(totTab, tabTxt, qty >= prevQ ? 1 : -1);
                }
            }
            var segEl = nutrBox.querySelector('.ddish-nutr__seg');
            var segI = is100 ? '0' : '1';
            if (segEl && segEl.style.getPropertyValue('--i') !== segI) segEl.style.setProperty('--i', segI);
            $$('.ddish-nutr__tab', nutrBox).forEach(function (b) {
                var on = String(b.dataset.mode === mode);
                if (b.getAttribute('aria-pressed') !== on) {
                    b.setAttribute('aria-pressed', on);
                    b.setAttribute('aria-checked', on);
                }
            });

            rollVal(nutrBox.querySelector('.ddish-nutr__kcal'), (is100 ? '' : '~') + showKcal + ' ккал', showKcal);
            var wWrap = nutrBox.querySelector('.ddish-nutr__wwrap'), wEl = nutrBox.querySelector('.ddish-nutr__w');
            if (wWrap && wEl) {
                var wh = is100 || allW <= 0;
                if (wWrap.hidden !== wh) wWrap.hidden = wh;
                if (!wh) rollVal(wEl, allW + (d.ml ? ' мл' : ' г'), allW);
            }
            var pcts = macroPcts(p100, f100, c100);
            var setCol = function (cls, v, pct) {
                var c = nutrBox.querySelector('.ddish-nutr__c.' + cls); if (!c) return;
                var b = c.querySelector(':scope > b'), pEl = c.querySelector('.ddish-nutr__pct'), bar = c.querySelector('.ddish-nutr__track > b');
                var rv = v >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
                rollVal(b, fmtMacro(rv) + ' г', rv);
                if (pEl) rollVal(pEl, pct + '%', pct);
                if (bar) {
                    var bw = pct + '%';
                    if (bar.style.width !== bw) bar.style.width = bw;
                    var hv = v > 0;
                    if (bar.classList.contains('has-v') !== hv) bar.classList.toggle('has-v', hv);
                }
            };
            setCol('is-p', showP, pcts[0]);
            setCol('is-f', showF, pcts[1]);
            setCol('is-c', showC, pcts[2]);
            // вес одной собранной позиции в шапке под названием (правим #dishMeta, не трогая обёртку .dish__line)
            if (metaEl && !d.unit) {
                rollVal(metaEl, d.pizza && szObj ? (oneW + ' г · ' + szObj.label) : (oneW + (d.ml ? ' мл' : ' г')), oneW);
            }
        } else if (metaEl && A.dishWeight) {
            metaEl.textContent = A.dishWeight(d, ds.size);
        }
        $$('.ddish-crust .opt', body).forEach(function (opt) {
            var inp = opt.querySelector('input[type="radio"]');
            opt.classList.toggle('is-on', !!(inp && inp.value === ds.base));
        });
        $$('.ddish-addon', body).forEach(function (card) {
            var k = card.dataset.id, q = adCnt[k] || 0, prev = Number(card.dataset.qty || 0);
            var on = q > 0;
            card.dataset.qty = String(q);
            card.classList.toggle('is-on', on);
            card.classList.toggle('is-multi', q > 1);
            var qEl = card.querySelector('.ddish-addon__q');
            if (qEl) {
                if (first || (prev === 0 && q > 0)) {
                    qEl.textContent = String(q > 0 ? q : 1);
                } else if (q > 0 && q !== prev) {
                    if (A.cntSet) A.cntSet(qEl, q); else qEl.textContent = String(q);
                }
            }
            var dec = card.querySelector('.ddish-addon__dec'), inc = card.querySelector('.ddish-addon__inc'), hit = card.querySelector('.ddish-addon__hit');
            if (dec) dec.tabIndex = on ? 0 : -1;
            if (inc) { inc.disabled = q >= 5; inc.tabIndex = on && q < 5 ? 0 : -1; }
            if (hit) hit.disabled = q >= 5;
            var pEl = card.querySelector('.ddish-addon__p'), wnEl = card.querySelector('.ddish-addon__wn'), a = A.ADDONS && A.ADDONS[k];
            if (pEl && a) {
                var mul = Math.max(1, q);
                var adSum = Math.round(a.add * mul * 100) / 100;
                rollVal(pEl, '+' + A.moneyShort(adSum) + '\u00a0' + (A.BYN || '⃅'), adSum);
                if (wnEl && card.dataset.w) {
                    var adW = Math.round(Number(card.dataset.w) * mul);
                    rollVal(wnEl, String(adW), adW);
                }
            }
        });
        var syncCnt = function (cntEl, nVal, tplKey) {
            if (!cntEl) return;
            var prevVal = cntEl._nVal || 0;
            cntEl._nVal = nVal;
            cntEl.hidden = !nVal;
            var preEl = cntEl.querySelector('.ddish-addons__pre'), numEl = cntEl.querySelector('.ddish-addons__num'), sufEl = cntEl.querySelector('.ddish-addons__suf');
            if (numEl && nVal > 0) {
                var tpl = loc(tplKey).split('0'), pre = tpl[0] || '', suf = tpl[1] || '';
                if (preEl && preEl.textContent !== pre) preEl.textContent = pre;
                if (sufEl && sufEl.textContent !== suf) sufEl.textContent = suf;
                var nStr = String(nVal);
                if (first || (!A.cntSet && !A.odoQ)) {
                    numEl.textContent = nStr;
                } else if (prevVal === 0) {
                    if (numEl._dd) { numEl._dd.a.forEach(function (a) { a.cancel(); }); clearTimeout(numEl._dd.t); numEl._dd = null; }
                    numEl.textContent = '0';
                    if (A.cntSet) A.cntSet(numEl, nVal); else A.odoQ(numEl, nStr, 1);
                } else if (prevVal !== nVal) {
                    if (A.cntSet) A.cntSet(numEl, nVal); else A.odoQ(numEl, nStr, nVal >= prevVal ? 1 : -1);
                }
            } else if (numEl && !nVal && numEl._dd) {
                numEl._dd.a.forEach(function (a) { a.cancel(); }); clearTimeout(numEl._dd.t); numEl._dd = null;
            }
        };
        var selExs = ds.excludes && ds.excludes.length ? ds.excludes : [];
        $$('.ddish-excl', body).forEach(function (btn) {
            var on = selExs.indexOf(btn.dataset.id) >= 0;
            btn.classList.toggle('is-on', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        syncCnt(body.querySelector('.ddish-excl__cnt'), selExs.length, 'убрано 0');
        var adSet = {}; adKeys.forEach(function (k) { adSet[k] = 1; });
        var nFill = selAds.filter(function (k) { return !!adSet[k]; }).length;
        syncCnt(body.querySelector('.ddish-addons .ddish-addons__cnt'), nFill, 'выбрано 0');
        if (!body._dScrBind) {
            body._dScrBind = 1;
            body.addEventListener('scroll', function () {
                if (sh.classList.contains('is-dish-rich')) sh.classList.toggle('is-dish-scr', body.scrollTop > 8);
            }, { passive: true });
        }
        sh.classList.toggle('is-dish-scr', !d.pizza && isRich && body.scrollTop > 8);
    }
    (function () {
        var sh = document.getElementById('sheet');
        if (!sh || !window.MutationObserver) return;
        new MutationObserver(function () {
            if (!sh.classList.contains('is-dish') && (sh.classList.contains('is-dish-cfg') || sh.classList.contains('is-dish-add') || sh.classList.contains('is-dish-rich') || sh.classList.contains('is-dish-scr'))) {
                sh.classList.remove('is-dish-cfg', 'is-dish-add', 'is-dish-rich', 'is-dish-scr');
            }
        }).observe(sh, { attributes: true, attributeFilter: ['class'] });
    })();

    return { kind: deskKind, chrome: deskChrome, close: deskClose, cartToggle: deskCartToggle, dishAdded: deskDishAdded, askAddr: askAddr, cartSync: deskCartSync, cartBag: deskCartBag, syncDish: deskDishSync, restScroll: deskRestScroll, openApp: openAppModal, closeApp: closeAppModal, syncTitle: function () { navTitle(navStateNow()); } };
};
