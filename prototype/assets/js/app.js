/* ============================================================
   文脉童行 · 原型运行时（app.js）
   ------------------------------------------------------------
   提供全局命名空间 WP（design.md §9.2 运行时契约）：
   WP.store / WP.dialog / WP.toast / WP.announce / WP.skeleton 系列 /
   WP.tabs / WP.mountShell / WP.mountTabbar / WP.badges / WP.data / WP.dates

   D1：classic script，禁止 import/export —— 保证 file:// 可直接运行（AC-27）。
   D9：所有用户可控数据一律经 textContent/createElement 组装 DOM，
       禁止 innerHTML 拼接用户输入；innerHTML 仅用于本文件内的静态模板。

   【滚动位置策略声明】（requirement.md §4.2 二选一，对应 design.md D8）：
   本原型为多页文档模型，采用"次级页返回后回到顶部"：
   返回链接是普通 <a href> 跳转，目标文档重新加载，浏览器自然回到顶部。
   未实现跨页滚动位置记忆 —— 此为定型选型而非遗漏。
   ============================================================ */

window.WP = (function () {
  'use strict';

  var DATA = window.WP_DATA;
  var KEY = DATA.storageKey;

  /* ------------------------------------------------------------
     localStorage 单键快照 + 内存兜底（design.md §6.1）
     个别环境（无痕/受限）不可用时降级内存态，P0 显示提示条。
     ------------------------------------------------------------ */
  var storageBroken = (function probe() {
    try {
      window.localStorage.setItem(KEY + '.probe', '1');
      window.localStorage.removeItem(KEY + '.probe');
      return false;
    } catch (e) {
      return true;
    }
  })();

  var memoryState = null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function defaultState() {
    return clone(DATA.defaultState);
  }

  function isValidState(s) {
    return !!(s && s.v === 1 && typeof s.streak === 'number' && typeof s.checkins === 'object');
  }

  function readRaw() {
    if (storageBroken) return memoryState ? clone(memoryState) : defaultState();
    var raw = null;
    try {
      raw = window.localStorage.getItem(KEY);
    } catch (e) {
      storageBroken = true;
      return memoryState ? clone(memoryState) : defaultState();
    }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (isValidState(parsed)) return parsed;
      } catch (e) { /* 损坏的存档按默认处理 */ }
    }
    return defaultState();
  }

  function writeState(state) {
    if (storageBroken) { memoryState = clone(state); return false; }
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      storageBroken = true;
      memoryState = clone(state);
      return false;
    }
  }

  var store = {
    get: readRaw,
    update: function (mutate) {
      var state = readRaw();
      mutate(state);
      writeState(state);
      return clone(state);
    },
    reset: function () {
      if (!storageBroken) {
        try { window.localStorage.removeItem(KEY); } catch (e) { /* 忽略 */ }
      }
      memoryState = defaultState();
      writeState(memoryState);
      return clone(memoryState);
    },
    isPersistent: function () {
      return !storageBroken;
    }
  };

  /* ------------------------------------------------------------
     演示日期工具（D6：一切相对 WP_DATA.demoToday 计算）
     ------------------------------------------------------------ */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function toUtc(ymd) {
    var p = ymd.split('-');
    return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  var dates = {
    today: DATA.demoToday,
    addDays: function (ymd, n) {
      var d = new Date(toUtc(ymd) + n * 86400000);
      return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
    },
    diffDays: function (a, b) {
      return Math.round((toUtc(a) - toUtc(b)) / 86400000);
    },
    /* 最近 7 天（含今天）窗口 */
    inWeek: function (ymd) {
      var d = dates.diffDays(dates.today, ymd);
      return d >= 0 && d < 7;
    },
    weekday: function (ymd) {
      return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(toUtc(ymd)).getUTCDay()];
    }
  };

  /* ------------------------------------------------------------
     内联 SVG 精灵 + 图标工厂（装饰性图标一律 aria-hidden，
     语义由相邻文字承担 —— design.md §7.3）
     ------------------------------------------------------------ */
  var SPRITE =
    '<svg class="svg-sprite" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' +
    '<symbol id="i-home-o" viewBox="0 0 24 24"><path d="M4 11.4 12 4.8l8 6.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 10.6v8a1.4 1.4 0 0 0 1.4 1.4h8.4a1.4 1.4 0 0 0 1.4-1.4v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-home-f" viewBox="0 0 24 24"><path d="M12 3.6 2.8 11.1h2.4v7.3c0 .9.7 1.6 1.6 1.6h10.4c.9 0 1.6-.7 1.6-1.6v-7.3h2.4z"/></symbol>' +
    '<symbol id="i-compass-o" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.4 8.6-2 4.8-4.8 2 2-4.8z"/></symbol>' +
    '<symbol id="i-compass-f" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/><path d="m15.4 8.6-2 4.8-4.8 2 2-4.8z" fill="#FFFFFF"/></symbol>' +
    '<symbol id="i-tasks-o" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m8.4 12.3 2.5 2.5 4.7-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-tasks-f" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/><path d="m8.4 12.3 2.5 2.5 4.7-5" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-growth-o" viewBox="0 0 24 24"><path d="M12 20.5v-6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 14.3c-.4-3.2-2.6-5-5.8-5.2.3 3.3 2.6 5.1 5.8 5.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12.1c.4-3.2 2.6-5 5.8-5.2-.3 3.3-2.6 5.1-5.8 5.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-growth-f" viewBox="0 0 24 24"><path d="M11.2 20.5v-5.6h1.6v5.6z"/><path d="M12.2 14.9c-.4-3.7-3-5.8-6.9-6 .3 3.9 3 6 6.9 6z"/><path d="M11.8 12.3c.4-3.7 3-5.8 6.9-6-.3 3.9-3 6-6.9 6z"/></symbol>' +
    '<symbol id="i-back" viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-cross" viewBox="0 0 24 24"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-flame" viewBox="0 0 24 24"><path d="M12 3c1.2 2.8-1 4.4-1 6.6a1.8 1.8 0 0 0 3.6.2c.9 1.2 2.4 2.7 2.4 4.8A5 5 0 0 1 12 19.6a5 5 0 0 1-5-5c0-4.5 3.4-6.8 5-11.6z"/></symbol>' +
    '<symbol id="i-book" viewBox="0 0 24 24"><path d="M6.5 3H19a1 1 0 0 1 1 1v14.5H8a2.5 2.5 0 0 0-2.5 2.5V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 15.5h12" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>' +
    '<symbol id="i-scroll" viewBox="0 0 24 24"><rect x="4.5" y="4" width="15" height="3.4" rx="1.7"/><rect x="4.5" y="16.6" width="15" height="3.4" rx="1.7"/><path d="M7.2 7.4h9.6v9.2H7.2z"/></symbol>' +
    '<symbol id="i-bubble" viewBox="0 0 24 24"><path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v8a1.5 1.5 0 0 1-1.5 1.5h-7.2L8 18.9V15.5H5A1.5 1.5 0 0 1 3.5 14V6A1.5 1.5 0 0 1 5 4.5z"/><path d="M7.5 8.7h9M7.5 11.7h5.5" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-snow" viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-lantern" viewBox="0 0 24 24"><path d="M8.5 4.5h7M12 4.5V7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7.4 7h9.2c.8 2 1.2 3.7 1.2 5.2 0 3.1-2.6 5.6-5.8 5.6s-5.8-2.5-5.8-5.6c0-1.5.4-3.2 1.2-5.2z"/><path d="M12 17.8v2.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-scissors" viewBox="0 0 24 24"><circle cx="6.5" cy="7.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6.5" cy="16.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.6 9 19.5 15M8.6 15 19.5 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-lock" viewBox="0 0 24 24"><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="5" y="10.5" width="14" height="10" rx="1.8"/></symbol>' +
    '<symbol id="i-play" viewBox="0 0 24 24"><path d="M9 7.2v9.6l8-4.8z"/></symbol>' +
    '<symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="8" r="1.3"/></symbol>' +
    '<symbol id="i-chev" viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5.5v13M5.5 12h13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-sprout" viewBox="0 0 24 24"><path d="M12 20.5v-6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 14.3c-.4-3.2-2.6-5-5.8-5.2.3 3.3 2.6 5.1 5.8 5.2z"/><path d="M12 12.1c.4-3.2 2.6-5 5.8-5.2-.3 3.3-2.6 5.1-5.8 5.2z"/></symbol>' +
    '<symbol id="i-star" viewBox="0 0 24 24"><path d="m12 4 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/></symbol>' +
    '<symbol id="i-flag" viewBox="0 0 24 24"><path d="M6.5 21V4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M6.5 5h9.5l-2.6 3.2 2.6 3.3H6.5z"/></symbol>' +
    '<symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 20.3S4.6 15.4 4.6 10.1A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.4 2.4c0 5.3-7.4 10.2-7.4 10.2z"/></symbol>' +
    '<symbol id="i-medal" viewBox="0 0 24 24"><path d="m8.5 3.5 3.5 6 3.5-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="14.5" r="5.2"/><path d="m12 11.9.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z" fill="#FFFFFF"/></symbol>' +
    '<symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.8 12h16.4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3.8c2.7 2.4 2.7 13.9 0 16.4-2.7-2.5-2.7-14 0-16.4z" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>' +
    '<symbol id="i-flower" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6.6" r="2.6"/><circle cx="12" cy="17.4" r="2.6"/><circle cx="6.6" cy="12" r="2.6"/><circle cx="17.4" cy="12" r="2.6"/></symbol>' +
    '</svg>';

  function mountIcons() {
    if (document.querySelector('.svg-sprite')) return;
    var holder = document.createElement('div');
    holder.innerHTML = SPRITE; // 静态模板，不含用户数据
    document.body.insertBefore(holder.firstChild, document.body.firstChild);
  }

  function icon(id, className) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', className || 'icon');
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(NS, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  /* ------------------------------------------------------------
     全局区域：Toast（role=status，≥1.5s）+ 屏读播报区
     ------------------------------------------------------------ */
  function mountShell() {
    mountIcons();
    if (!document.getElementById('sr-announcer')) {
      var ann = document.createElement('div');
      ann.id = 'sr-announcer';
      ann.className = 'sr-only';
      ann.setAttribute('aria-live', 'polite');
      document.body.appendChild(ann);
    }
    if (!document.getElementById('toast-region')) {
      var region = document.createElement('div');
      region.id = 'toast-region';
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      /* 挂进画布（如有）：桌面画布模式下随画布内滚动钉底；P0 等无画布页挂 body */
      (document.querySelector('.device') || document.body).appendChild(region);
    }
  }

  var announceTimer = null;

  function announce(msg) {
    var el = document.getElementById('sr-announcer');
    if (!el) return;
    el.textContent = '';
    window.setTimeout(function () { el.textContent = msg; }, 30);
    window.clearTimeout(announceTimer);
    announceTimer = window.setTimeout(function () { el.textContent = ''; }, 4000);
  }

  function toast(msg) {
    var region = document.getElementById('toast-region');
    if (!region) return;
    var item = document.createElement('p');
    item.className = 'toast';
    item.appendChild(icon('i-info'));
    var text = document.createElement('span');
    text.textContent = msg; // D9：textContent 承载全部动态文案
    item.appendChild(text);
    region.appendChild(item);
    window.setTimeout(function () {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 2000);
  }

  /* ------------------------------------------------------------
     弹层（D3/D10）：原生 <dialog> + 焦点圈闭 + 焦点归还 + 背景滚动锁
     DOM 契约：<dialog data-dialog="名称" aria-labelledby="…">
     ------------------------------------------------------------ */
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function focusableIn(dlg) {
    var nodes = dlg.querySelectorAll(FOCUSABLE);
    return Array.prototype.filter.call(nodes, function (el) {
      return el.offsetParent !== null || el === document.activeElement;
    });
  }

  function getDialog(name) {
    return document.querySelector('dialog[data-dialog="' + name + '"]');
  }

  function bindDialog(dlg, name) {
    /* D10：Esc 统一走 cancel → 自有 close 流程，避免双路径不一致 */
    dlg.addEventListener('cancel', function (e) {
      e.preventDefault();
      WP.dialog.close(name);
    });

    /* Tab 圈闭兜底（防个别浏览器 showModal 焦点行为差异，AC-12） */
    dlg.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var items = focusableIn(dlg);
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    dlg.addEventListener('close', function () {
      document.body.classList.remove('has-open-dialog');
      var t = dlg._wpTrigger;
      /* 焦点归还：触发元素仍在文档中且未被隐藏时才归还（AC-07/AC-12） */
      if (t && document.contains(t) && !t.closest('[hidden]')) t.focus();
      dlg._wpTrigger = null;
    });
  }

  var dialog = {
    open: function (name, trigger) {
      var dlg = getDialog(name);
      if (!dlg || dlg.open) return;
      if (!dlg._wpBound) { bindDialog(dlg, name); dlg._wpBound = true; }
      dlg._wpTrigger = trigger || document.activeElement;
      dlg.showModal();
      document.body.classList.add('has-open-dialog');
      var target = dlg.querySelector('[data-autofocus]') || focusableIn(dlg)[0] || dlg;
      if (target && typeof target.focus === 'function') target.focus();
    },
    close: function (name) {
      var dlg = getDialog(name);
      if (dlg && dlg.open) dlg.close();
    }
  };

  /* ------------------------------------------------------------
     骨架屏 / 空态 / 错误+重试（D7：进入即演示 600ms；?state=error 触发错误）
     ------------------------------------------------------------ */
  var SKEL = {
    list:
      '<div class="sk-card" aria-hidden="true">' +
      '<div class="sk-row"><div class="sk sk-avatar"></div><div class="sk sk-line sk-line-w60" style="flex:1"></div></div>' +
      '<div class="sk sk-line sk-line-w80"></div>' +
      '<div class="sk sk-line sk-line-w60"></div>' +
      '<div class="sk-row"><div class="sk sk-avatar"></div><div class="sk sk-line sk-line-w80" style="flex:1"></div></div>' +
      '<div class="sk sk-line sk-line-w60"></div>' +
      '</div>',
    card:
      '<div class="sk-card" aria-hidden="true">' +
      '<div class="sk sk-line sk-line-w60"></div>' +
      '<div class="sk sk-block"></div>' +
      '<div class="sk sk-line sk-line-w80"></div>' +
      '</div>',
    grid:
      '<div class="sk-card" aria-hidden="true">' +
      '<div class="sk-row"><div class="sk sk-avatar"></div><div class="sk sk-avatar"></div><div class="sk sk-avatar"></div></div>' +
      '<div class="sk sk-line sk-line-w60"></div>' +
      '</div>'
  };

  function showSkeleton(el, kind) {
    el.setAttribute('aria-busy', 'true');
    el.innerHTML = SKEL[kind] || SKEL.list; // 静态模板，不含用户数据
  }

  function clearRegion(el) {
    el.removeAttribute('aria-busy');
    el.textContent = '';
  }

  function stateCard(kind, iconName, title, desc, actionLabel, onAction) {
    var card = document.createElement('div');
    card.className = 'state-card ' + kind;
    var iconWrap = document.createElement('span');
    iconWrap.className = 'state-icon';
    iconWrap.appendChild(icon(iconName));
    card.appendChild(iconWrap);
    var t = document.createElement('p');
    t.className = 'state-title';
    t.textContent = title;
    card.appendChild(t);
    if (desc) {
      var d = document.createElement('p');
      d.className = 'state-desc';
      d.textContent = desc;
      card.appendChild(d);
    }
    if (actionLabel) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ' + (kind === 'state-error' ? 'btn-secondary' : 'btn-quiet');
      btn.textContent = actionLabel;
      btn.addEventListener('click', onAction);
      card.appendChild(btn);
    }
    return card;
  }

  function showError(el, title, desc) {
    clearRegion(el);
    el.appendChild(stateCard('state-error', 'i-cross', title || '加载失败',
      desc || '这是演示用的错误状态（URL 带 ?state=error）。点击"重试"将去掉演示参数并重新加载。',
      '重试', reloadWithoutDemoParam));
  }

  function showEmpty(el, title, desc, actionLabel, onAction) {
    clearRegion(el);
    el.appendChild(stateCard('state-empty', 'i-sprout', title, desc, actionLabel, onAction));
  }

  /* 带骨架的演示加载流：600ms 后渲染；?state=error 时呈现错误态 */
  function loadRegion(el, render, opts) {
    opts = opts || {};
    showSkeleton(el, opts.kind);
    window.setTimeout(function () {
      if (isErrorDemo()) {
        showError(el, opts.errorTitle, opts.errorDesc);
        announce((opts.errorTitle || '加载失败') + '，可点击重试');
      } else {
        clearRegion(el);
        render();
      }
    }, 600);
  }

  function isErrorDemo() {
    try {
      return new URLSearchParams(window.location.search).get('state') === 'error';
    } catch (e) {
      return window.location.search.indexOf('state=error') !== -1;
    }
  }

  /* 重试：仅去掉 state 参数，保留其余（如 detail 的 id/from） */
  function reloadWithoutDemoParam() {
    var q = '';
    try {
      var params = new URLSearchParams(window.location.search);
      params.delete('state');
      q = params.toString();
    } catch (e) { /* 忽略 */ }
    window.location.href = window.location.pathname + (q ? '?' + q : '');
  }

  /* ------------------------------------------------------------
     分段控件（P2 分类 / P6 筛选）：role=tablist + 方向键 + aria-selected
     ------------------------------------------------------------ */
  function tabs(tablist, onSelect) {
    var tabsAll = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));

    function select(index, moveFocus) {
      tabsAll.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
      });
      if (moveFocus) tabsAll[index].focus();
      if (onSelect) onSelect(index, tabsAll[index]);
    }

    tabsAll.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i); });
      tab.addEventListener('keydown', function (e) {
        var dir = 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') dir = 1;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') dir = -1;
        else if (e.key === 'Home') { e.preventDefault(); select(0, true); return; }
        else if (e.key === 'End') { e.preventDefault(); select(tabsAll.length - 1, true); return; }
        else return;
        e.preventDefault();
        select((i + dir + tabsAll.length) % tabsAll.length, true);
      });
    });

    return { select: select, tabs: tabsAll };
  }

  /* ------------------------------------------------------------
     TabBar 注入（D4/D5）：nav 导航语义 + aria-current + 图标形态切换
     仅 P1/P2/P4/P6 挂载（次级页无此槽位）
     ------------------------------------------------------------ */
  var TAB_ITEMS = [
    { href: 'home.html', key: 'home', label: '首页', outline: 'i-home-o', fill: 'i-home-f' },
    { href: 'discover.html', key: 'discover', label: '发现', outline: 'i-compass-o', fill: 'i-compass-f' },
    { href: 'tasks.html', key: 'tasks', label: '任务', outline: 'i-tasks-o', fill: 'i-tasks-f' },
    { href: 'growth.html', key: 'growth', label: '成长', outline: 'i-growth-o', fill: 'i-growth-f' }
  ];

  function mountTabbar() {
    var slot = document.getElementById('tabbar-slot');
    if (!slot) return;
    var page = document.body.getAttribute('data-page');
    var nav = document.createElement('nav');
    nav.className = 'tabbar';
    nav.setAttribute('aria-label', '主导航');
    TAB_ITEMS.forEach(function (item) {
      var a = document.createElement('a');
      a.className = 'tabbar-item';
      a.href = item.href;
      if (page === item.key) a.setAttribute('aria-current', 'page');
      a.appendChild(icon(item.outline, 'icon icon-outline'));
      a.appendChild(icon(item.fill, 'icon icon-fill'));
      var label = document.createElement('span');
      label.textContent = item.label;
      a.appendChild(label);
      nav.appendChild(a);
    });
    slot.appendChild(nav);
  }

  /* ------------------------------------------------------------
     数据助手
     ------------------------------------------------------------ */
  function findById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  var data = {
    contentById: function (id) { return findById(DATA.contents, id); },
    taskById: function (id) { return findById(DATA.tasks, id); },
    badgeById: function (id) { return findById(DATA.badges, id); },
    catOf: function (id) {
      var c = findById(DATA.contents, id);
      return c ? c.cat : null;
    },
    catName: function (cat) { return DATA.cats[cat] ? DATA.cats[cat].name : cat; }
  };

  /* ------------------------------------------------------------
     徽章规则与解锁（design.md §6.2）
     ------------------------------------------------------------ */
  var CAT_IDS = ['poem', 'idiom', 'solar', 'festival', 'heritage'];

  var BADGE_RULES = {
    'badge-first-checkin': function (s) { return s.checkins.length >= 1; },
    'badge-first-study': function (s) { return s.studied.length >= 1; },
    'badge-first-quiz': function (s) { return s.quizDone.length >= 1; },
    'badge-family-1': function (s) { return s.counters.family >= 1; },
    'badge-streak-7': function (s) { return s.streak >= 7; },
    'badge-streak-30': function (s) { return s.streak >= 30; },
    'badge-study-10': function (s) { return s.studied.length >= 10; },
    'badge-family-3': function (s) { return s.counters.family >= 3; },
    'badge-stamp-20': function (s) { return s.counters.stamp >= 20; },
    'badge-all-cats': function (s) {
      var seen = {};
      s.studied.forEach(function (rec) {
        var c = data.catOf(rec.id);
        if (c) seen[c] = true;
      });
      return CAT_IDS.every(function (c) { return seen[c]; });
    }
  };

  function evaluateBadges(state) {
    var newly = [];
    DATA.badges.forEach(function (b) {
      var rec = state.badges[b.id];
      if ((!rec || !rec.unlocked) && BADGE_RULES[b.id] && BADGE_RULES[b.id](state)) {
        state.badges[b.id] = { unlocked: true, date: dates.today };
        state.timelineExtra.push({
          date: dates.today,
          type: 'badge',
          title: '获得徽章「' + b.name + '」',
          desc: b.condition
        });
        newly.push(b);
      }
    });
    return newly;
  }

  /* 学习记录：去重写入 studied，并评估徽章 */
  function recordStudy(contentId) {
    var added = false;
    store.update(function (s) {
      var exists = s.studied.some(function (r) { return r.id === contentId; });
      if (!exists) {
        s.studied.push({ id: contentId, date: dates.today });
        added = true;
      }
      evaluateBadges(s);
    });
    return added;
  }

  /* 问答记录：写入 quizDone（contentId#qIndex），并评估徽章 */
  function recordQuiz(contentId, qIndex) {
    var quizId = contentId + '#' + qIndex;
    var added = false;
    store.update(function (s) {
      if (s.quizDone.indexOf(quizId) === -1) {
        s.quizDone.push(quizId);
        added = true;
      }
      evaluateBadges(s);
    });
    return added;
  }

  /* ------------------------------------------------------------
     导出
     ------------------------------------------------------------ */
  return {
    store: store,
    dates: dates,
    data: data,
    dialog: dialog,
    toast: toast,
    announce: announce,
    icon: icon,
    mountShell: mountShell,
    mountTabbar: mountTabbar,
    tabs: tabs,
    showSkeleton: showSkeleton,
    clearRegion: clearRegion,
    showError: showError,
    showEmpty: showEmpty,
    loadRegion: loadRegion,
    isErrorDemo: isErrorDemo,
    reloadWithoutDemoParam: reloadWithoutDemoParam,
    recordStudy: recordStudy,
    recordQuiz: recordQuiz,
    badges: { evaluate: evaluateBadges },
    storageKey: KEY
  };

  return WP;
})();
