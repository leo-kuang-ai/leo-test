/* ============================================================
   文脉童行 · 页面逻辑（main.js）
   ------------------------------------------------------------
   按 <body data-page> 分发到对应初始化函数（design.md §9.2 页面声明契约）：
   index(P0) / home(P1) / discover(P2) / detail(P3) / tasks(P4+P5) /
   growth(P6) / badges(P7) / parent(P8)
   D9：一切动态文案经 textContent 写入；innerHTML 仅用于本文件的静态模板。
   ============================================================ */

(function () {
  'use strict';

  var WP = window.WP;
  var DATA = window.WP_DATA;

  /* ---------- 小工具 ---------- */

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function fmtDate(ymd) {
    return ymd.slice(5).replace('-', '月') + '日 ' + WP.dates.weekday(ymd);
  }

  function param(name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch (e) {
      return null;
    }
  }

  /* ---------- P0 原型导航页 ---------- */

  function initIndex() {
    var resetBtn = document.getElementById('btn-reset-demo');
    var storageNote = document.getElementById('storage-note');

    function refreshStorageNote() {
      if (!WP.store.isPersistent() && storageNote) {
        storageNote.classList.remove('is-hidden');
      }
    }
    refreshStorageNote();

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        WP.store.reset();
        WP.toast('演示数据已重置：打卡、徽章、时间轴已回到初始状态');
        WP.announce('演示数据已重置');
        refreshStorageNote();
      });
    }
  }

  /* ---------- P1 首页 ---------- */

  function initHome() {
    var region = document.getElementById('home-today-region');
    if (region) {
      WP.loadRegion(region, renderTodayCard, { kind: 'card', errorTitle: '今日推荐加载失败' });
    }
    renderStreakBar();
    renderRecommended();
    bindHscroll();
  }

  function renderTodayCard() {
    var region = document.getElementById('home-today-region');
    var pick = DATA.todayPick;
    var content = WP.data.contentById(pick.contentId);

    var a = el('a', 'home-hero');
    a.href = 'detail.html?id=' + pick.contentId + '&from=home';

    var kicker = el('p', 'home-hero-kicker');
    kicker.appendChild(WP.icon('i-snow'));
    kicker.appendChild(el('span', null, pick.kicker + ' · ' + WP.dates.today.slice(5).replace('-', '月') + '月' + WP.dates.today.slice(8) + '日'));
    a.appendChild(kicker);

    a.appendChild(el('p', 'home-hero-title', pick.title + '｜' + (content ? content.title : '')));
    a.appendChild(el('p', 'home-hero-sub', pick.sub));

    var go = el('span', 'home-hero-go');
    go.appendChild(el('span', null, '去看看'));
    go.appendChild(WP.icon('i-chev'));
    a.appendChild(go);

    var deco = el('span', 'home-hero-deco');
    deco.appendChild(WP.icon('i-lantern'));
    deco.setAttribute('aria-hidden', 'true');
    a.appendChild(deco);

    region.appendChild(a);
  }

  function renderStreakBar() {
    var bar = document.getElementById('streak-bar');
    if (!bar) return;
    var state = WP.store.get();
    var checkedToday = state.lastCheckinDate === WP.dates.today;

    bar.textContent = '';
    bar.appendChild(WP.icon('i-flame'));
    bar.appendChild(el('span', null, '连续打卡 '));
    bar.appendChild(el('b', 'streak-count', String(state.streak)));
    bar.appendChild(el('span', null, ' 天'));

    var chip = el('span', 'chip ' + (checkedToday ? 'chip-ok' : 'chip-muted'));
    chip.appendChild(WP.icon(checkedToday ? 'i-check' : 'i-info'));
    chip.appendChild(el('span', null, checkedToday ? '今日已打卡' : '今日还未打卡'));
    bar.appendChild(chip);
  }

  function renderRecommended() {
    var wrap = document.getElementById('home-reco');
    if (!wrap) return;
    wrap.textContent = '';

    var scroller = el('div', 'hscroll');
    scroller.tabIndex = 0;
    scroller.setAttribute('role', 'region');
    scroller.setAttribute('aria-label', '推荐内容横向卡片区，可左右滚动');

    DATA.recommended.forEach(function (id) {
      var c = WP.data.contentById(id);
      if (!c) return;
      var cat = DATA.cats[c.cat];

      var a = el('a', 'reco-card');
      a.href = 'detail.html?id=' + c.id + '&from=home';

      var cover = el('span', 'cover ' + cat.cover);
      cover.appendChild(WP.icon(cat.icon));
      a.appendChild(cover);

      a.appendChild(el('span', 'reco-title', c.title));
      a.appendChild(el('span', 'reco-meta', cat.name + ' · ' + c.age));
      wrap.appendChild(a);
      scroller.appendChild(a);
    });

    wrap.appendChild(scroller);
  }

  /* 横向滚动卡支持键盘 ← →（design.md §4.2 P1） */
  function bindHscroll() {
    var scroller = document.querySelector('#home-reco .hscroll');
    if (!scroller) return;
    scroller.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        scroller.scrollBy({ left: 160, behavior: 'smooth' });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scroller.scrollBy({ left: -160, behavior: 'smooth' });
      }
    });
  }

  /* ---------- P2 发现 ---------- */

  function initDiscover() {
    var tablist = document.getElementById('cat-tabs');
    var panel = document.getElementById('cat-panel');
    var countLine = document.getElementById('cat-count');
    if (!tablist || !panel) return;

    var catKeys = Object.keys(DATA.cats);

    catKeys.forEach(function (key, i) {
      var tab = el('button', 'seg-tab');
      tab.type = 'button';
      tab.id = 'tab-' + key;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      tab.setAttribute('aria-controls', 'cat-panel');
      tab.tabIndex = i === 0 ? 0 : -1;
      tab.textContent = DATA.cats[key].name;
      tablist.appendChild(tab);
    });

    WP.tabs(tablist, function (i) {
      var key = catKeys[i];
      panel.setAttribute('aria-labelledby', 'tab-' + key);
      renderCat(key);
      var n = DATA.contents.filter(function (c) { return c.cat === key; }).length;
      if (countLine) countLine.textContent = DATA.cats[key].name + ' · 共 ' + n + ' 条内容';
      WP.announce('已切换到' + DATA.cats[key].name + '，共 ' + n + ' 条内容');
    });

    panel.setAttribute('aria-labelledby', 'tab-poem');
    if (countLine) countLine.textContent = '诗词 · 共 ' + DATA.contents.filter(function (c) { return c.cat === 'poem'; }).length + ' 条内容';

    WP.loadRegion(panel, function () { renderCat('poem'); }, { kind: 'list', errorTitle: '内容列表加载失败' });
  }

  function renderCat(catKey) {
    var panel = document.getElementById('cat-panel');
    var cat = DATA.cats[catKey];
    var items = DATA.contents.filter(function (c) { return c.cat === catKey; });

    panel.textContent = '';
    var ul = el('ul');

    items.forEach(function (c) {
      var li = el('li');
      var a = el('a', 'content-item');
      a.href = 'detail.html?id=' + c.id + '&from=discover';

      var cover = el('span', 'cover ' + cat.cover);
      cover.appendChild(WP.icon(cat.icon));
      a.appendChild(cover);

      var body = el('span', 'content-item-body');
      body.appendChild(el('span', 'content-item-title', c.title));
      var meta = el('span', 'content-item-meta');
      var age = el('span', 'chip chip-age', c.age);
      meta.appendChild(age);
      meta.appendChild(el('span', null, c.source));
      body.appendChild(meta);
      body.appendChild(el('span', 'content-item-summary', c.summary));
      a.appendChild(body);

      a.appendChild(WP.icon('i-chev', 'icon chevron'));
      li.appendChild(a);
      ul.appendChild(li);
    });

    panel.appendChild(ul);
  }

  /* ---------- P3 内容详情 ---------- */

  function initDetail() {
    var backLink = document.getElementById('back-link');
    var finishLink = document.getElementById('finish-link');
    var region = document.getElementById('detail-region');
    if (!region) return;

    var from = param('from') === 'home' ? 'home.html' : 'discover.html';
    if (backLink) backLink.setAttribute('href', from);

    var id = param('id');
    var content = id ? WP.data.contentById(id) : null;

    WP.loadRegion(region, function () {
      if (!content) {
        WP.showEmpty(region, '内容不存在',
          '这个链接指向的内容不在演示数据里（可用 detail.html?id=随便写 演示本空态）。',
          '返回发现页', function () { window.location.href = 'discover.html'; });
        if (finishLink) finishLink.hidden = true;
        return;
      }
      renderDetail(content);
    }, { kind: 'card', errorTitle: '内容加载失败' });

    if (finishLink) {
      finishLink.addEventListener('click', function () {
        if (!content) return;
        /* 静默写入学习记录后由链接默认行为跳转任务页（Toast 随页面卸载无意义） */
        WP.recordStudy(content.id);
      });
    }
  }

  function renderDetail(c) {
    var region = document.getElementById('detail-region');
    var cat = DATA.cats[c.cat];

    var head = el('div', 'detail-head');
    var chips = el('p', 'row-wrap');
    chips.appendChild(el('span', 'chip chip-cat', cat.name));
    chips.appendChild(el('span', 'chip chip-age', c.age));
    head.appendChild(chips);
    head.appendChild(el('h2', 'detail-title', c.title));
    head.appendChild(el('p', 'detail-source', c.source));
    region.appendChild(head);

    var body = el('div', 'detail-body');
    c.body.forEach(function (part) {
      if (part.type === 'poem') {
        body.appendChild(el('p', 'poem-line', part.text));
      } else {
        body.appendChild(el('p', null, part.text));
      }
    });
    region.appendChild(body);

    /* 字词注释折叠区 */
    var notes = el('details', 'notes-box mt-4');
    var summary = el('summary');
    summary.appendChild(WP.icon('i-book'));
    summary.appendChild(el('span', null, '字词注释（' + c.notes.length + ' 条）'));
    notes.appendChild(summary);
    var dl = el('dl', 'notes-list');
    c.notes.forEach(function (n) {
      var item = el('div');
      item.appendChild(el('dt', null, n.term));
      item.appendChild(el('dd', null, n.explain));
      dl.appendChild(item);
    });
    notes.appendChild(dl);
    region.appendChild(notes);

    /* 听一听占位（保持可聚焦可激活，给出 Toast 说明） */
    var audio = el('div', 'audio-box');
    var audioBtn = el('button', 'btn btn-secondary');
    audioBtn.type = 'button';
    audioBtn.appendChild(WP.icon('i-play'));
    audioBtn.appendChild(el('span', null, '听一听 · ' + c.audio));
    audioBtn.addEventListener('click', function () {
      WP.toast('原型不包含真实音频，正式版将提供朗读伴学');
      WP.announce('原型不包含真实音频');
    });
    audio.appendChild(audioBtn);
    audio.appendChild(el('p', 'audio-hint', DATA.copy.audioHint));
    region.appendChild(audio);

    /* 随堂问答 */
    var quizSec = el('section', 'mt-4');
    quizSec.setAttribute('aria-labelledby', 'quiz-h');
    quizSec.appendChild(el('h3', 'section-title', '随堂问答'));
    quizSec.appendChild(el('p', 'muted small mt-2', '每题答对即锁定并计入成长档案；答错可以再想一想。'));

    c.quiz.forEach(function (item, qi) {
      quizSec.appendChild(buildQuizQ(c, item, qi));
    });
    region.appendChild(quizSec);
  }

  function buildQuizQ(content, item, qi) {
    var box = el('div', 'quiz-q mt-3');
    box.appendChild(el('h4', null, '第 ' + (qi + 1) + ' 题'));
    box.appendChild(el('p', 'quiz-prompt', item.q));

    var locked = false;
    var ul = el('ul', 'quiz-options');
    var feedback = el('p', 'quiz-feedback');
    feedback.tabIndex = -1;

    function setMark(btn, state) {
      var mark = btn.querySelector('.quiz-mark');
      mark.textContent = '';
      if (state === 'right') mark.appendChild(WP.icon('i-check'));
      else if (state === 'wrong') mark.appendChild(WP.icon('i-cross'));
      else mark.textContent = ['A', 'B', 'C', 'D'][state] || '';
    }

    var optionButtons = [];

    item.options.forEach(function (opt, oi) {
      var li = el('li');
      var btn = el('button', 'quiz-option');
      btn.type = 'button';
      var mark = el('span', 'quiz-mark', ['A', 'B', 'C', 'D'][oi] || '?');
      btn.appendChild(mark);
      btn.appendChild(el('span', 'quiz-text', opt));
      btn.addEventListener('click', function () {
        if (locked) return;
        if (oi === item.answer) {
          locked = true;
          btn.classList.add('is-right');
          setMark(btn, 'right');
          feedback.className = 'quiz-feedback is-ok';
          feedback.textContent = '回答正确！' + (qi === 0 ? '真棒，继续保持！' : '又答对一题！');
          optionButtons.forEach(function (b) {
            b.disabled = true;
            if (b !== btn) setMark(b, 'x');
          });
          explain.open = true;
          WP.recordQuiz(content.id, qi);
          WP.announce('第' + (qi + 1) + '题回答正确');
          feedback.focus();
        } else {
          btn.classList.add('is-wrong');
          setMark(btn, 'wrong');
          feedback.className = 'quiz-feedback is-bad';
          feedback.textContent = '不对哦，再想一想，可以换一个答案。';
          WP.announce('第' + (qi + 1) + '题回答错误，可以再选一次');
          feedback.focus();
        }
      });
      li.appendChild(btn);
      optionButtons.push(btn);
      ul.appendChild(li);
    });

    box.appendChild(ul);
    box.appendChild(feedback);

    var explain = el('details', 'quiz-explain mt-2');
    var esum = el('summary');
    esum.appendChild(WP.icon('i-info'));
    esum.appendChild(el('span', null, '查看解析'));
    explain.appendChild(esum);
    explain.appendChild(el('p', null, item.explain));
    box.appendChild(explain);

    return box;
  }

  /* ---------- P4 任务（含 P5 打卡确认弹层） ---------- */

  function initTasks() {
    var region = document.getElementById('tasks-region');
    if (region) {
      WP.loadRegion(region, renderTasks, { kind: 'list', errorTitle: '任务加载失败' });
    } else {
      renderTasks();
    }

    bindCheckinDialog();
  }

  function visibleTasks(state) {
    var disabled = state.disabledTaskIds;
    var preset = DATA.tasks.filter(function (t) { return disabled.indexOf(t.id) === -1; });
    var custom = state.customTasks.filter(function (t) { return disabled.indexOf(t.id) === -1; });
    return preset.concat(custom);
  }

  function renderTasks() {
    var region = document.getElementById('tasks-region');
    var state = WP.store.get();
    var tasks = visibleTasks(state);

    region.textContent = '';

    if (!tasks.length) {
      WP.showEmpty(region, '今日暂无任务',
        '任务可能都被家长下架了。请家长在「家长中心」重新开启，或先去发现页学点新知识。',
        '去家长中心', function () { window.location.href = 'parent.html'; });
      updateProgress(state, 0);
      return;
    }

    var groups = ['learn', 'habit', 'family'];
    groups.forEach(function (g) {
      var list = tasks.filter(function (t) { return t.group === g; });
      if (!list.length) return;
      var meta = DATA.taskGroups[g];

      var group = el('section', 'task-group');
      group.setAttribute('aria-labelledby', 'tg-' + g);
      var head = el('h3', 'task-group-title');
      head.id = 'tg-' + g;
      head.appendChild(WP.icon(meta.icon));
      head.appendChild(el('span', null, meta.name + '（' + list.length + '）'));
      group.appendChild(head);

      var ul = el('ul', 'task-list');
      list.forEach(function (t) {
        ul.appendChild(buildTaskCard(state, t));
      });
      group.appendChild(ul);
      region.appendChild(group);
    });

    updateProgress(state, tasks.length);
  }

  function buildTaskCard(state, t) {
    var done = state.doneTasks.indexOf(t.id) !== -1;
    var li = el('li');
    var label = el('label', 'task-card' + (done ? ' is-done' : ''));

    var input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'task-check';
    input.checked = done;
    input.dataset.taskId = t.id;
    label.appendChild(input);

    var box = el('span', 'task-box');
    box.appendChild(WP.icon('i-check'));
    label.appendChild(box);

    var body = el('span', 'task-body');
    body.appendChild(el('span', 'task-title', t.title));
    body.appendChild(el('span', 'task-desc', t.desc));
    var stamp = el('span', 'task-stamp');
    stamp.appendChild(WP.icon('i-star'));
    stamp.appendChild(el('span', null, '可得印章：' + t.stampName));
    body.appendChild(stamp);
    label.appendChild(body);

    var stateWrap = el('span', 'task-state');
    var chipDone = el('span', 'chip chip-ok');
    chipDone.appendChild(WP.icon('i-check'));
    chipDone.appendChild(el('span', null, '已完成'));
    var chipPending = el('span', 'chip chip-pending chip-muted', '待打卡');
    stateWrap.appendChild(chipDone);
    stateWrap.appendChild(chipPending);
    label.appendChild(stateWrap);

    input.addEventListener('change', function () {
      if (input.checked) {
        /* 先还原为未勾选，经弹层确认后再入账（P5 打卡确认） */
        input.checked = false;
        openCheckinDialog(t, input);
      } else {
        /* 取消勾选：从今日完成列表移除（当日印章保留，连续天数不回退） */
        WP.store.update(function (s) {
          var i = s.doneTasks.indexOf(t.id);
          if (i !== -1) s.doneTasks.splice(i, 1);
        });
        label.classList.remove('is-done');
        var st = WP.store.get();
        updateProgress(st, visibleTasks(st).length);
        WP.toast('已取消勾选「' + t.title + '」（今日印章保留）');
        WP.announce('已取消勾选' + t.title);
      }
    });

    li.appendChild(label);
    return li;
  }

  function updateProgress(state, total) {
    var done = state.doneTasks.length;
    var C = 2 * Math.PI * 34; /* 与 tasks.html 中 r=34 一致 */

    var ringBar = document.getElementById('ring-bar');
    var ringNum = document.getElementById('ring-num');
    var ringSvg = document.getElementById('ring-svg');
    var ringSub = document.getElementById('ring-sub');
    var streakLine = document.getElementById('streak-line');

    if (ringBar) ringBar.setAttribute('stroke-dashoffset', String(C * Math.max(0, 1 - (total ? done / total : 0))));
    if (ringNum) ringNum.textContent = done + '/' + total;
    if (ringSvg) ringSvg.setAttribute('aria-label', '今日任务完成 ' + done + ' / ' + total);
    if (ringSub) ringSub.textContent = '已完成 ' + done + ' / ' + total + '，每完成一项得一枚印章';
    if (streakLine) {
      streakLine.textContent = '';
      streakLine.appendChild(WP.icon('i-flame'));
      streakLine.appendChild(el('span', null, '连续打卡 ' + state.streak + ' 天 · 已集印章 ' + state.counters.stamp + ' 枚'));
    }
  }

  /* ---- P5：打卡确认弹层 ---- */

  var pendingCheckin = null; /* { task, input } */

  function bindCheckinDialog() {
    var confirmBtn = document.getElementById('chk-confirm');
    var skipBtn = document.getElementById('chk-skip');
    var okBtn = document.getElementById('chk-ok');

    if (confirmBtn) {
      confirmBtn.addEventListener('click', function () {
        if (!pendingCheckin) return;
        /* 防重入：一次确认只入账一次（成功态后按钮不可再触发入账） */
        var current = pendingCheckin;
        pendingCheckin = null;
        applyCheckin(current.task, current.input);
      });
    }
    if (skipBtn) {
      skipBtn.addEventListener('click', function () {
        if (!pendingCheckin) return; /* 已确认/已中断后不再触发“中断”语义 */
        pendingCheckin = null;
        WP.dialog.close('checkin');
        WP.toast('已中断本次打卡，任务保持未完成，随时可以再来');
        WP.announce('已中断本次打卡');
      });
    }
    if (okBtn) {
      okBtn.addEventListener('click', function () {
        WP.dialog.close('checkin');
      });
    }
  }

  function openCheckinDialog(task, input) {
    pendingCheckin = { task: task, input: input };

    var title = document.getElementById('chk-task-title');
    var desc = document.getElementById('chk-desc');
    var stamp = document.getElementById('chk-stamp');
    var confirmState = document.getElementById('chk-confirm-state');
    var confirmFoot = document.getElementById('chk-confirm-foot');
    var success = document.getElementById('chk-success');
    var badgeLine = document.getElementById('chk-badge');

    if (title) title.textContent = task.title;
    if (desc) desc.textContent = task.desc;
    if (stamp) {
      stamp.textContent = '';
      stamp.appendChild(WP.icon('i-star'));
      stamp.appendChild(el('span', null, '确认后可获得：' + task.stampName));
    }
    if (badgeLine) badgeLine.hidden = true;
    if (confirmState) confirmState.hidden = false;
    if (confirmFoot) confirmFoot.hidden = false;
    if (success) success.hidden = true;

    WP.dialog.open('checkin', input);
  }

  function applyCheckin(task, input) {
    var newlyUnlocked = [];
    var stampNew = false;

    var state = WP.store.update(function (s) {
      if (s.doneTasks.indexOf(task.id) === -1) s.doneTasks.push(task.id);

      /* 今日首次打卡：入账日期 + 连续天数 +1（D6 相对演示日期） */
      if (s.lastCheckinDate !== WP.dates.today) {
        s.checkins.push(WP.dates.today);
        s.lastCheckinDate = WP.dates.today;
        s.streak += 1;
      }

      /* 印章/亲子计数/时间轴按「任务 × 当日」幂等入账（与勾选态解耦：
         取消勾选保留当日印章，重复确认不重复发放、不重复追加时间轴） */
      if (!s.stampedTaskIds) s.stampedTaskIds = [];
      stampNew = s.stampedTaskIds.indexOf(task.id) === -1;
      if (stampNew) {
        s.stampedTaskIds.push(task.id);
        s.counters.stamp += 1;
        if (task.group === 'family') s.counters.family += 1;

        s.timelineExtra.push({
          date: WP.dates.today,
          type: 'checkin',
          title: '完成「' + task.title + '」',
          desc: '获得印章「' + task.stampName + '」'
        });
      }

      newlyUnlocked = WP.badges.evaluate(s);
    });

    /* 更新列表项状态 */
    input.checked = true;
    var card = input.closest('.task-card');
    if (card) card.classList.add('is-done');
    updateProgress(state, visibleTasks(state).length);
    renderStreakBarIfPresent();

    /* 弹层切换到成功态（印章入账动效） */
    var confirmState = document.getElementById('chk-confirm-state');
    var confirmFoot = document.getElementById('chk-confirm-foot');
    var success = document.getElementById('chk-success');
    var result = document.getElementById('chk-result');
    var streak = document.getElementById('chk-streak');
    var badgeLine = document.getElementById('chk-badge');
    var seal = document.getElementById('chk-seal');
    var okBtn = document.getElementById('chk-ok');

    if (seal) {
      seal.classList.remove('stamp-pop');
      /* 强制重启动画（reduce 分支由 CSS 直接呈现最终态，AC-16） */
      void seal.offsetWidth;
      seal.classList.add('stamp-pop');
    }
    if (result) {
      result.textContent = '';
      result.appendChild(WP.icon('i-check'));
      result.appendChild(el('span', null, stampNew
        ? '打卡成功，获得印章「' + task.stampName + '」'
        : '今日「' + task.title + '」已在打卡册，进度保持不变'));
    }
    if (streak) {
      streak.textContent = '连续打卡 ' + state.streak + ' 天 · 今日已完成 ' +
        state.doneTasks.length + ' / ' + visibleTasks(state).length;
    }
    if (badgeLine) {
      if (newlyUnlocked.length) {
        badgeLine.textContent = '';
        badgeLine.appendChild(WP.icon('i-medal'));
        badgeLine.appendChild(el('span', null,
          '解锁徽章「' + newlyUnlocked.map(function (b) { return b.name; }).join('」「') + '」'));
        badgeLine.hidden = false;
      } else {
        badgeLine.hidden = true;
      }
    }
    if (confirmState) confirmState.hidden = true;
    if (confirmFoot) confirmFoot.hidden = true;
    if (success) success.hidden = false;
    if (okBtn) okBtn.focus();

    WP.toast(stampNew
      ? '打卡成功：' + task.title
      : '「' + task.title + '」今日已在打卡册，进度保持不变');
    WP.announce(stampNew
      ? '打卡成功，获得印章' + task.stampName + '，连续打卡 ' + state.streak + ' 天' +
        (newlyUnlocked.length ? '，解锁徽章' + newlyUnlocked.map(function (b) { return b.name; }).join('、') : '')
      : '「' + task.title + '」今日已在打卡册，进度保持不变');
  }

  function renderStreakBarIfPresent() {
    if (document.getElementById('streak-bar')) renderStreakBar();
  }

  /* ---------- P6 成长档案 ---------- */

  function initGrowth() {
    var region = document.getElementById('growth-region');
    if (region) {
      WP.loadRegion(region, renderGrowth, { kind: 'card', errorTitle: '成长档案加载失败' });
    }
  }

  function renderGrowth() {
    var region = document.getElementById('growth-region');
    var state = WP.store.get();

    region.textContent = '';

    /* 档案头 */
    var profile = el('div', 'card profile-card');
    var avatar = el('span', 'profile-avatar');
    avatar.appendChild(WP.icon('i-sprout'));
    profile.appendChild(avatar);
    var pInfo = el('div');
    pInfo.appendChild(el('p', 'profile-name', '小文'));
    pInfo.appendChild(el('p', 'profile-meta', '8 岁 · 三年级 · 连续打卡 ' + state.streak + ' 天'));
    profile.appendChild(pInfo);
    var editBtn = el('button', 'btn btn-quiet');
    editBtn.type = 'button';
    editBtn.textContent = '编辑';
    editBtn.addEventListener('click', function () {
      WP.toast('原型示意：档案编辑将在正式版本提供');
    });
    profile.appendChild(editBtn);
    region.appendChild(profile);

    /* 本周统计（三卡） */
    var statSec = el('section', 'mt-4');
    statSec.setAttribute('aria-labelledby', 'stat-h');
    var statH = el('h2', 'section-title', '本周统计');
    statH.id = 'stat-h';
    statSec.appendChild(statH);

    var weekCheckins = state.checkins.filter(WP.dates.inWeek).length;
    var weekStudy = state.studied.filter(function (r) { return WP.dates.inWeek(r.date); }).length;

    var grid = el('div', 'stat-grid');
    [
      { num: weekStudy, label: '学习篇数' },
      { num: weekCheckins, label: '打卡天数' },
      { num: state.counters.stamp, label: '印章数' }
    ].forEach(function (s) {
      var card = el('div', 'stat-card');
      card.appendChild(el('p', 'stat-num', String(s.num)));
      card.appendChild(el('p', 'stat-label', s.label));
      grid.appendChild(card);
    });
    statSec.appendChild(grid);
    region.appendChild(statSec);

    /* 成长时间轴 + 筛选分段 */
    var tlSec = el('section', 'mt-4');
    tlSec.setAttribute('aria-labelledby', 'tl-h');
    var tlH = el('h2', 'section-title', '成长时间轴');
    tlH.id = 'tl-h';
    tlSec.appendChild(tlH);

    var seg = el('div', 'seg');
    seg.setAttribute('role', 'tablist');
    seg.setAttribute('aria-label', '时间轴筛选');
    var FILTERS = [
      { key: 'all', label: '全部' },
      { key: 'checkin', label: '打卡' },
      { key: 'badge', label: '印章' }
    ];
    FILTERS.forEach(function (f, i) {
      var tab = el('button', 'seg-tab');
      tab.type = 'button';
      tab.id = 'tlt-' + f.key;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      tab.setAttribute('aria-controls', 'timeline-wrap');
      tab.tabIndex = i === 0 ? 0 : -1;
      tab.textContent = f.label;
      seg.appendChild(tab);
    });
    tlSec.appendChild(seg);

    var tlWrap = el('div');
    tlWrap.id = 'timeline-wrap';
    tlWrap.setAttribute('role', 'tabpanel');
    tlWrap.setAttribute('aria-labelledby', 'tlt-all');
    tlWrap.tabIndex = 0;
    tlSec.appendChild(tlWrap);
    region.appendChild(tlSec);

    /* 去徽章墙入口 */
    var unlockedCount = Object.keys(state.badges).filter(function (k) { return state.badges[k].unlocked; }).length;
    var entryText = '徽章墙 · 已收集 ' + unlockedCount + ' / ' + DATA.badges.length + ' 枚';
    var entry = el('a', 'card card-link mt-4');
    entry.href = 'badges.html';
    /* 可访问名包含可见文字（Label in Name，WCAG 2.5.3） */
    entry.setAttribute('aria-label', entryText + '，去徽章墙查看');
    var entryRow = el('p', 'row-wrap');
    entryRow.appendChild(WP.icon('i-medal'));
    entryRow.appendChild(el('span', null, entryText));
    entryRow.appendChild(WP.icon('i-chev', 'icon chevron'));
    entry.appendChild(entryRow);
    region.appendChild(entry);

    /* 时间轴渲染 + 筛选交互 */
    function renderTimeline(filterKey, silent) {
      var all = DATA.timeline.concat(state.timelineExtra).sort(function (a, b) {
        return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      });
      var items = filterKey === 'all' ? all : all.filter(function (r) { return r.type === filterKey; });

      tlWrap.textContent = '';
      tlWrap.setAttribute('aria-labelledby', 'tlt-' + filterKey);

      if (!items.length) {
        WP.showEmpty(tlWrap, filterKey === 'badge' ? '本周还没有印章记录' : '本周还没有记录',
          filterKey === 'badge'
            ? '完成任务即可收集印章，解锁的徽章会出现在这里。'
            : '换一个筛选看看，或去完成任务创造新记录。');
        return;
      }

      var TYPE_LABEL = { checkin: ['chip-cat', '打卡'], study: ['chip-age', '学习'], badge: ['chip-gold', '印章'] };
      var ul = el('ul', 'timeline');
      items.forEach(function (r) {
        var li = el('li', 'timeline-item type-' + r.type);
        var dot = el('span', 'timeline-dot');
        dot.setAttribute('aria-hidden', 'true');
        li.appendChild(dot);
        var head = el('p', 'timeline-head');
        var typeMeta = TYPE_LABEL[r.type] || ['chip-muted', '记录'];
        head.appendChild(el('span', 'chip ' + typeMeta[0], typeMeta[1]));
        head.appendChild(el('span', 'timeline-date', fmtDate(r.date)));
        li.appendChild(head);
        li.appendChild(el('p', 'timeline-title', r.title));
        if (r.desc) li.appendChild(el('p', 'timeline-desc', r.desc));
        ul.appendChild(li);
      });
      tlWrap.appendChild(ul);

      if (!silent) WP.announce('时间轴已切换，共 ' + items.length + ' 条记录');
    }

    WP.tabs(seg, function (i) {
      renderTimeline(FILTERS[i].key);
    });
    renderTimeline('all', true);
  }

  /* ---------- P7 徽章墙 ---------- */

  function initBadges() {
    var region = document.getElementById('badges-region');
    if (region) {
      WP.loadRegion(region, renderBadges, { kind: 'grid', errorTitle: '徽章加载失败' });
    }
    bindBadgeDialog();
  }

  function renderBadges() {
    var region = document.getElementById('badges-region');
    var state = WP.store.get();

    region.textContent = '';
    var grid = el('ul', 'badge-grid');

    DATA.badges.forEach(function (b) {
      var rec = state.badges[b.id];
      var unlocked = !!(rec && rec.unlocked);

      var li = el('li');
      var btn = el('button', 'badge-card ' + (unlocked ? 'is-unlocked' : 'is-locked'));
      btn.type = 'button';
      btn.setAttribute('aria-haspopup', 'dialog');

      var medal = el('span', 'badge-medal');
      medal.appendChild(WP.icon(unlocked ? b.glyph : 'i-lock'));
      btn.appendChild(medal);

      btn.appendChild(el('span', 'badge-name', b.name));

      var stateLine = el('span', 'badge-state');
      if (unlocked) {
        stateLine.appendChild(WP.icon('i-check'));
        stateLine.appendChild(el('span', null, '已解锁 · ' + (rec.date || '').slice(5).replace('-', '/')));
      } else {
        stateLine.appendChild(WP.icon('i-lock'));
        stateLine.appendChild(el('span', null, '未解锁'));
      }
      btn.appendChild(stateLine);

      btn.addEventListener('click', function () {
        openBadgeDialog(b, unlocked, rec);
      });

      li.appendChild(btn);
      grid.appendChild(li);
    });

    region.appendChild(grid);
  }

  function bindBadgeDialog() {
    /* 弹层底部“好的”按钮用 data-dialog-close 统一关闭 */
  }

  function openBadgeDialog(b, unlocked, rec) {
    var iconWrap = document.getElementById('bd-icon');
    var name = document.getElementById('bd-name');
    var stateLine = document.getElementById('bd-state');
    var cond = document.getElementById('bd-cond');
    var date = document.getElementById('bd-date');

    if (iconWrap) {
      iconWrap.className = 'badge-medal' + (unlocked ? ' is-unlocked' : ' is-locked');
      iconWrap.textContent = '';
      iconWrap.appendChild(WP.icon(unlocked ? b.glyph : 'i-lock'));
    }
    if (name) name.textContent = b.name;
    if (stateLine) {
      stateLine.textContent = '';
      var chip = el('span', 'chip ' + (unlocked ? 'chip-ok' : 'chip-muted'));
      chip.textContent = unlocked ? '已解锁' : '未解锁';
      stateLine.appendChild(chip);
    }
    if (cond) cond.textContent = '获得条件：' + b.condition + '。' + b.desc;
    if (date) {
      date.textContent = unlocked
        ? '获得日期：' + fmtDate(rec.date || WP.dates.today)
        : '获得日期：解锁后自动记录';
    }

    WP.dialog.open('badge');
  }

  /* ---------- P8 家长中心 ---------- */

  var GATE_ANSWER = '43'; /* 固定可复算（design.md §4.2 P8） */

  function initParent() {
    var gateOpen = document.getElementById('gate-open');
    var gateConfirm = document.getElementById('gate-confirm');
    var gateInput = document.getElementById('gate-input');
    var gateError = document.getElementById('gate-error');
    var gateCard = document.getElementById('parent-gate');
    var content = document.getElementById('parent-content');
    var lockBtn = document.getElementById('gate-lock');

    if (gateOpen) {
      gateOpen.addEventListener('click', function () {
        if (gateError) gateError.textContent = '';
        if (gateInput) {
          gateInput.value = '';
          gateInput.removeAttribute('aria-invalid');
        }
        WP.dialog.open('gate', gateOpen);
      });
    }

    function verify() {
      var val = gateInput ? gateInput.value.trim() : '';
      if (val === GATE_ANSWER) {
        WP.dialog.close('gate');
        if (gateCard) gateCard.hidden = true;
        if (content) {
          content.hidden = false;
          var firstH = content.querySelector('h2');
          if (firstH) firstH.focus();
        }
        var status = document.getElementById('gate-status');
        if (status) status.hidden = false;
        WP.toast('验证通过，已进入家长中心');
        WP.announce('验证通过，已进入家长中心');
      } else {
        if (gateError) gateError.textContent = '答案不对，再算一算。';
        if (gateInput) gateInput.setAttribute('aria-invalid', 'true');
        WP.announce('答案不对，请重新输入');
        if (gateInput) gateInput.focus();
      }
    }

    if (gateConfirm) gateConfirm.addEventListener('click', verify);
    if (gateInput) {
      /* 错误清空挂在输入事件：Enter 提交后写入的内联错误不会被同一次按键清掉（键盘/鼠标行为一致） */
      gateInput.addEventListener('input', function () {
        if (gateError) gateError.textContent = '';
        gateInput.removeAttribute('aria-invalid');
      });
      gateInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          verify();
        }
      });
    }

    if (lockBtn) {
      lockBtn.addEventListener('click', function () {
        if (content) content.hidden = true;
        if (gateCard) gateCard.hidden = false;
        var status = document.getElementById('gate-status');
        if (status) status.hidden = true;
        WP.toast('已退出家长中心，重新进入需要验证');
      });
    }

    /* 周报：带骨架/错误态（P8 状态矩阵） */
    var report = document.getElementById('report-region');
    if (report) {
      WP.loadRegion(report, renderReport, { kind: 'card', errorTitle: '周报加载失败' });
    }

    renderManage();
    bindTaskForm();
    bindPrivacyEntries();
  }

  function renderReport() {
    var region = document.getElementById('report-region');
    var state = WP.store.get();

    var weekCheckins = state.checkins.filter(WP.dates.inWeek).length;
    var weekStudy = state.studied.filter(function (r) { return WP.dates.inWeek(r.date); }).length;
    var weekBadges = Object.keys(state.badges).filter(function (k) {
      var rec = state.badges[k];
      return rec.unlocked && rec.date && WP.dates.inWeek(rec.date);
    }).length;

    region.textContent = '';
    var card = el('div', 'card report-card');

    [
      ['本周打卡天数', weekCheckins + ' 天'],
      ['本周学习篇数', weekStudy + ' 篇'],
      ['本周新增徽章', weekBadges + ' 枚']
    ].forEach(function (row) {
      var p = el('p', 'report-row');
      p.appendChild(el('span', null, row[0]));
      p.appendChild(el('b', null, row[1]));
      card.appendChild(p);
    });

    var tip = el('p', 'muted small mt-2', '周报数据相对演示日期 ' + WP.dates.today + ' 计算，来自本机演示存档。');
    card.appendChild(tip);
    region.appendChild(card);
  }

  function renderManage() {
    var region = document.getElementById('manage-region');
    var state = WP.store.get();
    if (!region) return;

    region.textContent = '';
    var disabled = state.disabledTaskIds;

    /* 预置任务 */
    var presetHead = el('h3', null, '预置任务（' + DATA.tasks.length + '）');
    region.appendChild(presetHead);
    var presetList = el('ul', 'manage-list');
    DATA.tasks.forEach(function (t) {
      presetList.appendChild(buildManageItem(state, t, true));
    });
    region.appendChild(presetList);

    /* 自定义任务（空态：AC-04）——空态用独立容器承载，避免清空预置列表 */
    var customHead = el('h3', 'mt-4', '自定义任务（' + state.customTasks.length + '）');
    region.appendChild(customHead);

    var customWrap = el('div');
    region.appendChild(customWrap);

    if (!state.customTasks.length) {
      WP.showEmpty(customWrap, '还没有自定义任务', '用下方表单添加一条任务，它会立即出现在「任务」页的今日列表里。');
    } else {
      var customList = el('ul', 'manage-list');
      state.customTasks.forEach(function (t) {
        customList.appendChild(buildManageItem(state, t, false));
      });
      customWrap.appendChild(customList);
    }
  }

  function buildManageItem(state, t, isPreset) {
    var isDisabled = state.disabledTaskIds.indexOf(t.id) !== -1;
    var li = el('li', 'manage-item' + (isDisabled ? ' is-disabled' : ''));

    var info = el('div', 'manage-info');
    info.appendChild(el('span', 'manage-name', t.title));
    var meta = el('span', 'manage-meta');
    meta.appendChild(el('span', 'chip chip-age', DATA.taskGroups[t.group] ? DATA.taskGroups[t.group].name : '学习'));
    meta.appendChild(el('span', null, isPreset ? '预置任务' : '家长添加'));
    meta.appendChild(el('span', null, isDisabled ? '已下架 · 今日列表不显示' : '已上架 · 今日列表显示'));
    info.appendChild(meta);
    li.appendChild(info);

    var sw = el('button', 'switch');
    sw.type = 'button';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-checked', isDisabled ? 'false' : 'true');
    /* 可访问名包含控件可见文字「已上架/已下架」（Label in Name，WCAG 2.5.3） */
    sw.setAttribute('aria-label', (isDisabled ? '已下架，点击上架任务：' : '已上架，点击下架任务：') + t.title);

    var track = el('span', 'switch-track');
    track.setAttribute('aria-hidden', 'true');
    track.appendChild(el('span', 'switch-thumb'));
    sw.appendChild(track);

    var swLabel = el('span', null, isDisabled ? '已下架' : '已上架');
    sw.appendChild(swLabel);

    sw.addEventListener('click', function () {
      WP.store.update(function (s) {
        var i = s.disabledTaskIds.indexOf(t.id);
        if (i === -1) s.disabledTaskIds.push(t.id);
        else s.disabledTaskIds.splice(i, 1);
      });
      var nowDisabled = WP.store.get().disabledTaskIds.indexOf(t.id) !== -1;
      WP.toast(nowDisabled
        ? '已下架「' + t.title + '」，任务页今日列表不再显示'
        : '已上架「' + t.title + '」，已回到任务页今日列表');
      WP.announce(nowDisabled ? '已下架' + t.title : '已上架' + t.title);
      renderManage();
    });

    li.appendChild(sw);

    if (!isPreset) {
      var del = el('button', 'btn-delete');
      del.type = 'button';
      del.textContent = '删除';
      del.setAttribute('aria-label', '删除任务：' + t.title);
      del.addEventListener('click', function () {
        WP.store.update(function (s) {
          var i = s.customTasks.findIndex(function (c) { return c.id === t.id; });
          if (i !== -1) s.customTasks.splice(i, 1);
        });
        WP.toast('已删除「' + t.title + '」');
        WP.announce('已删除任务' + t.title);
        renderManage();
      });
      li.appendChild(del);
    }

    return li;
  }

  function bindTaskForm() {
    var form = document.getElementById('task-form');
    var nameInput = document.getElementById('task-name');
    var typeSelect = document.getElementById('task-type');
    var error = document.getElementById('task-name-error');
    if (!form || !nameInput) return;

    function clearError() {
      if (error) error.textContent = '';
      nameInput.removeAttribute('aria-invalid');
    }

    nameInput.addEventListener('input', clearError);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nameInput.value.trim();
      if (!name) {
        if (error) error.textContent = '请输入任务名称（10 字以内效果最佳）。';
        nameInput.setAttribute('aria-invalid', 'true');
        nameInput.focus();
        WP.announce('任务名称不能为空');
        return;
      }
      if (name.length > 20) {
        if (error) error.textContent = '任务名称太长了（最多 20 字）。';
        nameInput.setAttribute('aria-invalid', 'true');
        nameInput.focus();
        return;
      }

      WP.store.update(function (s) {
        /* ID 防碰撞：按已占用序号顺延，删除后再新增不会复用序号（否则按 ID 匹配的
           删除/下架/勾选会互相串扰） */
        var seq = 1;
        var candidate = 'custom-' + seq + '-' + WP.dates.today;
        while (s.customTasks.some(function (c) { return c.id === candidate; })) {
          seq += 1;
          candidate = 'custom-' + seq + '-' + WP.dates.today;
        }
        s.customTasks.push({
          id: candidate,
          group: typeSelect ? typeSelect.value : 'learn',
          title: name,
          desc: '家长自定义任务，完成后可得印章。',
          stampName: '自定义印章'
        });
      });

      WP.toast('已添加「' + name + '」，去任务页看看吧');
      WP.announce('已添加任务' + name);
      nameInput.value = '';
      clearError();
      renderManage();
    });
  }

  function bindPrivacyEntries() {
    var buttons = document.querySelectorAll('[data-demo-entry]');
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        WP.toast('原型示意：「' + btn.getAttribute('data-demo-entry') + '」将在正式版本提供');
        WP.announce('原型示意功能');
      });
    });
  }

  /* ---------- 通用：data-dialog-close 关闭按钮 ---------- */
  function bindDialogCloseButtons() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-dialog-close]') : null;
      if (!btn) return;
      var dlg = btn.closest('dialog');
      if (dlg && dlg.open) WP.dialog.close(dlg.getAttribute('data-dialog'));
    });
  }

  /* ---------- 启动 ---------- */

  function boot() {
    WP.mountShell();
    bindDialogCloseButtons();
    WP.mountTabbar();
    var page = document.body.getAttribute('data-page');
    var init = {
      index: initIndex,
      home: initHome,
      discover: initDiscover,
      detail: initDetail,
      tasks: initTasks,
      growth: initGrowth,
      badges: initBadges,
      parent: initParent
    }[page];
    if (typeof init === 'function') init();
  }

  boot();
})();
