/*
 * DJ Spark Productions: wedding planning form enhancer for DJ Event Planner (DJEP).
 * Loaded from a Comment item in the planning form. Every answer is still stored in
 * DJEP's own form fields; this script only changes how the form is shown.
 * If anything here fails, the page falls back to DJEP's plain form.
 */
(function () {
  'use strict';

  var VERSION = '0.5.0';
  if (window.__djspPortal) return; // load once
  window.__djspPortal = VERSION;

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function store(key, val) {
    try {
      if (val === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, val);
    } catch (e) { return null; }
  }

  ready(function () {
    // Two DJEP layouts: the newer div layout (form preview) and the older table
    // layout used inside the logged-in client portal.
    var main = document.getElementById('form_maincontainer');
    var portal = false;
    if (!main) {
      var t = $('form table[id^="planning_form_table_"]');
      var d = $('form div[id^="planning_form_table_"]');
      if (t) {
        main = t.closest('form');
        portal = true;
      } else if (d) {
        // Phones get DJEP's mobile portal, which uses the div layout inside the form.
        main = d.closest('form');
      } else { window.__djspStatus = 'no planner form found'; return; }
    }
    try {
      if (portal) normalizePortal(main);
      init(main);
      window.__djspStatus = 'ok';
    } catch (err) {
      window.__djspStatus = 'error: ' + (err && err.message) + ' @ ' + String(err && err.stack || '').split('\n').slice(0, 3).join(' | ');
      // Fall back to DJEP's plain form.
      document.documentElement.classList.remove('djsp');
      if (window.console) console.warn('[djsp] disabled:', err);
    }
  });

  // Reshape the portal's table layout into the same classes the div layout uses,
  // so one set of styles and logic covers both. Inputs never leave the form.
  function normalizePortal(form) {
    $$('table[id^="planning_form_table_"]', form).forEach(function (table) {
      var wrap = el('div', 'djsp-ptable-wrap');
      wrap.id = 'djsp_' + table.id;
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
      wrap.setAttribute('data-djsp-section', '1');
      table.classList.add('djsp-ptable');
      var head = $('td.djep-form-sections', table);
      if (head) head.classList.add('new_tableheader');
      $$('tr[id^="question_row_id_"]', table).forEach(function (tr) {
        tr.classList.add('form-group');
        var cells = Array.prototype.filter.call(tr.children, function (c) { return c.tagName === 'TD'; });
        if (!tr.querySelector('input,select,textarea')) { tr.classList.add('djsp-comment'); return; }
        if (cells.length >= 2 && !cells[0].querySelector('input,select,textarea')) {
          cells[0].classList.add('questiontitle');
          return;
        }
        // Single cell: the title is the text before the first <br>.
        var td = cells[0];
        var p = el('p', 'questiontitle');
        while (td.firstChild && td.firstChild.nodeName !== 'BR' && td.firstChild.nodeName !== 'TABLE' &&
               !(td.firstChild.nodeType === 1 && td.firstChild.matches('input,select,textarea'))) {
          p.appendChild(td.firstChild);
        }
        if (td.firstChild && td.firstChild.nodeName === 'BR') td.removeChild(td.firstChild);
        while (td.firstChild && td.firstChild.nodeType === 3 && !td.firstChild.textContent.replace(/ /g, ' ').trim()) {
          td.removeChild(td.firstChild);
        }
        if (p.textContent.trim()) td.insertBefore(p, td.firstChild);
        // Radio/checkbox answers: wrap each control with its label text so they become tappable pills.
        $$('input[type="radio"],input[type="checkbox"]', td).forEach(function (inp) {
          if (inp.closest('label')) return;
          var label = el('label', 'djsp-choice');
          inp.parentNode.insertBefore(label, inp);
          label.appendChild(inp);
          var txt = label.nextSibling;
          if (txt && txt.nodeType === 3) {
            label.appendChild(document.createTextNode(' ' + txt.textContent.replace(/ /g, ' ').trim()));
            txt.parentNode.removeChild(txt);
          }
        });
      });
    });
  }

  // DJEP's mobile portal wraps the form in fixed-width, offset containers that run
  // off the right side of a phone. On narrow screens, let every wrapper fit.
  function fitPhone(main) {
    if (window.innerWidth > 820) return;
    var vw = document.documentElement.clientWidth || window.innerWidth;
    for (var e = main; e && e !== document.body; e = e.parentElement) {
      var cs = getComputedStyle(e);
      if (e.id === 'djep-content' || e.getBoundingClientRect().right > vw + 1 || e.offsetWidth > vw + 1 || parseFloat(cs.marginLeft) > 8 || parseFloat(cs.left) > 8 ||
          cs.float !== 'none' || /px/.test(e.style.width || '')) {
        e.style.setProperty('width', 'auto', 'important');
        e.style.setProperty('max-width', '100%', 'important');
        e.style.setProperty('margin-left', '0', 'important');
        e.style.setProperty('margin-right', '0', 'important');
        e.style.setProperty('left', 'auto', 'important');
        e.style.setProperty('float', 'none', 'important');
        e.style.setProperty('box-sizing', 'border-box', 'important');
        e.style.setProperty('clear', 'both', 'important');
        e.style.setProperty('transform', 'none', 'important');
        e.style.setProperty('position', 'static', 'important');
      }
    }
  }

  function init(main) {
    // Phones: DJEP's form page has no viewport tag, so it renders zoomed out.
    if (!$('meta[name="viewport"]')) {
      var m = document.createElement('meta');
      m.name = 'viewport';
      m.content = 'width=device-width, initial-scale=1';
      document.head.appendChild(m);
    }

    var form = main.closest('form') || document.forms[0];
    var eventInput = form && form.querySelector('input[name="eventid"]');
    var eventId = (eventInput && eventInput.value) || 'preview';
    var posKey = 'djsp-section-' + eventId;

    // ---- Sections -------------------------------------------------------
    var boxes = $$('[data-djsp-section]', main);
    if (!boxes.length) boxes = $$('div[id^="planning_form_table_"]', main);
    var sections = boxes.map(function (box, i) {
      var head = $('.new_tableheader', box) || $('.djepm-form-sections', box);
      if (head) head.classList.add('new_tableheader'); // DJEP's mobile portal names it differently
      return {
        box: box,
        head: head,
        title: head ? head.textContent.trim() : 'Section ' + (i + 1),
        groups: $$('.form-group', box)
      };
    }).filter(function (s) {
      // Skip sections with nothing for the client (e.g. DJ-only notes).
      if (/^DJ (team|only)/i.test(s.title)) { s.box.classList.add('djsp-empty-section'); return false; }
      var hasInput = s.groups.some(function (g) { return g.querySelector('input,select,textarea'); });
      var bodyText = s.box.textContent.replace(s.title, '').trim();
      if (!hasInput && !bodyText) { s.box.classList.add('djsp-empty-section'); return false; }
      return true;
    });
    if (sections.length < 2) { window.__djspStatus = 'only ' + sections.length + ' sections found'; return; }

    document.documentElement.classList.add('djsp');
    fitPhone(main);

    var formHeader = $('.formname_header', main);
    var titleBar = $('.djep-titlebar', main);
    var formTitle = formHeader ? formHeader.textContent.trim()
      : (titleBar && titleBar.lastChild && titleBar.lastChild.nodeType === 3 && titleBar.lastChild.textContent.trim()) || 'Your Wedding Plan';
    if (formHeader && formHeader.parentElement !== main) formHeader.parentElement.classList.add('djsp-empty-section');

    // ---- Top bar ----------------------------------------------------------
    var bar = el('div', 'djsp-bar');
    var barInner = el('div', 'djsp-bar-inner');
    var barTitle = el('div', 'djsp-bar-title', formTitle);
    var menuBtn = el('button', 'djsp-menu-btn', 'Sections');
    menuBtn.type = 'button';
    var saveState = el('span', 'djsp-save', '');
    var progWrap = el('div', 'djsp-prog');
    var progFill = el('i');
    progWrap.appendChild(progFill);
    var progText = el('div', 'djsp-prog-text', '');
    barInner.appendChild(barTitle);
    barInner.appendChild(saveState);
    barInner.appendChild(menuBtn);
    bar.appendChild(barInner);
    bar.appendChild(progWrap);
    bar.appendChild(progText);
    // Fixed point just above the sticky bar, used to jump back to the top of the
    // planner when the section changes (the bar itself moves while it's pinned).
    var topAnchor = el('div', 'djsp-top-anchor');
    sections[0].box.parentNode.insertBefore(topAnchor, sections[0].box);
    sections[0].box.parentNode.insertBefore(bar, sections[0].box);

    // ---- Section tabs: a sidebar on wide screens, a scrolling strip on phones
    var layout = el('div', 'djsp-layout');
    var tabs = el('nav', 'djsp-tabs');
    tabs.setAttribute('aria-label', 'Planning sections');
    var stage = el('div', 'djsp-stage');
    sections[0].box.parentNode.insertBefore(layout, sections[0].box);
    layout.appendChild(tabs);
    layout.appendChild(stage);
    sections.forEach(function (s) { stage.appendChild(s.box); });
    function setBarHeight() {
      document.documentElement.style.setProperty('--djsp-bar-h', bar.offsetHeight + 'px');
    }
    setBarHeight();
    window.addEventListener('resize', setBarHeight);

    // ---- Section menu -----------------------------------------------------
    var menu = el('div', 'djsp-menu');
    var menuList = el('ol', 'djsp-menu-list');
    menu.appendChild(menuList);
    document.body.appendChild(menu);
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'All sections');
    var menuHead = el('li', 'djsp-menu-head', 'Jump to a section');
    menuHead.setAttribute('role', 'presentation');
    menuList.appendChild(menuHead);
    function openMenu() {
      menu.classList.add('open');
      picker.setAttribute('aria-expanded', 'true');
      var cur = sections[current] && sections[current].menuItem;
      if (cur) { cur.focus(); cur.scrollIntoView({ block: 'nearest' }); }
    }
    function closeMenu() {
      menu.classList.remove('open');
      picker.setAttribute('aria-expanded', 'false');
    }
    menuBtn.addEventListener('click', function () { menu.classList.contains('open') ? closeMenu() : openMenu(); });
    menu.addEventListener('click', function (e) { if (e.target === menu) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu(); });

    // Phones: one button showing the current section; tap it to see every section.
    var picker = el('button', 'djsp-picker');
    picker.type = 'button';
    picker.setAttribute('aria-haspopup', 'dialog');
    picker.setAttribute('aria-expanded', 'false');
    var pickerStep = el('span', 'djsp-picker-step', '');
    var pickerName = el('span', 'djsp-picker-name', '');
    var pickerAll = el('span', 'djsp-picker-all', 'All sections');
    picker.appendChild(pickerStep);
    picker.appendChild(pickerName);
    picker.appendChild(pickerAll);
    picker.addEventListener('click', openMenu);
    tabs.appendChild(picker);

    sections.forEach(function (s, i) {
      var li = el('li', 'djsp-menu-item');
      var name = el('span', 'djsp-menu-name', s.title);
      var count = el('span', 'djsp-menu-count', '');
      li.appendChild(name);
      li.appendChild(count);
      li.setAttribute('role', 'button');
      li.tabIndex = 0;
      li.addEventListener('click', function () { show(i); closeMenu(); });
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); closeMenu(); }
      });
      menuList.appendChild(li);
      s.menuItem = li;
      s.menuCount = count;

      var tab = el('button', 'djsp-tab');
      tab.type = 'button';
      tab.appendChild(el('span', 'djsp-tab-num', String(i + 1)));
      tab.appendChild(el('span', 'djsp-tab-name', s.title));
      var tabCount = el('span', 'djsp-tab-count', '');
      tab.appendChild(tabCount);
      tab.addEventListener('click', function () { show(i); });
      tabs.appendChild(tab);
      s.tab = tab;
      s.tabCount = tabCount;

      // Banner-style header and Prev/Next buttons per section.
      s.box.classList.add('djsp-section');
      if (s.head) {
        s.head.classList.add('djsp-banner');
        var step = el('div', 'djsp-step', 'Step ' + (i + 1) + ' of ' + sections.length);
        s.head.insertBefore(step, s.head.firstChild);
      }
      var nav = el('div', 'djsp-nav');
      if (i > 0) {
        var prev = el('button', 'djsp-btn djsp-btn-ghost', '← ' + sections[i - 1].title);
        prev.type = 'button';
        prev.addEventListener('click', function () { show(i - 1); });
        nav.appendChild(prev);
      } else {
        nav.appendChild(el('span'));
      }
      if (i < sections.length - 1) {
        var next = el('button', 'djsp-btn', (i === 0 ? 'Start planning' : 'Next: ' + sections[i + 1].title) + ' →');
        next.type = 'button';
        next.addEventListener('click', function () { show(i + 1); });
        nav.appendChild(next);
      } else {
        var done = el('div', 'djsp-done', 'You made it to the end! Save your answers, and Spark will follow up before your music planning session.');
        nav.appendChild(done);
      }
      s.box.appendChild(nav);
    });

    // ---- Grids: label every cell so they stack into cards on phones ------
    $$('.form-group table', main).forEach(function (table) {
      var rows = Array.prototype.slice.call(table.rows);
      if (!rows.length) return;
      table.classList.add('djsp-grid');
      var headers = Array.prototype.map.call(rows[0].cells, function (c) { return c.textContent.trim(); });
      // A column is "used" if any cell in it has an input or text (header row excluded).
      var used = headers.map(function (h, c) {
        return rows.slice(1).some(function (row) {
          var cell = row.cells[c];
          return cell && (cell.querySelector('input,textarea,select') || cell.textContent.trim());
        });
      });
      rows.forEach(function (row, r) {
        var rowTitle = '';
        Array.prototype.forEach.call(row.cells, function (cell, c) {
          var hasInput = cell.querySelector('input,textarea,select');
          var text = cell.textContent.trim();
          if (!used[c]) { cell.classList.add('djsp-cell-empty'); return; }
          if (r === 0) { cell.parentNode.classList.add('djsp-grid-head'); return; }
          if (!hasInput && !text) return;
          if (!hasInput) { rowTitle = text; cell.classList.add('djsp-cell-rowtitle'); return; }
          cell.setAttribute('data-label', headers[c] || '');
          var input = cell.querySelector('input,textarea');
          if (input && !input.placeholder) input.placeholder = headers[c] || rowTitle;
        });
        if (r > 0) row.setAttribute('data-row', rowTitle);
      });
    });

    // ---- Hint text inside specific boxes (shown greyed out, never saved) -----
    var HINTS = {
      VENDORNOTES: 'Add any other vendor info or special notes here'
    };
    Object.keys(HINTS).forEach(function (name) {
      $$('[name="' + name + '"]', main).forEach(function (f) {
        if (!f.placeholder) f.placeholder = HINTS[name];
        f.classList.add('djsp-notes');
      });
    });

    // ---- File uploads (saved to DJ Spark's Google Drive) ----------------------
    // The Apps Script web app saves the file in Drive and returns its link,
    // which goes into the DJEP answer so Spark and the DJ see it on the event.
    var UPLOAD_URL = 'https://script.google.com/macros/s/AKfycbyfB3gj3UQt0FdE47ovtGtgAO5qN28ji2m1rbp425Nn8icD-XdVUH8nsOlWYaH0LGWL/exec';
    var UPLOADS = {
      COUPLEPHOTO: 'Couple photo',
      FLOORPLAN: 'Floor plan or layout'
    };
    var MAX_UPLOAD = 15 * 1024 * 1024;
    // Show a preview of uploaded Drive files (photos, and the first page of PDFs).
    function driveIds(text) {
      var ids = [], re = /drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{20,})/g, m;
      while ((m = re.exec(text || ''))) if (ids.indexOf(m[1]) < 0) ids.push(m[1]);
      return ids;
    }
    function renderPreviews(field, box) {
      box.innerHTML = '';
      driveIds(field.value).forEach(function (id) {
        var a = el('a', 'djsp-preview');
        a.href = 'https://drive.google.com/file/d/' + id + '/view';
        a.target = '_blank';
        a.rel = 'noopener';
        var img = document.createElement('img');
        img.alt = 'Uploaded file preview';
        img.loading = 'lazy';
        img.src = 'https://drive.google.com/thumbnail?id=' + id + '&sz=w800';
        img.onerror = function () { a.textContent = 'View uploaded file'; a.classList.add('djsp-preview-link'); };
        a.appendChild(img);
        box.appendChild(a);
      });
    }
    if (UPLOAD_URL) {
      Object.keys(UPLOADS).forEach(function (name) {
        $$('[name="' + name + '"]', main).forEach(function (field) {
          var wrap = el('div', 'djsp-upload');
          var btn = el('button', 'djsp-btn djsp-btn-ghost djsp-upload-btn', 'Upload a file (PDF or photo)');
          btn.type = 'button';
          var picker = document.createElement('input');
          picker.type = 'file';
          picker.accept = 'application/pdf,image/*';
          picker.style.display = 'none';
          var status = el('span', 'djsp-upload-status', '');
          wrap.appendChild(btn);
          wrap.appendChild(picker);
          wrap.appendChild(status);
          field.parentNode.appendChild(wrap);
          var previews = el('div', 'djsp-previews');
          field.parentNode.appendChild(previews);
          renderPreviews(field, previews);
          field.addEventListener('change', function () { renderPreviews(field, previews); });
          field.addEventListener('blur', function () { renderPreviews(field, previews); });
          btn.addEventListener('click', function () { picker.click(); });
          picker.addEventListener('change', function () {
            var file = picker.files && picker.files[0];
            picker.value = '';
            if (!file) return;
            var type = (file.type || '').toLowerCase();
            if (!type && /\.hei[cf]$/i.test(file.name)) type = 'image/heic';
            if (type !== 'application/pdf' && type.indexOf('image/') !== 0) {
              status.textContent = 'Please choose a PDF or a photo.'; status.className = 'djsp-upload-status err'; return;
            }
            if (file.size > MAX_UPLOAD) {
              status.textContent = 'That file is over 15 MB. Please choose a smaller one.'; status.className = 'djsp-upload-status err'; return;
            }
            btn.disabled = true;
            status.textContent = 'Uploading ' + file.name + '\u2026'; status.className = 'djsp-upload-status';
            var reader = new FileReader();
            reader.onload = function () {
              var data = String(reader.result).split(',')[1] || '';
              fetch(UPLOAD_URL, {
                method: 'POST',
                body: JSON.stringify({ eventId: eventId, field: UPLOADS[name], filename: file.name, mimeType: type, data: data })
              }).then(function (r) { return r.json(); }).then(function (res) {
                btn.disabled = false;
                if (!res || !res.ok) {
                  status.textContent = (res && res.error) || 'Upload failed. Please try again.'; status.className = 'djsp-upload-status err'; return;
                }
                field.value = (field.value.trim() ? field.value.trim() + ' ' : '') + res.url;
                ['input', 'change', 'keyup', 'blur'].forEach(function (t) { field.dispatchEvent(new Event(t, { bubbles: true })); });
                status.textContent = 'Uploaded: ' + file.name; status.className = 'djsp-upload-status ok';
                markDirty();
                saveNow();
              }).catch(function () {
                btn.disabled = false;
                status.textContent = 'Upload failed. Check your connection and try again.'; status.className = 'djsp-upload-status err';
              });
            };
            reader.onerror = function () {
              btn.disabled = false;
              status.textContent = 'Could not read that file.'; status.className = 'djsp-upload-status err';
            };
            reader.readAsDataURL(file);
          });
        });
      });
    }

    // ---- Progress -----------------------------------------------------------
    function logicHidden(g, stop) {
      for (var n = g; n && n !== stop; n = n.parentElement) {
        if (n.style && n.style.display === 'none') return true;
      }
      return false;
    }
    function answered(g) {
      var fields = $$('input,select,textarea', g);
      return fields.some(function (f) {
        if (f.type === 'hidden' || f.type === 'button' || f.type === 'submit') return false;
        if (f.type === 'radio' || f.type === 'checkbox') return f.checked;
        if (f.tagName === 'SELECT') {
          var o = f.options[f.selectedIndex];
          return o && o.value && !/^\[?select\]?$/i.test(o.text.trim());
        }
        return f.value.trim().length > 0;
      });
    }
    function tally() {
      var total = 0, done = 0;
      sections.forEach(function (s) {
        var t = 0, d = 0;
        s.groups.forEach(function (g) {
          if (!g.querySelector('input,select,textarea')) return;
          if (logicHidden(g, s.box)) return;
          t++;
          if (answered(g)) d++;
        });
        s.total = t; s.done = d;
        total += t; done += d;
        s.menuCount.textContent = t ? d + '/' + t : '';
        s.menuItem.classList.toggle('complete', t > 0 && d === t);
        s.tabCount.textContent = t ? d + '/' + t : '';
        s.tab.classList.toggle('complete', t > 0 && d === t);
      });
      var pct = total ? Math.round(done / total * 100) : 0;
      progFill.style.width = pct + '%';
      progText.textContent = pct + '% complete · ' + done + ' of ' + total + ' questions answered';
    }

    // ---- Show one section at a time ----------------------------------------
    var current = 0;
    function show(i, noScroll) {
      current = Math.max(0, Math.min(sections.length - 1, i));
      sections.forEach(function (s, j) {
        s.box.classList.toggle('djsp-off', j !== current);
        s.menuItem.classList.toggle('current', j === current);
        s.tab.classList.toggle('current', j === current);
      });
      store(posKey, String(current));
      tally();
      pickerStep.textContent = (current + 1) + ' of ' + sections.length;
      pickerName.textContent = sections[current].title;
      var ct = sections[current].tab;
      if (tabs.scrollWidth > tabs.clientWidth) {
        tabs.scrollLeft = ct.offsetLeft - (tabs.clientWidth - ct.offsetWidth) / 2;
      } else if (tabs.scrollHeight > tabs.clientHeight) {
        tabs.scrollTop = ct.offsetTop - (tabs.clientHeight - ct.offsetHeight) / 2;
      }
      if (noScroll) return;
      saveNow();
      var top = topAnchor.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo(0, Math.max(0, top - 4));
    }

    // ---- Song links ---------------------------------------------------------
    var SONGY = /song|music|playlist|prelude|processional|recessional|dance|must-play|do-not-play|play/i;
    function classify(url) {
      var u = url.toLowerCase();
      if (/open\.spotify\.com\/(intl-[a-z]+\/)?track\//.test(u)) return { kind: 'song', src: 'Spotify' };
      if (/open\.spotify\.com\/(intl-[a-z]+\/)?(playlist|album)\//.test(u)) return { kind: 'list', src: 'Spotify' };
      if (/spotify\.link|spoti\.fi/.test(u)) return { kind: 'short', src: 'Spotify' };
      if (/music\.apple\.com\/.*[?&]i=/.test(u)) return { kind: 'song', src: 'Apple Music' };
      if (/music\.apple\.com\/.*\/(playlist|album)\//.test(u)) return { kind: 'list', src: 'Apple Music' };
      if (/music\.apple\.com\/.*\/song\//.test(u)) return { kind: 'song', src: 'Apple Music' };
      if (/[?&]list=/.test(u) && /youtu/.test(u)) return { kind: 'list', src: 'YouTube' };
      if (/youtube\.com\/watch|youtu\.be\/|music\.youtube\.com\/watch/.test(u)) return { kind: 'song', src: 'YouTube' };
      if (/soundcloud\.com\//.test(u)) return { kind: 'song', src: 'SoundCloud' };
      return { kind: 'other', src: 'Link' };
    }
    var titleCache = {};
    function lookupTitle(url, cb) {
      if (titleCache[url]) return cb(titleCache[url]);
      var endpoint = /spotify/.test(url)
        ? 'https://open.spotify.com/oembed?url=' + encodeURIComponent(url)
        : 'https://noembed.com/embed?url=' + encodeURIComponent(url);
      if (!window.fetch) return;
      fetch(endpoint).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && j.title) { titleCache[url] = j.title; cb(j.title); }
      }).catch(function () {});
    }
    function checkLinks(field, box, single) {
      box.innerHTML = '';
      var urls = field.value.match(/https?:\/\/[^\s,]+/g) || [];
      urls.slice(0, 25).forEach(function (url) {
        var info = classify(url);
        var chip = el('span', 'djsp-chip djsp-chip-' + info.kind);
        var label = info.src + (info.kind === 'list' ? ' playlist' : info.kind === 'song' ? ' song' : info.kind === 'short' ? ' link' : '');
        chip.textContent = label;
        box.appendChild(chip);
        if (single && info.kind === 'list') {
          box.appendChild(el('span', 'djsp-warn', 'This looks like a playlist. Please paste a single song here.'));
        }
        if (info.kind === 'song' || info.kind === 'list') {
          lookupTitle(url, function (t) { chip.textContent = label + ': ' + t; });
        }
      });
    }
    sections.forEach(function (s) {
      s.groups.forEach(function (g) {
        var q = $('.questiontitle', g);
        if (!q || !SONGY.test(q.textContent)) return;
        $$('input[type="text"],textarea', g).forEach(function (f) {
          if (f.closest('table.djsp-grid')) return; // grid cells stay plain text
          var single = f.tagName === 'INPUT';
          var box = el('div', 'djsp-links');
          f.parentNode.appendChild(box);
          var run = function () { checkLinks(f, box, single); };
          f.addEventListener('blur', run);
          f.addEventListener('change', run);
          if (f.value) run();
        });
      });
    });

    // ---- Save status --------------------------------------------------------
    var dirty = false;
    function setSave(text, cls) {
      saveState.textContent = text;
      saveState.className = 'djsp-save ' + (cls || '');
    }
    function markDirty() {
      if (!dirty) { dirty = true; setSave('Unsaved changes', 'dirty'); }
      tally();
    }
    main.addEventListener('input', markDirty);
    main.addEventListener('change', markDirty);
    function stamp() {
      var d = new Date();
      var h = d.getHours(), m = d.getMinutes();
      return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' am' : ' pm');
    }
    function onSaved() {
      dirty = false;
      setSave('Saved ' + stamp(), 'saved');
      // Answers are on the server now, so skip DJEP's "leave page?" warning.
      try { window.needToConfirm = false; } catch (e) {}
    }
    // Watch DJEP's own saves (auto-save and the Save button use background requests).
    (function watchXHR() {
      var XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (method, url) {
        this.__djspPost = /post/i.test(method) && /plan|form|save/i.test(String(url));
        return XO.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function () {
        if (this.__djspPost) {
          var x = this;
          setSave('Saving…', 'saving');
          x.addEventListener('load', function () { if (x.status >= 200 && x.status < 300) onSaved(); else setSave('Not saved. Try Save again.', 'dirty'); });
        }
        return XS.apply(this, arguments);
      };
    })();
    if (form) form.addEventListener('submit', function () { setSave('Saving…', 'saving'); });

    // Save whenever the couple moves between sections, using DJEP's own auto-save.
    var autoArgs = (function () {
      var src = $$('script').map(function (s) { return s.src ? '' : s.textContent; }).join('\n');
      var m = src.match(/autosave\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/);
      return m ? [m[1], m[2]] : null;
    })();
    function saveNow() {
      if (!dirty || typeof window.autosave !== 'function' || !autoArgs) return;
      try {
        window.formisdirty = true;
        window.autosave(autoArgs[0], autoArgs[1]);
      } catch (e) { /* DJEP's timer will still save */ }
    }
    window.addEventListener('beforeunload', function () { store(posKey, String(current)); });

    // ---- Start ---------------------------------------------------------------
    var saved = parseInt(store(posKey), 10);
    show(isNaN(saved) ? 0 : saved, true);
    // DJEP applies its own show/hide logic after load; recount once it settles.
    setTimeout(tally, 600);
    setInterval(tally, 4000);
  }
})();
