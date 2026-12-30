/*
 * DJ Spark Productions: brand theme for every page of the DJEP client portal.
 * Loaded from DJEP's "Custom Scripting Code" setting (Website Tools > Client Portal).
 * It only turns on for the clients in ONLY_CLIENTS, unless FOR_EVERYONE is true.
 * If anything goes wrong it leaves the page as DJEP made it.
 */
(function () {
  'use strict';
  var VERSION = '0.1.8';
  var FOR_EVERYONE = false;
  var ONLY_CLIENTS = ['449627']; // ZZ TEST Jordan Taylor
  var ONLY_EVENTS = ['510835'];  // ZZ TEST - Jordan & Taylor's Wedding

  if (window.__djsbBrand) return; // load once
  window.__djsbBrand = VERSION;

  // Troubleshooting: add #djspdebug to the page address to see what loaded.
  var errors = [];
  window.addEventListener('error', function (e) {
    errors.push((e.message || 'error') + ' (' + String(e.filename || '').split('/').pop() + ':' + e.lineno + ')');
  });
  function debugPanel() {
    var q = function (s) { return document.querySelectorAll(s).length; };
    var scripts = [].slice.call(document.scripts).map(function (x) { return x.src ? x.src.split('/').pop() : 'inline'; });
    var cmt = document.body.innerHTML.match(/portal\.js[^"'<]{0,20}/g) || [];
    var lines = [
      'brand ' + VERSION + ' | portal ' + (window.__djspPortal || 'NOT LOADED') + ' | status ' + (window.__djspStatus || '-'),
      'html class: ' + document.documentElement.className,
      'width ' + window.innerWidth + ' | title: ' + document.title,
      'UA: ' + navigator.userAgent,
      'form_maincontainer ' + q('#form_maincontainer') + ' | ep_form ' + q('form#ep_form') + ' | forms ' + q('form') +
        ' | planner tables ' + q('table[id^="planning_form_table_"]') + ' | divs ' + q('div[id^="planning_form_table_"]'),
      'portal.js mentions in page: ' + cmt.length + ' (' + cmt.join(', ') + ')',
      'scripts (' + scripts.length + '): ' + scripts.join(', '),
      'errors: ' + (errors.join(' ; ') || 'none'),
      'page width ' + document.documentElement.scrollWidth + ' | wrappers: ' + (function () {
        var f = document.querySelector('form#ep_form'), out = [];
        for (var e = f; e && e !== document.body; e = e.parentElement) {
          var cs = getComputedStyle(e);
          out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) +
            ' w' + e.offsetWidth + ' x' + Math.round(e.getBoundingClientRect().left) + ' ml' + cs.marginLeft + ' pl' + cs.paddingLeft);
        }
        return out.join(' > ');
      })(),
      'content box: ' + (function () {
        var c = document.getElementById('djep-content');
        if (!c) return '-';
        var cs = getComputedStyle(c);
        var sib = [].slice.call(c.parentElement.children).map(function (x) {
          var xs = getComputedStyle(x);
          return (x.id || x.tagName.toLowerCase()) + '[' + xs.float + ',' + xs.position + ',' + xs.display + ',w' + x.offsetWidth + ',x' + Math.round(x.getBoundingClientRect().left) + ']';
        }).join(' ');
        return 'x' + Math.round(c.getBoundingClientRect().left) + ' disp ' + cs.display + ' pos ' + cs.position + ' left ' + cs.left +
          ' tf ' + cs.transform + ' clear ' + cs.clear + ' | siblings: ' + sib;
      })(),
      'clientIDspan ' + q('#clientIDspan') + ' | client ' + clientId() + ' | event ' + pageEventId(),
      'section 2 html: ' + (function () {
        var d = document.querySelectorAll('div[id^="planning_form_table_"]')[1];
        return d ? d.outerHTML.replace(/\s+/g, ' ').replace(/<option[^>]*>[^<]*<\/option>/g, '').slice(0, 900) : '-';
      })(),
      'body start: ' + document.body.innerHTML.replace(/\s+/g, ' ').slice(0, 300)
    ];
    var box = el('pre', null, lines.join('\n\n'));
    box.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;max-height:90vh;overflow:auto;margin:0;' +
      'padding:10px;background:#fff;color:#000;font:11px/1.35 monospace;white-space:pre-wrap;word-break:break-all;';
    document.body.appendChild(box);
  }
  if (/djspdebug/.test(location.hash + location.search)) {
    window.addEventListener('load', function () { setTimeout(debugPanel, 1500); });
  }

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Some pages (Event Details, Make a Payment) don't show the client ID, so
  // remember it from the pages that do (Home is always the first page).
  function clientId() {
    var s = document.getElementById('clientIDspan');
    var id = s ? s.textContent.trim() : '';
    try {
      if (id) localStorage.setItem('djsbClient', id);
      else id = localStorage.getItem('djsbClient') || '';
    } catch (e) {}
    return id;
  }

  function pageEventId() {
    var m = location.search.match(/[?&]eventid=(\d+)/i);
    if (m) return m[1];
    var s = document.getElementById('upcomingeventid');
    return s ? s.textContent.trim() : '';
  }

  function switchedOn() {
    if (FOR_EVERYONE) return true;
    if (ONLY_CLIENTS.indexOf(clientId()) >= 0) return true;
    return ONLY_EVENTS.indexOf(pageEventId()) >= 0;
  }

  function eventInfo() {
    var idSpan = document.getElementById('upcomingeventid');
    var id = idSpan ? idSpan.textContent.trim() : '';
    if (!id) return null;
    var box = document.getElementById('info_' + id);
    var dateSpan = document.querySelector('.event_date_' + id);
    var info = { id: id, wedding: false, date: null };
    if (box) info.wedding = /Event Type:\s*Wedding/i.test(box.textContent);
    if (dateSpan) {
      var m = dateSpan.textContent.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) info.date = new Date(+m[3], +m[1] - 1, +m[2]);
    }
    return info;
  }

  function welcome(box) {
    var ev = eventInfo();
    var wedding = !ev || ev.wedding;
    var noun = wedding ? 'wedding' : 'event';
    var plan = wedding ? 'Wedding Plan' : 'Event Plan';

    box.innerHTML = '';
    box.classList.add('djsb-welcome');
    box.appendChild(el('p', 'djsb-eyebrow', 'DJ Spark Productions'));
    box.appendChild(el('h1', 'djep-h1 djsb-title', 'Welcome to your ' + noun + ' planning hub'));

    if (ev && ev.date) {
      var line = el('p', 'djsb-date');
      line.appendChild(el('span', null, ev.date.toLocaleDateString('en-US',
        { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })));
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var days = Math.round((ev.date - today) / 86400000);
      if (days > 1) line.appendChild(el('span', 'djsb-chip', days + ' days to go'));
      else if (days === 1) line.appendChild(el('span', 'djsb-chip', 'Tomorrow!'));
      else if (days === 0) line.appendChild(el('span', 'djsb-chip', 'Today!'));
      box.appendChild(line);
    }

    box.appendChild(el('p', 'djsb-lead', 'Everything for your ' + noun + ' lives here. Start with your ' +
      plan + '. It saves as you go, so you can come back and finish it any time.'));

    if (ev) {
      var cta = el('div', 'djsb-cta');
      var a1 = el('a', 'djsb-btn djsb-btn-primary djsb-plan-link', 'Open your ' + plan);
      a1.href = 'planmyevent.asp?eventid=' + encodeURIComponent(ev.id);
      var a2 = el('a', 'djsb-btn', 'Event details');
      a2.href = 'eventdetails.asp?eventid=' + encodeURIComponent(ev.id);
      cta.appendChild(a1);
      cta.appendChild(a2);
      box.appendChild(cta);
    }

    var steps = el('div', 'djsb-steps');
    [
      ['Plan your day', wedding ? 'Music, timeline and the moments that matter most.' : 'Music, timeline and the details that matter most.'],
      ['Check your details', 'Event info, your package and payments, all in My Events.'],
      ['Questions?', 'Reach us any time from Contact. We are happy to help.']
    ].forEach(function (s, i) {
      var d = el('div', 'djsb-step');
      d.appendChild(el('i', null, String(i + 1)));
      d.appendChild(el('b', null, s[0]));
      d.appendChild(el('span', null, s[1]));
      steps.appendChild(d);
    });
    box.appendChild(steps);
  }

  // "Plan My Event" goes straight into the plan's edit page, when the event has
  // a plan the couple can still edit. Otherwise the button keeps DJEP's link.
  function directPlanLinks() {
    var links = [].slice.call(document.querySelectorAll('a.djep-planeventbutton, a.djsb-plan-link'));
    var byEvent = {};
    links.forEach(function (a) {
      var m = (a.getAttribute('href') || '').match(/planmyevent\.asp\?eventid=(\d+)/i);
      if (m) (byEvent[m[1]] = byEvent[m[1]] || []).push(a);
    });
    Object.keys(byEvent).forEach(function (id) {
      var editUrl = 'planningforms.asp?action=edit_primary_planning_form&eventid=' + id;
      var xhr = new XMLHttpRequest();
      xhr.open('GET', 'planmyevent.asp?eventid=' + id);
      xhr.onload = function () {
        if (xhr.status !== 200) return;
        if (xhr.responseText.indexOf('action=edit_primary_planning_form&eventid=' + id) < 0 &&
            xhr.responseText.indexOf('action=edit_primary_planning_form&amp;eventid=' + id) < 0) return;
        byEvent[id].forEach(function (a) { a.href = editUrl; });
      };
      xhr.send();
    });
  }

  // DJEP's mobile portal pushes the content box ~70px right, off the edge of the
  // screen. On phones, pin it to the left edge (the planner does the same).
  // DJEP's full-site ("browser mode") pages have no viewport tag, so phones show
  // them zoomed out at laptop width. Add one so the phone layout applies.
  function addViewport() {
    if (document.querySelector('meta[name="viewport"]')) return;
    var m = document.createElement('meta');
    m.name = 'viewport';
    m.content = 'width=device-width, initial-scale=1';
    document.head.appendChild(m);
  }

  function fitPhone() {
    if (window.innerWidth > 820 || document.documentElement.classList.contains('djsp')) return;
    var c = document.getElementById('djep-content');
    for (var e = c; e && e !== document.body; e = e.parentElement) {
      ['position:static', 'left:auto', 'transform:none', 'float:none', 'clear:both',
       'width:auto', 'max-width:100%', 'margin-left:0', 'box-sizing:border-box'].forEach(function (p) {
        var kv = p.split(':');
        e.style.setProperty(kv[0], kv[1], 'important');
      });
    }
    if (c) c.style.setProperty('margin-right', '0', 'important');
  }

  ready(function () {
    try {
      if (!switchedOn()) return;
      document.documentElement.classList.add('djsb');
      addViewport();
      var box = document.querySelector('.djep-welcometextbox');
      if (box) welcome(box);
      directPlanLinks();
      fitPhone();
    } catch (err) {
      document.documentElement.classList.remove('djsb');
      if (window.console) console.warn('DJ Spark brand theme off:', err);
    }
  });
})();
